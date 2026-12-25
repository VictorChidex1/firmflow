import { MailCheck } from 'lucide-react'
import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router-dom'

import { LoadingState } from '@/components/feedback/LoadingState'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/authContext'
import { usePageTitle } from '@/lib/seo'

import { safeNextPath } from './loginHelpers'

export function VerifyEmailPage() {
  usePageTitle('Verify your email — FirmFlow')
  const { status, user, refreshUser, resendVerificationEmail, signOut } = useAuth()
  const location = useLocation()
  const next = safeNextPath(new URLSearchParams(location.search).get('next'))

  const [resending, setResending] = useState(false)
  const [checking, setChecking] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (status === 'loading') {
    return <LoadingState label="Checking your session…" />
  }
  if (!user) {
    return <Navigate to="/login" replace />
  }
  if (user.emailVerified) {
    return <Navigate to={next} replace />
  }

  async function handleResend() {
    if (resending) return
    setResending(true)
    setMessage(null)
    setError(null)
    try {
      await resendVerificationEmail()
      setMessage('Verification email sent. Check your inbox and spam folder.')
    } catch {
      setError('We could not resend the verification email. Please try again shortly.')
    } finally {
      setResending(false)
    }
  }

  async function handleCheck() {
    if (checking) return
    setChecking(true)
    setMessage(null)
    setError(null)
    try {
      await refreshUser()
    } catch {
      setError('We could not check your verification status. Please try again.')
    } finally {
      setChecking(false)
    }
  }

  return (
    <div className="bg-surface-canvas">
      <div className="mx-auto flex min-h-[70vh] w-full max-w-md items-center px-4 py-14 sm:px-0 sm:py-20">
        <div className="w-full rounded-2xl border border-border bg-surface-default p-6 shadow-sm sm:p-8">
          <div className="mb-6 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
              <MailCheck className="size-3.5" aria-hidden="true" />
              Email verification
            </p>
            <h1 className="text-[28px] leading-tight font-bold tracking-tight text-brand-navy">
              Verify your email address
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              We sent a verification link to{' '}
              <span className="font-medium text-text-primary">{user.email ?? 'your email'}</span>.
              Verify your email before creating a firm or accepting an invitation.
            </p>
          </div>

          {message ? (
            <p
              role="status"
              className="mb-4 rounded-lg border border-state-success/25 bg-state-success-tint px-3 py-2 text-sm text-state-success"
            >
              {message}
            </p>
          ) : null}
          {error ? (
            <p
              role="alert"
              className="mb-4 rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
            >
              {error}
            </p>
          ) : null}

          <div className="space-y-3">
            <Button
              type="button"
              className="h-10 w-full"
              onClick={() => void handleCheck()}
              disabled={checking}
            >
              {checking ? 'Checking…' : "I've verified my email"}
            </Button>
            <Button
              type="button"
              variant="outline"
              className="h-10 w-full"
              onClick={() => void handleResend()}
              disabled={resending}
            >
              {resending ? 'Sending…' : 'Resend verification email'}
            </Button>
            <Button
              type="button"
              variant="ghost"
              className="h-10 w-full"
              onClick={() => void signOut()}
            >
              Sign out
            </Button>
          </div>

          <p className="mt-5 text-xs leading-relaxed text-text-muted">
            In the local emulator, verification emails and links appear in the Firebase Emulator UI
            at <span className="font-medium">http://127.0.0.1:4000</span>.
          </p>
          <p className="mt-3 text-center text-xs text-text-muted">
            <Link
              to="/"
              className="rounded-sm font-medium text-text-secondary hover:text-brand-blue focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Back to homepage
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
