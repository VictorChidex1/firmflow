import { useCallback, useEffect, useRef, useSyncExternalStore } from 'react'

import {
  DEFAULT_STALE_TIME,
  fetchQuery,
  getQuerySnapshot,
  setQueryData,
  subscribeQuery,
  type QuerySnapshot,
} from './queryCache'

export interface UseCachedQueryOptions {
  /** Disable the query entirely when false (key is also ignored when null). */
  enabled?: boolean
  /** How long cached data stays fresh before a background revalidation. */
  staleTime?: number
}

export interface UseCachedQueryResult<T> {
  data: T | undefined
  error: unknown | null
  /** True only before the first data/error is available for this key. */
  isLoading: boolean
  /** True while any request (initial or background) is in flight. */
  isFetching: boolean
  /** True while cached data is visible and a background request is in flight. */
  isRefreshing: boolean
  /** Force a network refresh (deduped against an already in-flight request). */
  refetch: (options?: { force?: boolean }) => Promise<T | undefined>
  /** Locally update cached data (used for cursor pagination merges). */
  setData: (updater: T | ((previous: T | undefined) => T)) => void
}

/**
 * Cache-first query hook:
 * - Returns cached data synchronously on remount (no loading flash).
 * - Fetches on first mount, or silently revalidates when stale.
 * - Deduplicates concurrent callers via the shared query cache.
 */
export function useCachedQuery<T>(
  key: string | null,
  fetcher: () => Promise<T>,
  options: UseCachedQueryOptions = {},
): UseCachedQueryResult<T> {
  const enabled = Boolean(key) && (options.enabled ?? true)
  const staleTime = options.staleTime ?? DEFAULT_STALE_TIME
  const fetcherRef = useRef(fetcher)
  useEffect(() => {
    fetcherRef.current = fetcher
  }, [fetcher])

  const subscribe = useCallback(
    (listener: () => void) => (enabled && key ? subscribeQuery(key, listener) : () => undefined),
    [key, enabled],
  )
  const getSnapshot = useCallback((): QuerySnapshot<T> => {
    if (!enabled || !key) return getQuerySnapshot<T>('__disabled__')
    return getQuerySnapshot<T>(key)
  }, [key, enabled])

  const snapshot = useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  useEffect(() => {
    if (!enabled || !key) return
    const current = getQuerySnapshot<T>(key)
    const fresh =
      current.hasData &&
      !current.stale &&
      current.error === null &&
      Date.now() - current.updatedAt < staleTime
    if (!fresh) {
      void fetchQuery(key, () => fetcherRef.current(), { staleTime }).catch(() => undefined)
    }
    // Only re-evaluate when the key, enablement, or cache freshness of this entry changes.
  }, [key, enabled, staleTime, snapshot.hasData, snapshot.stale, snapshot.updatedAt])

  const refetch = useCallback(
    (refetchOptions?: { force?: boolean }): Promise<T | undefined> => {
      if (!enabled || !key) return Promise.resolve(undefined)
      return fetchQuery(key, () => fetcherRef.current(), {
        staleTime,
        force: refetchOptions?.force ?? true,
      }).catch(() => undefined)
    },
    [key, enabled, staleTime],
  )

  const setData = useCallback(
    (updater: T | ((previous: T | undefined) => T)) => {
      if (!enabled || !key) return
      setQueryData<T>(key, updater)
    },
    [key, enabled],
  )

  const hasData = snapshot.hasData
  const error = enabled ? snapshot.error : null
  const isLoading = enabled && !hasData && error === null
  const isFetching = enabled && snapshot.isFetching

  return {
    data: enabled ? snapshot.data : undefined,
    error,
    isLoading,
    isFetching,
    isRefreshing: hasData && isFetching,
    refetch,
    setData,
  }
}
