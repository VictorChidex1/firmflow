import { describe, expect, it, vi } from 'vitest'

import {
  clearQueryCache,
  fetchQuery,
  getQuerySnapshot,
  invalidateQueries,
  isQueryFresh,
  prefetchQuery,
  queryCacheSize,
  setQueryData,
} from '@/lib/data/queryCache'
import { invalidateFirmQueries, queryKeys, stableParams } from '@/lib/data/queryKeys'

describe('query cache core', () => {
  it('reuses fresh cached data without calling the fetcher again', async () => {
    const fetcher = vi.fn().mockResolvedValue('fresh')
    const first = await fetchQuery('test:fresh', fetcher, { staleTime: 30_000 })
    const second = await fetchQuery('test:fresh', fetcher, { staleTime: 30_000 })

    expect(first).toBe('fresh')
    expect(second).toBe('fresh')
    expect(fetcher).toHaveBeenCalledTimes(1)
    expect(getQuerySnapshot('test:fresh')).toMatchObject({
      data: 'fresh',
      hasData: true,
      isFetching: false,
      stale: false,
    })
  })

  it('deduplicates concurrent requests for the same key', async () => {
    let resolveFetch: (value: string) => void = () => undefined
    const fetcher = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          resolveFetch = resolve
        }),
    )
    const first = fetchQuery('test:inflight', fetcher)
    const second = fetchQuery('test:inflight', fetcher)
    const third = prefetchQuery('test:inflight', fetcher)
    await Promise.resolve()

    expect(fetcher).toHaveBeenCalledTimes(1)
    resolveFetch('shared')
    await expect(Promise.all([first, second, third])).resolves.toEqual([
      'shared',
      'shared',
      'shared',
    ])
  })

  it('keeps cached data visible while revalidating stale data', async () => {
    let resolveRefresh: (value: string) => void = () => undefined
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('v1')
      .mockImplementationOnce(
        () =>
          new Promise<string>((resolve) => {
            resolveRefresh = resolve
          }),
      )
    await fetchQuery('test:stale', fetcher, { staleTime: 0 })
    const refresh = fetchQuery('test:stale', fetcher, { staleTime: 0 })

    expect(getQuerySnapshot('test:stale')).toMatchObject({
      data: 'v1',
      hasData: true,
      isFetching: true,
    })
    await Promise.resolve()

    resolveRefresh('v2')
    await expect(refresh).resolves.toBe('v2')
    expect(getQuerySnapshot('test:stale').data).toBe('v2')
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('force refresh bypasses the fresh window and failed refresh preserves cached data', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('cached')
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce('updated')

    await fetchQuery('test:force', fetcher)
    await expect(fetchQuery('test:force', fetcher, { force: true })).rejects.toThrow('offline')
    expect(getQuerySnapshot('test:force')).toMatchObject({
      data: 'cached',
      hasData: true,
      isFetching: false,
    })
    expect(getQuerySnapshot('test:force').error).toBeInstanceOf(Error)

    await expect(fetchQuery('test:force', fetcher, { force: true })).resolves.toBe('updated')
    expect(getQuerySnapshot('test:force').data).toBe('updated')
  })

  it('invalidation marks entries stale without dropping cached data', async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce({ items: [1] })
      .mockResolvedValueOnce({ items: [1, 2] })
    const key = queryKeys.leads('firm-a', {})
    await fetchQuery(key, fetcher)
    expect(isQueryFresh(key)).toBe(true)

    invalidateFirmQueries('firm-a', ['leads'])
    expect(getQuerySnapshot(key)).toMatchObject({
      data: { items: [1] },
      hasData: true,
      stale: true,
    })
    expect(isQueryFresh(key)).toBe(false)

    await fetchQuery(key, fetcher)
    expect(getQuerySnapshot(key)).toMatchObject({ data: { items: [1, 2] }, stale: false })
    expect(fetcher).toHaveBeenCalledTimes(2)
  })

  it('namespace invalidation only touches matching firm resources', async () => {
    await fetchQuery(queryKeys.leads('firm-a', {}), async () => [1])
    await fetchQuery(queryKeys.clients('firm-a', {}), async () => [2])
    await fetchQuery(queryKeys.leads('firm-b', {}), async () => [3])

    invalidateFirmQueries('firm-a', ['leads'])
    expect(getQuerySnapshot(queryKeys.leads('firm-a', {})).stale).toBe(true)
    expect(getQuerySnapshot(queryKeys.clients('firm-a', {})).stale).toBe(false)
    expect(getQuerySnapshot(queryKeys.leads('firm-b', {})).stale).toBe(false)
  })

  it('supports local data updates and clears entries', async () => {
    const key = 'test:pagination'
    const fetcher = vi.fn().mockResolvedValue({ items: ['a'], nextCursor: '1' })
    await fetchQuery(key, fetcher)
    setQueryData<{ items: string[]; nextCursor: string | null }>(key, (previous) => ({
      items: [...(previous?.items ?? []), 'b'],
      nextCursor: null,
    }))
    expect(getQuerySnapshot(key).data).toEqual({ items: ['a', 'b'], nextCursor: null })
    expect(fetcher).toHaveBeenCalledTimes(1)

    clearQueryCache()
    expect(getQuerySnapshot(key).hasData).toBe(false)
    expect(isQueryFresh(key)).toBe(false)
  })

  it('notifies subscribers when invalidated and keeps cache size bounded', async () => {
    const listener = vi.fn()
    await fetchQuery('test:notify', async () => 'value')
    const unsubscribe = (await import('@/lib/data/queryCache')).subscribeQuery(
      'test:notify',
      listener,
    )
    invalidateQueries((key) => key === 'test:notify')
    expect(listener).toHaveBeenCalledTimes(1)
    unsubscribe()

    for (let index = 0; index < 130; index += 1) {
      await fetchQuery(`test:evict:${index}`, async () => index)
    }
    expect(queryCacheSize()).toBeLessThanOrEqual(120)
  })

  it('builds stable keys independent of undefined fields and key order', () => {
    expect(stableParams({ b: 2, a: 1, missing: undefined })).toBe(stableParams({ a: 1, b: 2 }))
    expect(queryKeys.leads('firm-1', { status: undefined, search: 'avery' })).toBe(
      queryKeys.leads('firm-1', { search: 'avery' }),
    )
    expect(queryKeys.leads('firm-1', {})).not.toBe(queryKeys.leads('firm-2', {}))
  })
})
