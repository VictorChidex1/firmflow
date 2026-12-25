import { FIRM_ROLE_LABELS, type AssignableFirmRole, type FirmRole } from '@firmflow/shared'
import { Copy, MailPlus, RefreshCw, Users } from 'lucide-react'
import { useEffect, useMemo, useState, type FormEvent } from 'react'

import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useAuth } from '@/lib/auth/authContext'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import {
  createFirmInvitation,
  fetchFirmTeam,
  revokeFirmInvitation,
  setMemberStatus,
  transferFirmOwnership,
  updateMemberRole,
  workspaceErrorMessage,
  type FirmInvitation,
  type TeamData,
  type TeamMember,
} from '@/lib/workspace/workspaceService'

function roleLabel(role: string): string {
  return FIRM_ROLE_LABELS[role as FirmRole] ?? role
}

function statusBadge(status: string): { label: string; tone: StatusTone } {
  if (status === 'active') return { label: 'Active', tone: 'success' }
  if (status === 'suspended') return { label: 'Suspended', tone: 'warning' }
  if (status === 'removed') return { label: 'Removed', tone: 'danger' }
  return { label: status, tone: 'neutral' }
}

function formatDate(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}

function canManageTarget(callerRole: FirmRole | null, targetRole: FirmRole): boolean {
  if (targetRole === 'owner' || targetRole === 'read_only') return false
  if (callerRole === 'owner') return true
  if (callerRole === 'admin') return targetRole === 'manager' || targetRole === 'staff'
  return false
}

type ConfirmAction = 'suspend' | 'remove' | 'transfer'

