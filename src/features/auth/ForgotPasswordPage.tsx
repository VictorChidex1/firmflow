import { KeyRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate } from 'react-router-dom'

import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth/authContext'
import { usePageTitle } from '@/lib/seo'

import { mapPasswordResetError } from './loginHelpers'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function ForgotPasswordPage() {
  usePageTitle('Reset password — FirmFlow')
  const { status, user, requestPasswordReset } = useAuth()

  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | undefined>()
  const [sent, setSent] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  if (status === 'ready' && user) {
    return <Navigate to="/app" replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const trimmed = email.trim()
    if (!trimmed) {
      setError('Enter your email address.')
      return
    }
    if (!EMAIL_PATTERN.test(trimmed)) {
      setError('Enter a valid email address.')
      return
    }
    setError(undefined)
    setFormError(undefined)
    setSubmitting(true)
    try {
      await requestPasswordReset(trimmed)
      setSent(true)
    } catch (caught) {
      const code =
        typeof caught === 'object' && caught !== null && 'code' in caught
          ? String((caught as { code: unknown }).code)
          : ''
      if (code.includes('user-not-found')) {
        setSent(true)
      } else {
        setFormError(mapPasswordResetError(caught))
      }
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="bg-surface-canvas">
      <div className="mx-auto flex min-h-[70vh] w-full max-w-md items-center px-4 py-14 sm:px-0 sm:py-20">
        <div className="w-full rounded-2xl border border-border bg-surface-default p-6 shadow-sm sm:p-8">
          <div className="mb-6 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
              <KeyRound className="size-3.5" aria-hidden="true" />
              Account recovery
            </p>
            <h1 className="text-[28px] leading-tight font-bold tracking-tight text-brand-navy">
              Reset your password
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              Enter your account email and we&apos;ll send a password reset link if an account
              exists for it.
            </p>
          </div>

          {sent ? (
            <div className="space-y-4">
              <p
                role="status"
                className="rounded-lg border border-state-success/25 bg-state-success-tint px-3 py-2.5 text-sm leading-relaxed text-state-success"
              >
                If an account exists for {email.trim()}, password reset instructions have been sent.
                Check your inbox and spam folder.
              </p>
              <p className="text-xs leading-relaxed text-text-muted">
                In the local emulator, reset emails appear in the Firebase Emulator UI.
              </p>
              <Button asChild variant="outline" className="w-full">
                <Link to="/login">Back to sign in</Link>
              </Button>
            </div>
          ) : (
            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              {formError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
                >
                  {formError}
                </p>
              ) : null}
              <FormField id="reset-email" label="Email address" error={error} required>
                <Input
                  id="reset-email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  value={email}
                  onChange={(event) => {
                    setEmail(event.target.value)
                    if (error) setError(undefined)
                  }}
                  aria-invalid={error ? true : undefined}
                  placeholder="you@yourfirm.com"
                />
              </FormField>
              <Button type="submit" className="h-10 w-full" disabled={submitting}>
                {submitting ? 'Sending…' : 'Send reset instructions'}
              </Button>
            </form>
          )}

          {!sent ? (
            <p className="mt-4 text-center text-sm text-text-secondary">
              Remembered your password?{' '}
              <Link
                to="/login"
                className="rounded-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                Sign in
              </Link>
            </p>
          ) : null}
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
