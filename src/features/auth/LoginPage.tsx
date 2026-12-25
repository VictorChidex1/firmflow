import { Eye, EyeOff, Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth/authContext'
import { usePageTitle } from '@/lib/seo'

import { mapSignInError, safeNextPath } from './loginHelpers'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

export function LoginPage() {
  usePageTitle('Sign In — FirmFlow')

  const { status, user, signIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()

  const locationState = location.state as { from?: unknown } | null
  const queryNext = new URLSearchParams(location.search).get('next')
  const next = safeNextPath(locationState?.from ?? queryNext)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<{ email?: string; password?: string; form?: string }>({})
  const [submitting, setSubmitting] = useState(false)

  if (status === 'ready' && user) {
    return <Navigate to={next} replace />
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return

    const nextErrors: { email?: string; password?: string } = {}
    const trimmedEmail = email.trim()
    if (!trimmedEmail) nextErrors.email = 'Enter your email address.'
    else if (!EMAIL_PATTERN.test(trimmedEmail)) nextErrors.email = 'Enter a valid email address.'
    if (!password) nextErrors.password = 'Enter your password.'

    setErrors(nextErrors)
    if (nextErrors.email || nextErrors.password) return

    setSubmitting(true)
    try {
      await signIn(trimmedEmail, password)
      navigate(next, { replace: true })
    } catch (error) {
      setErrors({ form: mapSignInError(error) })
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
              <Lock className="size-3.5" aria-hidden="true" />
              Firm Workspace
            </p>
            <h1 className="text-[28px] leading-tight font-bold tracking-tight text-brand-navy">
              Sign in to FirmFlow
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              Use your FirmFlow account. Accounts are created by your firm administrator.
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

            <FormField id="login-email" label="Email address" error={errors.email} required>
              <Input
                id="login-email"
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

            <FormField id="login-password" label="Password" error={errors.password} required>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (errors.password) {
                      setErrors((current) => ({ ...current, password: undefined }))
                    }
                  }}
                  aria-invalid={errors.password ? true : undefined}
                  className="pr-11"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute top-1/2 right-1.5 inline-flex size-8 -translate-y-1/2 items-center justify-center rounded-md text-text-muted transition-colors hover:bg-surface-subtle hover:text-brand-navy focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  {showPassword ? (
                    <EyeOff className="size-4" aria-hidden="true" />
                  ) : (
                    <Eye className="size-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </FormField>

            <div className="flex justify-end">
              <Link
                to="/forgot-password"
                className="rounded-sm text-xs font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                Forgot password?
              </Link>
            </div>

            <Button type="submit" className="h-10 w-full" disabled={submitting}>
              {submitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>

          <p className="mt-5 text-center text-sm text-text-secondary">
            New to FirmFlow?{' '}
            <Link
              to={next !== '/app' ? `/register?next=${encodeURIComponent(next)}` : '/register'}
              className="rounded-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              Create an account
            </Link>
          </p>

          <p className="mt-6 text-center text-xs text-text-muted">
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
