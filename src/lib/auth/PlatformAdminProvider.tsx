import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { useAuth } from './authContext'
import {
  PlatformAdminContext,
  type PlatformAdminCheckStatus,
  type PlatformAdminContextValue,
} from './platformAdminContext'
import { fetchPlatformAdminStatus } from './platformAdminService'

interface AdminResult {
  userId: string
  isAdmin: boolean
}

/**
 * Resolves platform-admin UI visibility for the signed-in user inside the
 * Firm Workspace shell. Purely presentational: server callables and Firestore
 * rules remain the authorization boundary.
 */
export function PlatformAdminProvider({ children }: { children: ReactNode }) {
  const { status: authStatus, user } = useAuth()
  const userId = user?.uid ?? null
  const [result, setResult] = useState<AdminResult | null>(null)
  const [failedUserId, setFailedUserId] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (authStatus !== 'ready' || !userId) return

    let cancelled = false
    fetchPlatformAdminStatus()
      .then((isAdmin) => {
        if (cancelled) return
        setResult({ userId, isAdmin })
      })
      .catch(() => {
        if (cancelled) return
        setFailedUserId(userId)
      })

    return () => {
      cancelled = true
    }
  }, [authStatus, userId, attempt])

  const retry = useCallback(() => {
    setFailedUserId(null)
    setAttempt((current) => current + 1)
  }, [])

  const hasResult = result !== null && result.userId === userId
  const hasFailed = failedUserId === userId
  const status: PlatformAdminCheckStatus =
    authStatus !== 'ready' || !userId
      ? 'idle'
      : hasResult
        ? 'ready'
        : hasFailed
          ? 'error'
          : 'loading'
  const isAdmin = hasResult ? result.isAdmin : false

  const value = useMemo<PlatformAdminContextValue>(
    () => ({ status, isAdmin, retry }),
    [status, isAdmin, retry],
  )

  return <PlatformAdminContext.Provider value={value}>{children}</PlatformAdminContext.Provider>
}
