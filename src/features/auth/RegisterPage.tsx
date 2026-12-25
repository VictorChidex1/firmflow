import { Lock, UserPlus } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth/authContext'
import { usePageTitle } from '@/lib/seo'
import { ensureUserProfile } from '@/lib/workspace/workspaceService'

import { mapSignUpError, safeNextPath } from './loginHelpers'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

interface FieldErrors {
  displayName?: string
  email?: string
  password?: string
  confirmPassword?: string
  form?: string
}

export function RegisterPage() {
  usePageTitle('Create account — FirmFlow')
  const { status, user, signUp } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const next = safeNextPath(new URLSearchParams(location.search).get('next'))

  const [displayName, setDisplayName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [errors, setErrors] = useState<FieldErrors>({})
  const [submitting, setSubmitting] = useState(false)

  if (status === 'ready' && user) {
    const destination = user.emailVerified ? next : `/verify-email?next=${encodeURIComponent(next)}`
    return <Navigate to={destination} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors: FieldErrors = {}
    const trimmedName = displayName.trim()
    const trimmedEmail = email.trim()
    if (!trimmedName) nextErrors.displayName = 'Enter your full name.'
    else if (trimmedName.length > 80)
      nextErrors.displayName = 'Name must be 80 characters or fewer.'
    if (!trimmedEmail) nextErrors.email = 'Enter your email address.'
    else if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Choose a password.'
    else if (password.length < 8) nextErrors.password = 'Use at least 8 characters.'
    if (password !== confirmPassword) nextErrors.confirmPassword = 'Passwords do not match.'

    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setSubmitting(true)
    try {
      await signUp(trimmedEmail, password, trimmedName)
      await ensureUserProfile(trimmedName).catch(() => undefined)
      navigate(`/verify-email?next=${encodeURIComponent(next)}`, { replace: true })
    } catch (error) {
      setErrors({ form: mapSignUpError(error) })
    } finally {
      setSubmitting(false)
    }
  }

  const loginHref = next !== '/app' ? `/login?next=${encodeURIComponent(next)}` : '/login'

  return (
    <div className="bg-surface-canvas">
      <div className="mx-auto flex min-h-[70vh] w-full max-w-md items-center px-4 py-14 sm:px-0 sm:py-20">
        <div className="w-full rounded-2xl border border-border bg-surface-default p-6 shadow-sm sm:p-8">
          <div className="mb-6 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
              <UserPlus className="size-3.5" aria-hidden="true" />
              Firm Workspace
            </p>
            <h1 className="text-[28px] leading-tight font-bold tracking-tight text-brand-navy">
              Create your FirmFlow account
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              Start by creating your account. You&apos;ll verify your email, then you can create
              your firm or accept an invitation.
            </p>
          </div>

          <form noValidate onSubmit={handleSubmit} className="space-y-4">
            {errors.form ? (
              <p
                role="alert"
                className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
              >
                {errors.form}
              </p>
            ) : null}

            <FormField id="register-name" label="Full name" error={errors.displayName} required>
              <Input
                id="register-name"
                type="text"
                autoComplete="name"
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value)
                  if (errors.displayName)
                    setErrors((current) => ({ ...current, displayName: undefined }))
                }}
                aria-invalid={errors.displayName ? true : undefined}
                placeholder="Morgan Booker"
              />
            </FormField>

            <FormField id="register-email" label="Email address" error={errors.email} required>
              <Input
                id="register-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (errors.email) setErrors((current) => ({ ...current, email: undefined }))
                }}
                aria-invalid={errors.email ? true : undefined}
                placeholder="you@yourfirm.com"
              />
            </FormField>

            <FormField
              id="register-password"
              label="Password"
              error={errors.password}
              hint="At least 8 characters."
              required
            >
              <Input
                id="register-password"
                type="password"
                autoComplete="new-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  if (errors.password) setErrors((current) => ({ ...current, password: undefined }))
                }}
                aria-invalid={errors.password ? true : undefined}
              />
            </FormField>

            <FormField
              id="register-confirm-password"
              label="Confirm password"
              error={errors.confirmPassword}
              required
            >
              <Input
                id="register-confirm-password"
                type="password"
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => {
                  setConfirmPassword(event.target.value)
                  if (errors.confirmPassword) {
                    setErrors((current) => ({ ...current, confirmPassword: undefined }))
                  }
                }}
                aria-invalid={errors.confirmPassword ? true : undefined}
              />
            </FormField>

            <Button type="submit" className="h-10 w-full" disabled={submitting}>
              {submitting ? 'Creating account…' : 'Create account'}
            </Button>
          </form>

          <p className="mt-5 flex items-center gap-1.5 text-xs text-text-muted">
            <Lock className="size-3.5 shrink-0" aria-hidden="true" />
            Your account is protected by Firebase Authentication.
          </p>

          <p className="mt-4 text-center text-sm text-text-secondary">
            Already have an account?{' '}
            <Link
              to={loginHref}
              className="rounded-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Sign in
            </Link>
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