export function TeamPage() {
  const { user } = useAuth()
  const { activeFirm, activeRole, refresh } = useWorkspace()
  const firmId = activeFirm?.id ?? ''

  const [loaded, setLoaded] = useState<{ firmId: string; team: TeamData } | null>(null)
  const [failedFirmId, setFailedFirmId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<AssignableFirmRole>('staff')
  const [inviteError, setInviteError] = useState<string | undefined>()
  const [inviteLink, setInviteLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState<{ action: ConfirmAction; member: TeamMember } | null>(null)

  useEffect(() => {
    if (!firmId) return
    let cancelled = false
    fetchFirmTeam(firmId)
      .then((team) => {
        if (cancelled) return
        setLoaded({ firmId, team })
        setFailedFirmId(null)
      })
      .catch(() => {
        if (cancelled) return
        setFailedFirmId(firmId)
      })
    return () => {
      cancelled = true
    }
  }, [firmId, reloadKey])

  const team = loaded?.firmId === firmId ? loaded.team : null
  const failed = failedFirmId === firmId

  const inviteRoles = useMemo<AssignableFirmRole[]>(() => {
    if (activeRole === 'owner') return ['admin', 'manager', 'staff']
    if (activeRole === 'admin') return ['manager', 'staff']
    return []
  }, [activeRole])
  const canInvite = inviteRoles.length > 0

  function reloadTeam() {
    setReloadKey((current) => current + 1)
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!firmId || busy) return
    const email = inviteEmail.trim()
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setInviteError('Enter a valid email address.')
      return
    }
    setInviteError(undefined)
    setActionError(null)
    setBusy('invite')
    try {
      const result = await createFirmInvitation({ firmId, email, role: inviteRole })
      setInviteLink(`${window.location.origin}/accept-invite?token=${result.token}`)
      setCopied(false)
      setInviteEmail('')
      reloadTeam()
    } catch (error) {
      setActionError(
        workspaceErrorMessage(error, 'We could not create that invitation. Please try again.'),
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleRevoke(invitation: FirmInvitation) {
    if (!firmId || busy) return
    setBusy(`revoke:${invitation.id}`)
    setActionError(null)
    try {
      await revokeFirmInvitation({ firmId, invitationId: invitation.id })
      reloadTeam()
    } catch (error) {
      setActionError(
        workspaceErrorMessage(error, 'We could not revoke that invitation. Please try again.'),
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleRoleChange(member: TeamMember, role: AssignableFirmRole) {
    if (!firmId || busy || role === member.role) return
    setBusy(`role:${member.uid}`)
    setActionError(null)
    try {
      await updateMemberRole({ firmId, memberUid: member.uid, role })
      reloadTeam()
    } catch (error) {
      setActionError(
        workspaceErrorMessage(error, 'We could not change that member role. Please try again.'),
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleStatus(member: TeamMember, action: 'suspend' | 'reactivate' | 'remove') {
    if (!firmId || busy) return
    setBusy(`status:${member.uid}`)
    setActionError(null)
    try {
      await setMemberStatus({ firmId, memberUid: member.uid, action })
      reloadTeam()
    } catch (error) {
      setActionError(
        workspaceErrorMessage(error, 'We could not update that member. Please try again.'),
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleTransfer(member: TeamMember) {
    if (!firmId || busy) return
    setBusy(`transfer:${member.uid}`)
    setActionError(null)
    try {
      await transferFirmOwnership({ firmId, memberUid: member.uid })
      await refresh()
      reloadTeam()
    } catch (error) {
      setActionError(
        workspaceErrorMessage(error, 'We could not transfer ownership. Please try again.'),
      )
    } finally {
      setBusy(null)
    }
  }

  async function copyInviteLink() {
    if (!inviteLink) return
    try {
      await navigator.clipboard.writeText(inviteLink)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  if (!firmId) return null

  return (
    <div className="space-y-6">
      <PageHeader
        title="Team"
        description={`Manage members, roles, and invitations for ${activeFirm?.displayName ?? 'your firm'}.`}
        actions={
          <Button variant="outline" size="sm" onClick={reloadTeam}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      {actionError ? (
        <p
          role="alert"
          className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
        >
          {actionError}
        </p>
      ) : null}

      {!team && !failed ? <LoadingState label="Loading firm team…" /> : null}

      {!team && failed ? (
        <ErrorState
          description="Could not load the firm team. Check your connection and try again."
          onRetry={reloadTeam}
        />
      ) : null}

      {team && canInvite ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-brand-navy">
              <MailPlus className="size-5 text-brand-blue" aria-hidden="true" />
              Invite a member
            </CardTitle>
            <CardDescription>
              Creates a one-time invitation link (valid for 7 days). Email delivery is not
              configured yet — copy and share the link directly. Nobody is added until they accept
              while signed in with this email.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form
              noValidate
              onSubmit={handleInvite}
              className="flex flex-col gap-3 sm:flex-row sm:items-start"
            >
              <div className="min-w-0 flex-1">
                <FormField id="invite-email" label="Email address" error={inviteError} required>
                  <Input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(event) => {
                      setInviteEmail(event.target.value)
                      if (inviteError) setInviteError(undefined)
                    }}
                    placeholder="teammate@yourfirm.com"
                    aria-invalid={inviteError ? true : undefined}
                  />
                </FormField>
              </div>
              <div className="sm:w-40">
                <FormField id="invite-role" label="Role" required>
                  <select
                    id="invite-role"
                    value={inviteRoles.includes(inviteRole) ? inviteRole : inviteRoles[0]}
                    onChange={(event) => setInviteRole(event.target.value as AssignableFirmRole)}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {inviteRoles.map((role) => (
                      <option key={role} value={role}>
                        {roleLabel(role)}
                      </option>
                    ))}
                  </select>
                </FormField>
              </div>
              <Button type="submit" className="h-9 sm:mt-6" disabled={busy === 'invite'}>
                {busy === 'invite' ? 'Creating link…' : 'Create invite link'}
              </Button>
            </form>

            {inviteLink ? (
              <div className="space-y-2 rounded-xl border border-brand-blue-border bg-brand-blue-tint p-3">
                <p className="text-sm font-medium text-brand-navy">
                  Invitation link created — copy it now. It won&apos;t be shown again.
                </p>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    readOnly
                    value={inviteLink}
                    aria-label="Invitation link"
                    className="bg-surface-default"
                  />
                  <Button type="button" variant="outline" onClick={() => void copyInviteLink()}>
                    <Copy className="size-4" aria-hidden="true" />
                    {copied ? 'Copied' : 'Copy link'}
                  </Button>
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {team && team.invitations.length > 0 ? (
        <Card>
          <CardHeader>
            <CardTitle className="text-base text-brand-navy">Pending invitations</CardTitle>
          </CardHeader>
          <CardContent className="px-0">
            <ul className="divide-y divide-border">
              {team.invitations.map((invitation) => (
                <li
                  key={invitation.id}
                  className="flex flex-col gap-2 px-6 py-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-text-primary">
                      {invitation.invitedEmail}
                    </p>
                    <p className="text-xs text-text-muted">
                      {roleLabel(invitation.role)} · Expires {formatDate(invitation.expiresAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge label="Pending" tone="info" />
                    {canInvite ? (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => void handleRevoke(invitation)}
                        disabled={busy === `revoke:${invitation.id}`}
                      >
                        {busy === `revoke:${invitation.id}` ? 'Revoking…' : 'Revoke'}
                      </Button>
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg text-brand-navy">
            <Users className="size-5 text-brand-blue" aria-hidden="true" />
            Firm members
          </CardTitle>
          <CardDescription>
            {activeRole === 'owner' || activeRole === 'admin'
              ? 'Roles and access changes are applied immediately and recorded in the audit trail.'
              : 'Your role can view the team directory. Only owners and admins can manage members.'}
          </CardDescription>
        </CardHeader>
        <CardContent className="px-0">
          {team && team.members.length === 0 ? (
            <div className="px-6">
              <EmptyState icon={Users} title="No members yet" />
            </div>
          ) : null}
          {team && team.members.length > 0 ? (
            <ul className="divide-y divide-border">
              {team.members.map((member) => {
                const badge = statusBadge(member.status)
                const manageable = canManageTarget(activeRole, member.role)
                const roleOptions: AssignableFirmRole[] =
                  activeRole === 'owner'
                    ? ['admin', 'manager', 'staff']
                    : activeRole === 'admin'
                      ? ['manager', 'staff']
                      : []
                const memberBusy =
                  busy === `status:${member.uid}` ||
                  busy === `role:${member.uid}` ||
                  busy === `transfer:${member.uid}`
                return (
                  <li
                    key={member.uid}
                    className="flex flex-col gap-3 px-6 py-4 lg:flex-row lg:items-start lg:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-brand-navy">
                          {member.displayName || member.email}
                          {member.uid === user?.uid ? ' (you)' : ''}
                        </p>
                        <StatusBadge label={badge.label} tone={badge.tone} />
                      </div>
                      <p className="truncate text-sm text-text-secondary">{member.email}</p>
                      <p className="text-xs text-text-muted">
                        {roleLabel(member.role)} · Joined{' '}
                        {formatDate(member.joinedAt ?? member.createdAt)}
                      </p>
                    </div>

                    {manageable && roleOptions.length > 0 ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <label className="sr-only" htmlFor={`role-${member.uid}`}>
                          Role for {member.email}
                        </label>
                        <select
                          id={`role-${member.uid}`}
                          value={member.role}
                          onChange={(event) =>
                            void handleRoleChange(member, event.target.value as AssignableFirmRole)
                          }
                          disabled={memberBusy}
                          className="h-8 rounded-md border border-input bg-transparent px-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                        >
                          {roleOptions.map((role) => (
                            <option key={role} value={role}>
                              {roleLabel(role)}
                            </option>
                          ))}
                        </select>
                        {member.status === 'active' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirm({ action: 'suspend', member })}
                            disabled={memberBusy}
                          >
                            Suspend
                          </Button>
                        ) : null}
                        {member.status === 'suspended' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => void handleStatus(member, 'reactivate')}
                            disabled={memberBusy}
                          >
                            Reactivate
                          </Button>
                        ) : null}
                        {member.status !== 'removed' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            className="text-state-danger"
                            onClick={() => setConfirm({ action: 'remove', member })}
                            disabled={memberBusy}
                          >
                            Remove
                          </Button>
                        ) : null}
                        {activeRole === 'owner' && member.status === 'active' ? (
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setConfirm({ action: 'transfer', member })}
                            disabled={memberBusy}
                          >
                            Make owner
                          </Button>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                )
              })}
            </ul>
          ) : null}
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        title={
          confirm?.action === 'suspend'
            ? 'Suspend this member?'
            : confirm?.action === 'remove'
              ? 'Remove this member?'
              : 'Transfer firm ownership?'
        }
        description={
          confirm?.action === 'suspend'
            ? `${confirm.member.email} will immediately lose access to this firm until reactivated.`
            : confirm?.action === 'remove'
              ? `${confirm?.member.email ?? 'This member'} will immediately lose access to this firm.`
              : confirm
                ? `${confirm.member.email} will become the owner; you will become an admin.`
                : undefined
        }
        confirmLabel={
          confirm?.action === 'suspend'
            ? 'Suspend member'
            : confirm?.action === 'remove'
              ? 'Remove member'
              : 'Transfer ownership'
        }
        destructive={confirm?.action !== 'transfer'}
        onConfirm={() => {
          if (!confirm) return
          if (confirm.action === 'transfer') void handleTransfer(confirm.member)
          else void handleStatus(confirm.member, confirm.action)
        }}
      />
    </div>
  )
}
