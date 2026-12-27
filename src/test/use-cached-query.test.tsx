import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

import { useCachedQuery } from '@/lib/data/useCachedQuery'

function Probe({
  queryKey,
  fetcher,
  staleTime = 30_000,
}: {
  queryKey: string
  fetcher: () => Promise<string>
  staleTime?: number
}) {
  const query = useCachedQuery(queryKey, fetcher, { staleTime })
  return (
    <div>
      <span data-testid="data">
        {query.isLoading ? 'loading' : query.error ? 'error' : (query.data ?? 'empty')}
      </span>
      <span data-testid="refreshing">{query.isRefreshing ? 'refreshing' : 'idle'}</span>
      <button type="button" onClick={() => void query.refetch()}>
        refresh
      </button>
      <button type="button" onClick={() => query.setData('local')}>
        local
      </button>
    </div>
  )
}

describe('useCachedQuery', () => {
  it('remounts immediately from cache without loading or refetching within the fresh window', async () => {
    const fetcher = vi.fn().mockResolvedValue('v1')
    const first = render(<Probe queryKey="hook:fresh" fetcher={fetcher} />)
    expect(await screen.findByText('v1')).toBeInTheDocument()
    expect(fetcher).toHaveBeenCalledTimes(1)
    first.unmount()

    render(<Probe queryKey="hook:fresh" fetcher={fetcher} />)
    expect(screen.getByTestId('data')).toHaveTextContent('v1')
    expect(screen.queryByText('loading')).not.toBeInTheDocument()
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('revalidates stale data in the background while keeping cached content visible', async () => {
    let resolveSecond: (value: string) => void = () => undefined
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce('v1')
      .mockImplementationOnce(
        () =>
          new Promise<string>((resolve) => {
            resolveSecond = resolve
          }),
      )
    const first = render(<Probe queryKey="hook:stale" fetcher={fetcher} staleTime={0} />)
    expect(await screen.findByText('v1')).toBeInTheDocument()
    first.unmount()

    render(<Probe queryKey="hook:stale" fetcher={fetcher} staleTime={0} />)
    expect(screen.getByTestId('data')).toHaveTextContent('v1')
    await waitFor(() => expect(screen.getByTestId('refreshing')).toHaveTextContent('refreshing'))
    expect(fetcher).toHaveBeenCalledTimes(2)

    resolveSecond('v2')
    expect(await screen.findByText('v2')).toBeInTheDocument()
  })

  it('deduplicates concurrent hook subscribers and supports local updates', async () => {
    let resolveFetch: (value: string) => void = () => undefined
    const fetcher = vi.fn(
      () =>
        new Promise<string>((resolve) => {
          resolveFetch = resolve
        }),
    )
    render(
      <>
        <Probe queryKey="hook:dedupe" fetcher={fetcher} />
        <Probe queryKey="hook:dedupe" fetcher={fetcher} />
      </>,
    )
    await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1))
    resolveFetch('shared')
    expect((await screen.findAllByText('shared')).length).toBe(2)

    const user = userEvent.setup()
    await user.click(screen.getAllByRole('button', { name: 'local' })[0]!)
    expect(screen.getAllByTestId('data').map((element) => element.textContent)).toEqual([
      'local',
      'local',
    ])
    expect(fetcher).toHaveBeenCalledTimes(1)
  })

  it('shows an error after first failure and recovers on retry', async () => {
    const fetcher = vi
      .fn()
      .mockRejectedValueOnce(new Error('offline'))
      .mockResolvedValueOnce('recovered')
    const user = userEvent.setup()
    render(<Probe queryKey="hook:retry" fetcher={fetcher} />)
    expect(await screen.findByText('error')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'refresh' }))
    expect(await screen.findByText('recovered')).toBeInTheDocument()
    expect(fetcher).toHaveBeenCalledTimes(2)
  })
})
