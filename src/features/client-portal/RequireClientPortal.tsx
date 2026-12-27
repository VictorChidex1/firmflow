import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'

import { LoadingState } from '@/components/feedback/LoadingState'
import { useAuth } from '@/lib/auth/authContext'

/** Client Portal route guard (UX only; server callables enforce access). */
export function RequireClientPortal({ children }: { children: ReactNode }) {
  const { status, user } = useAuth()
  const location = useLocation()

  if (status === 'loading') {
    return <LoadingState label="Checking your Client Portal session…" />
  }
  if (!user) {
    const from = `${location.pathname}${location.search}`
    return <Navigate to={`/client/login?next=${encodeURIComponent(from)}`} replace />
  }
  if (!user.emailVerified) {
    const next = `${location.pathname}${location.search}`
    return <Navigate to={`/verify-email?next=${encodeURIComponent(next)}`} replace />
  }
  return <>{children}</>
}
