import { Building2, MailCheck } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { LoadingState } from '@/components/feedback/LoadingState'
import { Button } from '@/components/ui/button'
import { useAuth } from '@/lib/auth/authContext'
import { usePageTitle } from '@/lib/seo'
import { workspaceErrorMessage } from '@/lib/workspace/workspaceService'

import {
  acceptClientPortalInvitation,
  getClientPortalInvitationPreview,
  type PortalInvitationPreview,
} from './portalService'

function formatExpiry(iso: string | null): string {
  if (!iso) return 'soon'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'soon'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    date,
  )
}

export function ClientAcceptInvitePage() {
  usePageTitle('Accept Client Portal invitation — FirmFlow')
  const { status: authStatus, user, refreshUser, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const token = new URLSearchParams(location.search).get('token') ?? ''
  const nextPath = `${location.pathname}${location.search}`

  const [loaded, setLoaded] = useState<{
    token: string
    preview?: PortalInvitationPreview
    error?: string
  } | null>(null)
  const [accepting, setAccepting] = useState(false)
  const [acceptError, setAcceptError] = useState<string | null>(null)

  const userEmail = user?.email?.trim().toLowerCase() ?? ''

  useEffect(() => {
    if (authStatus !== 'ready' || !user || !user.emailVerified || !token) return
    let cancelled = false
    getClientPortalInvitationPreview(token)
      .then((preview) => {
        if (!cancelled) setLoaded({ token, preview })
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setLoaded({
            token,
            error: workspaceErrorMessage(
              error,
              'This Client Portal invitation could not be loaded.',
            ),
          })
        }
      })
    return () => {
      cancelled = true
    }
  }, [authStatus, user, token])

  if (!token) {
    return (
      <PortalInviteShell title="Invitation link missing" icon={<MailCheck className="size-4" />}>
        <p className="text-sm leading-relaxed text-text-secondary">
          This Client Portal invitation link is incomplete. Ask your accounting firm for a new link.
        </p>
        <Button asChild className="w-full">
          <Link to="/client/login">Go to Client Portal sign in</Link>
        </Button>
      </PortalInviteShell>
    )
  }

  if (authStatus === 'loading') {
    return (
      <div className="bg-surface-canvas py-16">
        <LoadingState label="Checking your session…" />
      </div>
    )
  }

  if (!user) {
    return (
      <PortalInviteShell
        title="You've been invited to a Client Portal"
        icon={<Building2 className="size-4" />}
      >
        <p className="text-sm leading-relaxed text-text-secondary">
          Sign in with the email address that received this invitation, or create an account with
          that email to accept it.
        </p>
        <div className="space-y-3">
          <Button asChild className="h-10 w-full">
            <Link to={`/client/login?next=${encodeURIComponent(nextPath)}`}>Sign in to accept</Link>
          </Button>
          <Button asChild variant="outline" className="h-10 w-full">
            <Link to={`/register?next=${encodeURIComponent(nextPath)}`}>Create an account</Link>
          </Button>
        </div>
        <p className="text-center text-xs text-text-muted">
          <Link to="/" className="font-medium hover:text-brand-blue">
            Back to homepage
          </Link>
        </p>
      </PortalInviteShell>
    )
  }

  if (!user.emailVerified) {
    return <Navigate to={`/verify-email?next=${encodeURIComponent(nextPath)}`} replace />
  }

  const current = loaded?.token === token ? loaded : null
  if (!current) {
    return (
      <div className="bg-surface-canvas py-16">
        <LoadingState label="Loading invitation…" />
      </div>
    )
  }

  if (current.error || !current.preview) {
    return (
      <PortalInviteShell title="Invitation unavailable" icon={<MailCheck className="size-4" />}>
        <p role="alert" className="text-sm leading-relaxed text-state-danger">
          {current.error || 'This Client Portal invitation could not be loaded.'}
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link to="/client/login">Go to Client Portal sign in</Link>
        </Button>
      </PortalInviteShell>
    )
  }

  const preview = current.preview
  const emailMatches = preview.invitedEmail.toLowerCase() === userEmail

  async function handleAccept() {
    if (accepting) return
    setAccepting(true)
    setAcceptError(null)
    try {
      await acceptClientPortalInvitation(token)
      await refreshUser().catch(() => undefined)
      navigate('/client', { replace: true })
    } catch (error) {
      setAcceptError(
        workspaceErrorMessage(error, 'We could not accept this invitation. Please try again.'),
      )
    } finally {
      setAccepting(false)
    }
  }

  if (preview.status !== 'pending') {
    return (
      <PortalInviteShell
        title="Invitation no longer available"
        icon={<MailCheck className="size-4" />}
      >
        <p className="text-sm leading-relaxed text-text-secondary">
          {preview.status === 'expired'
            ? 'This invitation has expired. Ask your accounting firm for a new link.'
            : 'This invitation has already been used or revoked.'}
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link to="/client/login">Go to Client Portal sign in</Link>
        </Button>
      </PortalInviteShell>
    )
  }

  return (
    <PortalInviteShell
      title={`Open your ${preview.firmDisplayName} Client Portal`}
      icon={<Building2 className="size-4" />}
    >
      <dl className="space-y-2 rounded-xl border border-border bg-surface-canvas p-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-text-muted">Accounting firm</dt>
          <dd className="text-right font-medium text-brand-navy">{preview.firmDisplayName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-text-muted">Client</dt>
          <dd className="text-right font-medium text-brand-navy">{preview.clientDisplayName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-text-muted">Invited email</dt>
          <dd className="min-w-0 truncate font-medium text-brand-navy">{preview.invitedEmail}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-text-muted">Expires</dt>
          <dd className="text-text-secondary">{formatExpiry(preview.expiresAt)}</dd>
        </div>
      </dl>

      {!emailMatches ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm leading-relaxed text-state-danger">
            This invitation was sent to {preview.invitedEmail}, but you&apos;re signed in as{' '}
            {user.email}. Sign out and sign in with the invited email address.
          </p>
          <Button type="button" variant="outline" className="w-full" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      ) : (
        <div className="space-y-3">
          {acceptError ? (
            <p role="alert" className="text-sm leading-relaxed text-state-danger">
              {acceptError}
            </p>
          ) : null}
          <Button
            type="button"
            className="h-10 w-full"
            onClick={() => void handleAccept()}
            disabled={accepting}
          >
            {accepting ? 'Opening portal…' : 'Accept invitation'}
          </Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => void signOut()}>
            Not you? Sign out
          </Button>
        </div>
      )}
    </PortalInviteShell>
  )
}

function PortalInviteShell({
  title,
  icon,
  children,
}: {
  title: string
  icon: ReactNode
  children: ReactNode
}) {
  return (
    <div className="bg-surface-canvas">
      <div className="mx-auto flex min-h-[70vh] w-full max-w-md items-center px-4 py-14 sm:px-0 sm:py-20">
        <div className="w-full rounded-2xl border border-border bg-surface-default p-6 shadow-sm sm:p-8">
          <div className="mb-6 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
              {icon}
              Client Portal
            </p>
            <h1 className="text-[26px] leading-tight font-bold tracking-tight text-brand-navy">
              {title}
            </h1>
          </div>
          <div className="space-y-4">{children}</div>
          <p className="mt-5 text-center text-xs text-text-muted">
            <Link to="/" className="font-medium hover:text-brand-blue">
              Back to homepage
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}
