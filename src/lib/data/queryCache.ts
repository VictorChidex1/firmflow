/**
 * Small firm-scoped query cache shared across workspace tabs.
 *
 * Goals:
 * - Revisiting a tab renders cached data immediately (stale-while-revalidate).
 * - Concurrent requests for the same key are deduplicated.
 * - Invalidation marks data stale without wiping it (next mount refreshes in background).
 * - Cache stays in memory only and is bounded; keys include firm/user scope.
 */

export const DEFAULT_STALE_TIME = 30_000
const MAX_ENTRIES = 120

export interface QuerySnapshot<T = unknown> {
  data: T | undefined
  hasData: boolean
  error: unknown | null
  isFetching: boolean
  updatedAt: number
  stale: boolean
}

interface InternalRecord extends QuerySnapshot {
  promise: Promise<unknown> | null
}

export interface FetchQueryOptions {
  staleTime?: number
  force?: boolean
}

const EMPTY_SNAPSHOT: QuerySnapshot = Object.freeze({
  data: undefined,
  hasData: false,
  error: null,
  isFetching: false,
  updatedAt: 0,
  stale: false,
})

const records = new Map<string, InternalRecord>()
const listeners = new Map<string, Set<() => void>>()
const lastAccess = new Map<string, number>()
let accessClock = 0

function touch(key: string): void {
  accessClock += 1
  lastAccess.set(key, accessClock)
}

function emit(key: string): void {
  const subscribers = listeners.get(key)
  if (!subscribers) return
  for (const listener of [...subscribers]) listener()
}

function setRecord(key: string, next: InternalRecord, notify = true): void {
  records.set(key, next)
  touch(key)
  evictIfNeeded()
  if (notify) emit(key)
}

function evictIfNeeded(): void {
  if (records.size <= MAX_ENTRIES) return
  const candidates = [...records.entries()]
    .filter(([key, record]) => {
      const pinned = record.isFetching || (listeners.get(key)?.size ?? 0) > 0
      return !pinned
    })
    .sort(([a], [b]) => (lastAccess.get(a) ?? 0) - (lastAccess.get(b) ?? 0))
  for (const [key] of candidates) {
    if (records.size <= MAX_ENTRIES) break
    records.delete(key)
    lastAccess.delete(key)
  }
}

function isFresh(record: InternalRecord, staleTime: number): boolean {
  return (
    record.hasData &&
    !record.stale &&
    record.error === null &&
    Date.now() - record.updatedAt < staleTime
  )
}

/** Returns the stable snapshot for a key (EMPTY_SNAPSHOT when absent). */
export function getQuerySnapshot<T = unknown>(key: string): QuerySnapshot<T> {
  const record = records.get(key)
  if (!record) return EMPTY_SNAPSHOT as QuerySnapshot<T>
  touch(key)
  return record as QuerySnapshot<T>
}

/** Subscribe to updates for one cache key. */
export function subscribeQuery(key: string, listener: () => void): () => void {
  let set = listeners.get(key)
  if (!set) {
    set = new Set()
    listeners.set(key, set)
  }
  set.add(listener)
  return () => {
    const current = listeners.get(key)
    if (!current) return
    current.delete(listener)
    if (current.size === 0) listeners.delete(key)
  }
}

/**
 * Fetches a key unless fresh cached data exists (or an identical request is already in flight).
 * Returns the fetched/cached data; rejects on fetch failure after updating the cache error.
 */
export function fetchQuery<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: FetchQueryOptions = {},
): Promise<T> {
  const existing = records.get(key)
  const staleTime = options.staleTime ?? DEFAULT_STALE_TIME
  if (existing?.promise) return existing.promise as Promise<T>
  if (!options.force && existing && isFresh(existing, staleTime)) {
    return Promise.resolve(existing.data as T)
  }

  const base = existing ?? { ...EMPTY_SNAPSHOT, promise: null }
  const promise = Promise.resolve()
    .then(fetcher)
    .then(
      (data) => {
        const current = records.get(key) ?? base
        setRecord(key, {
          ...current,
          data,
          hasData: true,
          error: null,
          isFetching: false,
          updatedAt: Date.now(),
          stale: false,
          promise: null,
        })
        return data
      },
      (error: unknown) => {
        const current = records.get(key) ?? base
        setRecord(key, {
          ...current,
          error,
          isFetching: false,
          promise: null,
        })
        throw error
      },
    )

  setRecord(key, {
    ...base,
    error: null,
    isFetching: true,
    promise,
  })
  return promise
}

/** Starts a fetch only when the key is missing, stale, or older than `staleTime`. */
export function prefetchQuery<T>(
  key: string,
  fetcher: () => Promise<T>,
  options: FetchQueryOptions = {},
): Promise<T> {
  return fetchQuery(key, fetcher, options)
}

/** Whether cached data exists and is still within the fresh window. */
export function isQueryFresh(key: string, staleTime = DEFAULT_STALE_TIME): boolean {
  const record = records.get(key)
  return Boolean(record && isFresh(record, staleTime))
}

/** Marks matching entries stale while preserving their cached data. */
export function invalidateQueries(predicate: (key: string) => boolean): void {
  for (const [key, record] of [...records.entries()]) {
    if (!predicate(key)) continue
    if (record.stale) continue
    setRecord(key, { ...record, stale: true })
  }
}

/** Marks one entry stale without discarding its cached data. */
export function invalidateQuery(key: string): void {
  invalidateQueries((entryKey) => entryKey === key)
}

/**
 * Updates cached data locally (e.g. merging a "load more" page) without
 * clearing freshness or triggering a network request.
 */
export function setQueryData<T>(key: string, updater: T | ((previous: T | undefined) => T)): void {
  const existing = records.get(key)
  if (!existing) return
  const nextValue =
    typeof updater === 'function'
      ? (updater as (previous: T | undefined) => T)(existing.data as T | undefined)
      : updater
  setRecord(key, {
    ...existing,
    data: nextValue,
    hasData: true,
    error: null,
  })
}

/** Clears all cached entries and notifies any mounted subscribers. */
export function clearQueryCache(): void {
  const existingKeys = [...records.keys()]
  records.clear()
  lastAccess.clear()
  accessClock = 0
  for (const key of existingKeys) emit(key)
}

/** Test helper: approximate current cache entry count. */
export function queryCacheSize(): number {
  return records.size
}
