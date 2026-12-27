import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { useAuth } from '@/lib/auth/authContext'
import { clearQueryCache } from '@/lib/data/queryCache'

import { readStoredActiveFirm, storeActiveFirm } from './activeFirmStorage'
import {
  WorkspaceContext,
  type WorkspaceContextValue,
  type WorkspaceStatus,
} from './workspaceContext'
import { fetchMyWorkspace, type WorkspaceData } from './workspaceService'

interface LoadedWorkspace extends WorkspaceData {
  userId: string
}

interface Selection {
  userId: string
  firmId: string
}

/**
 * Loads the signed-in user's profile + active firm memberships through the
 * server-authorized callable and maintains the explicit active-firm selection.
 */
export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const userId = user?.uid ?? null
  const [loaded, setLoaded] = useState<LoadedWorkspace | null>(null)
  const [failedUserId, setFailedUserId] = useState<string | null>(null)
  const [selection, setSelection] = useState<Selection | null>(null)
  const previousUserIdRef = useRef<string | null>(null)

  useEffect(() => {
    const previousUserId = previousUserIdRef.current
    if (previousUserId && previousUserId !== userId) clearQueryCache()
    previousUserIdRef.current = userId
  }, [userId])

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    fetchMyWorkspace()
      .then((data) => {
        if (cancelled) return
        setLoaded({ ...data, userId })
        setFailedUserId(null)
      })
      .catch(() => {
        if (cancelled) return
        setFailedUserId(userId)
      })
    return () => {
      cancelled = true
    }
  }, [userId])

  const refresh = useCallback(
    async (preferredFirmId?: string) => {
      if (!userId) return
      try {
        const data = await fetchMyWorkspace()
        setLoaded({ ...data, userId })
        setFailedUserId(null)
        if (preferredFirmId && data.firms.some((firm) => firm.id === preferredFirmId)) {
          storeActiveFirm(userId, preferredFirmId)
          setSelection({ userId, firmId: preferredFirmId })
        }
      } catch {
        setFailedUserId(userId)
      }
    },
    [userId],
  )

  const hasLoaded = loaded !== null && loaded.userId === userId
  const hasFailed = failedUserId === userId
  const status: WorkspaceStatus = !userId
    ? 'idle'
    : hasLoaded
      ? 'ready'
      : hasFailed
        ? 'error'
        : 'loading'

  const firms = useMemo(() => (hasLoaded ? loaded.firms : []), [hasLoaded, loaded])
  const profile = hasLoaded ? loaded.profile : null

  let activeFirmId: string | null = null
  if (hasLoaded && userId) {
    const stored = selection?.userId === userId ? selection.firmId : readStoredActiveFirm(userId)
    if (stored && firms.some((firm) => firm.id === stored)) activeFirmId = stored
    else if (firms.length > 0) activeFirmId = firms[0]!.id
  }
  const activeFirm = activeFirmId ? (firms.find((firm) => firm.id === activeFirmId) ?? null) : null

  const switchFirm = useCallback(
    (firmId: string) => {
      if (!userId) return
      if (!firms.some((firm) => firm.id === firmId)) return
      storeActiveFirm(userId, firmId)
      setSelection({ userId, firmId })
    },
    [userId, firms],
  )

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      status,
      profile,
      firms,
      activeFirm,
      activeRole: activeFirm?.role ?? null,
      switchFirm,
      refresh,
    }),
    [status, profile, firms, activeFirm, switchFirm, refresh],
  )

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>
}
