import { Lock, LogOut, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { updateCurrentUserDisplayName } from '@/lib/auth/authService'
import { useAuth } from '@/lib/auth/authContext'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import {
  ensureUserProfile,
  revokeMySessions,
  workspaceErrorMessage,
} from '@/lib/workspace/workspaceService'

import { mapPasswordResetError } from '../auth/loginHelpers'

/** Personal account details, password reset, and session security controls. */
export function AccountSecuritySettings() {
  const { user, requestPasswordReset, signOut } = useAuth()
  const { profile, refresh } = useWorkspace()

  const [displayName, setDisplayName] = useState(
    () => profile?.displayName || user?.displayName || '',
  )
  const [nameError, setNameError] = useState<string | undefined>()
  const [profileMessage, setProfileMessage] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | undefined>()
  const [savingProfile, setSavingProfile] = useState(false)

  const [resetting, setResetting] = useState(false)
  const [resetMessage, setResetMessage] = useState<string | null>(null)
  const [resetError, setResetError] = useState<string | undefined>()

  const [confirmSignOut, setConfirmSignOut] = useState(false)
  const [revoking, setRevoking] = useState(false)
  const [sessionError, setSessionError] = useState<string | undefined>()

  const email = user?.email ?? profile?.email ?? ''

  async function handleDisplayName(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (savingProfile) return
    const trimmed = displayName.trim()
    if (!trimmed) {
      setNameError('Enter your name.')
      return
    }
    if (trimmed.length > 80) {
      setNameError('Name must be 80 characters or fewer.')
      return
    }
    setNameError(undefined)
    setProfileError(undefined)
    setProfileMessage(null)
    setSavingProfile(true)
    try {
      await ensureUserProfile(trimmed)
      await updateCurrentUserDisplayName(trimmed)
      await refresh()
      setProfileMessage('Display name updated.')
    } catch {
      setProfileError('We could not update your display name. Please try again.')
    } finally {
      setSavingProfile(false)
    }
  }

  async function handlePasswordReset() {
    if (resetting || !email) return
    setResetting(true)
    setResetError(undefined)
    setResetMessage(null)
    try {
      await requestPasswordReset(email)
      setResetMessage(`Password reset instructions sent to ${email}.`)
    } catch (error) {
      setResetError(mapPasswordResetError(error))
    } finally {
      setResetting(false)
    }
  }

  async function handleRevokeSessions() {
    if (revoking) return
    setRevoking(true)
    setSessionError(undefined)
    try {
      await revokeMySessions()
      await signOut()
    } catch (error) {
      setSessionError(
        workspaceErrorMessage(error, 'We could not revoke your sessions. Please try again.'),
      )
      setRevoking(false)
    }
  }

  return (
    <div id="account-security" className="scroll-mt-24 space-y-6">
      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
            <UserRound className="size-5 text-brand-blue" aria-hidden="true" />
            Account details
          </h2>
          <CardDescription>
            Your personal profile. Account email changes are not available yet.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <form noValidate onSubmit={handleDisplayName} className="space-y-4">
            {profileError ? (
              <p
                role="alert"
                className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
              >
                {profileError}
              </p>
            ) : null}
            {profileMessage ? (
              <p
                role="status"
                className="rounded-lg border border-state-success/25 bg-state-success-tint px-3 py-2 text-sm text-state-success"
              >
                {profileMessage}
              </p>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="settings-display-name" label="Display name" error={nameError} required>
                <Input
                  id="settings-display-name"
                  value={displayName}
                  onChange={(event) => {
                    setDisplayName(event.target.value)
                    if (nameError) setNameError(undefined)
                  }}
                  aria-invalid={nameError ? true : undefined}
                />
              </FormField>
              <div className="space-y-1.5">
                <p className="text-sm font-medium text-brand-navy">Email address</p>
                <div className="flex h-9 items-center gap-2 rounded-md border border-border bg-surface-canvas px-3 text-sm text-text-secondary">
                  <Mail className="size-4 shrink-0 text-text-muted" aria-hidden="true" />
                  <span className="min-w-0 truncate">{email || '—'}</span>
                  <StatusBadge
                    label={user?.emailVerified ? 'Verified' : 'Unverified'}
                    tone={user?.emailVerified ? 'success' : 'warning'}
                    className="ml-auto shrink-0"
                  />
                </div>
              </div>
            </div>
            <Button type="submit" variant="outline" className="h-9" disabled={savingProfile}>
              {savingProfile ? 'Saving…' : 'Save display name'}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
            <ShieldCheck className="size-5 text-brand-blue" aria-hidden="true" />
            Security
          </h2>
          <CardDescription>
            Password recovery and session controls for your FirmFlow account.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {resetError ? (
            <p
              role="alert"
              className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
            >
              {resetError}
            </p>
          ) : null}
          {resetMessage ? (
            <p
              role="status"
              className="rounded-lg border border-state-success/25 bg-state-success-tint px-3 py-2 text-sm text-state-success"
            >
              {resetMessage}
            </p>
          ) : null}
          {sessionError ? (
            <p
              role="alert"
              className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
            >
              {sessionError}
            </p>
          ) : null}

          <div className="divide-y divide-border rounded-xl border border-border">
            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                  <Lock className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-brand-navy">Password</p>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    Send a password reset link to {email || 'your account email'}.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handlePasswordReset()}
                disabled={resetting || !email}
              >
                {resetting ? 'Sending…' : 'Send reset email'}
              </Button>
            </div>

            <div className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                  <LogOut className="size-4" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-sm font-medium text-brand-navy">Active sessions</p>
                  <p className="text-xs leading-relaxed text-text-secondary">
                    Sign out everywhere, including this device. You&apos;ll need to sign in again.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setConfirmSignOut(true)}
                disabled={revoking}
              >
                {revoking ? 'Signing out…' : 'Sign out all sessions'}
              </Button>
            </div>
          </div>

          <p className="text-xs leading-relaxed text-text-muted">
            FirmFlow never stores your password. Password reset and email verification are handled
            by Firebase Authentication. Multi-factor authentication is not configured yet.
          </p>
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmSignOut}
        onOpenChange={setConfirmSignOut}
        title="Sign out of all sessions?"
        description="This revokes access on every device where your account is signed in, including this one."
        confirmLabel="Sign out all sessions"
        destructive
        onConfirm={() => void handleRevokeSessions()}
      />
    </div>
  )
}
