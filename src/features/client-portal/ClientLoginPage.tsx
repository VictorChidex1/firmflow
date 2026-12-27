import { Lock } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth/authContext'
import { usePageTitle } from '@/lib/seo'

import { mapSignInError, safeNextPath } from '@/features/auth/loginHelpers'

function portalNextPath(raw: string | null): string {
  const safe = safeNextPath(raw)
  return safe.startsWith('/client') ? safe : '/client'
}

export function ClientLoginPage() {
  usePageTitle('Client Portal sign in — FirmFlow')
  const { status, user, signIn } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const next = portalNextPath(new URLSearchParams(location.search).get('next'))

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      nextErrors.email = 'Enter a valid email address.'
    }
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
              FirmFlow Client Portal
            </p>
            <h1 className="text-[28px] leading-tight font-bold tracking-tight text-brand-navy">
              Sign in to your Client Portal
            </h1>
            <p className="text-sm leading-relaxed text-text-secondary">
              Use the email address your accounting firm invited to the Client Portal.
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
            <FormField id="client-login-email" label="Email address" error={errors.email} required>
              <Input
                id="client-login-email"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value)
                  if (errors.email) setErrors((current) => ({ ...current, email: undefined }))
                }}
                aria-invalid={errors.email ? true : undefined}
                placeholder="you@yourbusiness.com"
              />
            </FormField>
            <FormField id="client-login-password" label="Password" error={errors.password} required>
              <Input
                id="client-login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value)
                  if (errors.password) setErrors((current) => ({ ...current, password: undefined }))
                }}
                aria-invalid={errors.password ? true : undefined}
              />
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
              {submitting ? 'Signing in…' : 'Sign in to Client Portal'}
            </Button>
          </form>

          <p className="mt-5 rounded-lg border border-border bg-surface-canvas px-3 py-2.5 text-xs leading-relaxed text-text-muted">
            Client Portal access is invitation-only. Ask your accounting firm to send you an
            invitation if you don&apos;t have one yet.
          </p>
          <p className="mt-5 text-center text-xs text-text-muted">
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
