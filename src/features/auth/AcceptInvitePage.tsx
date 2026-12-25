import { Building2, MailCheck } from 'lucide-react'
import { useEffect, useState, type ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'

import { LoadingState } from '@/components/feedback/LoadingState'
import { Button } from '@/components/ui/button'
import { FIRM_ROLE_LABELS, type FirmRole } from '@firmflow/shared'

import { useAuth } from '@/lib/auth/authContext'
import { usePageTitle } from '@/lib/seo'
import { storeActiveFirm } from '@/lib/workspace/activeFirmStorage'
import {
  acceptFirmInvitation,
  fetchInvitationPreview,
  workspaceErrorMessage,
  type InvitationPreview,
} from '@/lib/workspace/workspaceService'

function roleLabel(role: string): string {
  return FIRM_ROLE_LABELS[role as FirmRole] ?? role
}

function formatExpiry(iso: string | null): string {
  if (!iso) return 'soon'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return 'soon'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    date,
  )
}

export function AcceptInvitePage() {
  usePageTitle('Accept invitation — FirmFlow')
  const { status: authStatus, user, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const token = new URLSearchParams(location.search).get('token') ?? ''
  const nextPath = `${location.pathname}${location.search}`

  const [loaded, setLoaded] = useState<{
    token: string
    preview?: InvitationPreview
    error?: string
  } | null>(null)
  const [accepting, setAccepting] = useState(false)
  const [acceptError, setAcceptError] = useState<string | null>(null)

  const userEmail = user?.email?.trim().toLowerCase() ?? ''

  useEffect(() => {
    if (authStatus !== 'ready' || !user || !user.emailVerified || !token) return
    let cancelled = false
    fetchInvitationPreview(token)
      .then((result) => {
        if (cancelled) return
        setLoaded({ token, preview: result })
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setLoaded({
          token,
          error: workspaceErrorMessage(error, 'This invitation could not be loaded.'),
        })
      })
    return () => {
      cancelled = true
    }
  }, [authStatus, user, token])

  if (!token) {
    return (
      <InviteShell title="Invitation link missing" icon={<MailCheck className="size-4" />}>
        <p className="text-sm leading-relaxed text-text-secondary">
          This invitation link is incomplete. Ask your firm administrator for a new invitation link.
        </p>
        <Button asChild className="w-full">
          <Link to="/login">Go to sign in</Link>
        </Button>
      </InviteShell>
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
      <InviteShell title="You've been invited to FirmFlow" icon={<Building2 className="size-4" />}>
        <p className="text-sm leading-relaxed text-text-secondary">
          Sign in with the email address that received this invitation, or create an account with
          that email to accept it.
        </p>
        <div className="space-y-3">
          <Button asChild className="h-10 w-full">
            <Link to={`/login?next=${encodeURIComponent(nextPath)}`}>Sign in to accept</Link>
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
      </InviteShell>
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
      <InviteShell title="Invitation unavailable" icon={<MailCheck className="size-4" />}>
        <p role="alert" className="text-sm leading-relaxed text-state-danger">
          {current.error || 'This invitation could not be loaded.'}
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link to="/app">Go to workspace</Link>
        </Button>
      </InviteShell>
    )
  }

  const preview = current.preview

  const emailMatches = preview.invitedEmail.toLowerCase() === userEmail

  async function handleAccept() {
    if (accepting) return
    setAccepting(true)
    setAcceptError(null)
    try {
      const result = await acceptFirmInvitation(token)
      if (user) storeActiveFirm(user.uid, result.firmId)
      navigate('/app', { replace: true })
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
      <InviteShell title="Invitation no longer available" icon={<MailCheck className="size-4" />}>
        <p className="text-sm leading-relaxed text-text-secondary">
          {preview.status === 'expired'
            ? 'This invitation has expired. Ask your firm administrator for a new link.'
            : 'This invitation has already been used or revoked.'}
        </p>
        <Button asChild variant="outline" className="w-full">
          <Link to="/app">Go to workspace</Link>
        </Button>
      </InviteShell>
    )
  }

  return (
    <InviteShell title={`Join ${preview.firmDisplayName}`} icon={<Building2 className="size-4" />}>
      <dl className="space-y-2 rounded-xl border border-border bg-surface-canvas p-4 text-sm">
        <div className="flex justify-between gap-3">
          <dt className="text-text-muted">Workspace</dt>
          <dd className="font-medium text-brand-navy">{preview.firmDisplayName}</dd>
        </div>
        <div className="flex justify-between gap-3">
          <dt className="text-text-muted">Role</dt>
          <dd className="font-medium text-brand-navy">{roleLabel(preview.role)}</dd>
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
            {accepting ? 'Joining…' : `Accept invitation`}
          </Button>
          <Button type="button" variant="ghost" className="w-full" onClick={() => void signOut()}>
            Not you? Sign out
          </Button>
        </div>
      )}
    </InviteShell>
  )
}

function InviteShell({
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
          <div className="mb-5 space-y-2">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
              {icon}
              Firm invitation
            </p>
            <h1 className="text-[28px] leading-tight font-bold tracking-tight text-brand-navy">
              {title}
            </h1>
          </div>
          <div className="space-y-4">{children}</div>
        </div>
      </div>
    </div>
  )
}
