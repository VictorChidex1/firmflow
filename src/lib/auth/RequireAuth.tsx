import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { LoadingState } from '@/components/feedback/LoadingState'

import { useAuth } from './authContext'

/**
 * Client-side route guard (UX only — never the security boundary).
 * Signed-out visitors are redirected to /login with a return path; signed-in
 * users with an unverified email are sent to /verify-email first.
 */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <LoadingState label="Checking your session…" />
  }

  if (!user) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to="/login" replace state={{ from }} />
  }

  if (!user.emailVerified) {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={`/verify-email?next=${encodeURIComponent(next)}`} replace />
  }

  if (user.portalClient) {
    return <Navigate to="/client" replace />
  }

  return <>{children}</>
}
