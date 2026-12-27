import { Copy, Download, FileUp, Globe } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'
import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { RefreshErrorNotice } from '@/components/feedback/RefreshErrorNotice'
import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { queryKeys } from '@/lib/data/queryKeys'
import { useCachedQuery } from '@/lib/data/useCachedQuery'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { workspaceErrorMessage } from '@/lib/workspace/workspaceService'

import {
  formatDateInZone,
  formatDateTimeInZone,
  fromDateTimeLocalValue,
} from '@/features/leads/leadFormat'

import {
  cancelClientDocumentRequest,
  createClientDocumentRequest,
  createClientPortalInvitation,
  downloadPortalFile,
  getClientPortalAdminState,
  reviewClientPortalDocument,
  revokeClientPortalGrant,
  revokeClientPortalInvitation,
  triggerBlobDownload,
  type ClientPortalAdminState,
  type PortalDocumentRequest,
  type PortalSubmission,
} from '@/features/client-portal/portalService'

const REQUEST_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  requested: { label: 'Requested', tone: 'info' },
  submitted: { label: 'Submitted', tone: 'warning' },
  needs_attention: { label: 'Needs attention', tone: 'danger' },
  accepted: { label: 'Accepted', tone: 'success' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
}
const SUBMISSION_STATUS: Record<string, { label: string; tone: StatusTone }> = {
  submitted: { label: 'Submitted', tone: 'info' },
  accepted: { label: 'Accepted', tone: 'success' },
  needs_attention: { label: 'Needs attention', tone: 'danger' },
}

function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

type ConfirmTarget =
  | { kind: 'revokeGrant'; uid: string; email: string }
  | { kind: 'revokeInvite'; invitationId: string; email: string }
  | { kind: 'cancelRequest'; requestId: string; title: string }

export function ClientPortalAdminCard({
  firmId,
  clientId,
  canManage,
}: {
  firmId: string
  clientId: string
  canManage: boolean
}) {
  const { activeFirm } = useWorkspace()
  const timeZone = activeFirm?.timezone ?? 'UTC'
  const adminKey = queryKeys.portalAdmin(firmId, clientId)
  const query = useCachedQuery<ClientPortalAdminState>(
    adminKey,
    () => getClientPortalAdminState({ firmId, clientId }),
    { enabled: Boolean(firmId && clientId) },
  )
  const [busy, setBusy] = useState<string | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [inviteLink, setInviteLink] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)
  const [confirm, setConfirm] = useState<ConfirmTarget | null>(null)
  const [requestOpen, setRequestOpen] = useState(false)
  const [requestTitle, setRequestTitle] = useState('')
  const [requestInstructions, setRequestInstructions] = useState('')
  const [requestDueLocal, setRequestDueLocal] = useState('')
  const [requestError, setRequestError] = useState<string | null>(null)
  const [reviewTarget, setReviewTarget] = useState<{
    request: PortalDocumentRequest
    submission: PortalSubmission
    decision: 'accepted' | 'needs_attention'
  } | null>(null)
  const [reviewNote, setReviewNote] = useState('')
  const [reviewError, setReviewError] = useState<string | null>(null)

  const state = query.data ?? null
  const failed = Boolean(query.error) && !state
  const activeGrants = state?.grants.filter((grant) => grant.status === 'active') ?? []
  const pendingInvites = state?.invitations.filter((invite) => invite.status === 'pending') ?? []
  const portalActive = activeGrants.length > 0
  const portalStatus: { label: string; tone: StatusTone } = portalActive
    ? { label: 'Portal active', tone: 'success' }
    : pendingInvites.length > 0
      ? { label: 'Invitation pending', tone: 'info' }
      : { label: 'Not invited', tone: 'neutral' }

  function refresh() {
    void query.refetch({ force: true })
  }

  async function handleInvite() {
    if (busy) return
    setBusy('invite')
    setActionError(null)
    setCopied(false)
    try {
      const result = await createClientPortalInvitation({ firmId, clientId })
      setInviteLink(`${window.location.origin}/client/accept-invite?token=${result.token}`)
      refresh()
    } catch (caught) {
      setActionError(
        workspaceErrorMessage(
          caught,
          'Could not create a Client Portal invitation. Please try again.',
        ),
      )
    } finally {
      setBusy(null)
    }
  }

  async function runConfirmed(target: ConfirmTarget) {
    if (busy) return
    setBusy(target.kind)
    setActionError(null)
    try {
      if (target.kind === 'revokeGrant') {
        await revokeClientPortalGrant({ firmId, uid: target.uid })
      } else if (target.kind === 'revokeInvite') {
        await revokeClientPortalInvitation({ firmId, invitationId: target.invitationId })
      } else {
        await cancelClientDocumentRequest({ firmId, clientId, requestId: target.requestId })
      }
      refresh()
    } catch (caught) {
      setActionError(
        workspaceErrorMessage(caught, 'Could not complete that action. Please try again.'),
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

  async function handleCreateRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy) return
    setBusy('create-request')
    setRequestError(null)
    try {
      await createClientDocumentRequest({
        firmId,
        clientId,
        title: requestTitle.trim(),
        instructions: requestInstructions.trim(),
        dueAt: requestDueLocal ? fromDateTimeLocalValue(requestDueLocal, timeZone) : null,
      })
      setRequestOpen(false)
      setRequestTitle('')
      setRequestInstructions('')
      setRequestDueLocal('')
      refresh()
    } catch (caught) {
      setRequestError(
        workspaceErrorMessage(caught, 'Could not create this document request. Please try again.'),
      )
    } finally {
      setBusy(null)
    }
  }

  async function handleReview(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reviewTarget || busy) return
    setBusy('review')
    setReviewError(null)
    try {
      await reviewClientPortalDocument({
        firmId,
        clientId,
        requestId: reviewTarget.request.id,
        submissionId: reviewTarget.submission.id,
        decision: reviewTarget.decision,
        note: reviewNote.trim(),
      })
      setReviewTarget(null)
      setReviewNote('')
      refresh()
    } catch (caught) {
      setReviewError(workspaceErrorMessage(caught, 'Could not save this review. Please try again.'))
    } finally {
      setBusy(null)
    }
  }

  async function handleDownload(submission: PortalSubmission) {
    setActionError(null)
    try {
      const blob = await downloadPortalFile(submission.storagePath)
      triggerBlobDownload(blob, submission.fileName)
    } catch {
      setActionError('Could not download that file. Please try again.')
    }
  }

  return (
    <Card id="client-portal">
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
              <Globe className="size-5 text-brand-blue" aria-hidden="true" />
              Client Portal
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              Invite this client to a separate portal where they only see shared onboarding steps,
              document requests, and files.
            </p>
          </div>
          <StatusBadge label={portalStatus.label} tone={portalStatus.tone} />
        </div>
      </CardHeader>
      <CardContent className="space-y-5">
        {actionError ? (
          <p
            role="alert"
            className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
          >
            {actionError}
          </p>
        ) : null}
        {state && query.error ? <RefreshErrorNotice onRetry={refresh} /> : null}

        {failed ? (
          <ErrorState
            description="Could not load Client Portal access details."
            action={
              <Button variant="outline" size="sm" onClick={refresh}>
                Try again
              </Button>
            }
          />
        ) : !state ? (
          <LoadingState label="Loading Client Portal details…" className="py-4" />
        ) : (
          <>
            <section aria-label="Client Portal access" className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-brand-navy">Portal access</h3>
                {canManage && !portalActive ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    disabled={busy !== null || !state.clientEmail}
                    onClick={() => void handleInvite()}
                  >
                    {busy === 'invite' ? 'Creating link…' : 'Invite to Client Portal'}
                  </Button>
                ) : null}
              </div>
              {!state.clientEmail ? (
                <p className="rounded-lg border border-border bg-surface-canvas px-3 py-2 text-xs text-text-muted">
                  Add a valid email address to this client record before inviting them to the Client
                  Portal.
                </p>
              ) : null}
              {!canManage ? (
                <p className="text-xs text-text-muted">
                  Only owners, admins, and managers can invite or revoke Client Portal access and
                  manage document requests.
                </p>
              ) : null}

              {inviteLink ? (
                <div className="space-y-2 rounded-xl border border-brand-blue-border bg-brand-blue-tint p-3">
                  <p className="text-sm font-medium text-brand-navy">
                    Client Portal invitation link created — copy it now. It won&apos;t be shown
                    again.
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Input
                      readOnly
                      value={inviteLink}
                      aria-label="Client portal invitation link"
                      className="bg-surface-default"
                    />
                    <Button type="button" variant="outline" onClick={() => void copyInviteLink()}>
                      <Copy className="size-4" aria-hidden="true" />
                      {copied ? 'Copied' : 'Copy link'}
                    </Button>
                  </div>
                </div>
              ) : null}

              {activeGrants.length > 0 ? (
                <ul className="space-y-2">
                  {activeGrants.map((grant) => (
                    <li
                      key={grant.uid}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-canvas p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {grant.email}
                        </p>
                        <p className="text-xs text-text-muted">
                          Active since {formatDateInZone(grant.acceptedAt, timeZone)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge label="Active" tone="success" />
                        {canManage ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setConfirm({
                                kind: 'revokeGrant',
                                uid: grant.uid,
                                email: grant.email,
                              })
                            }
                            disabled={busy !== null}
                            className="text-state-danger"
                          >
                            Revoke access
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}

              {pendingInvites.length > 0 ? (
                <ul className="space-y-2">
                  {pendingInvites.map((invite) => (
                    <li
                      key={invite.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-canvas p-3"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-text-primary">
                          {invite.invitedEmail}
                        </p>
                        <p className="text-xs text-text-muted">
                          Pending · expires {formatDateTimeInZone(invite.expiresAt, timeZone)}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <StatusBadge label="Pending" tone="info" />
                        {canManage ? (
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={() =>
                              setConfirm({
                                kind: 'revokeInvite',
                                invitationId: invite.id,
                                email: invite.invitedEmail,
                              })
                            }
                            disabled={busy !== null}
                          >
                            Revoke
                          </Button>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section
              aria-label="Document requests"
              className="space-y-3 border-t border-border pt-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-brand-navy">Document requests</h3>
                {canManage ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setRequestError(null)
                      setRequestOpen(true)
                    }}
                  >
                    <FileUp className="size-3.5" aria-hidden="true" />
                    New request
                  </Button>
                ) : null}
              </div>

              {state.documentRequests.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border bg-surface-canvas p-3 text-xs text-text-muted">
                  No document requests yet. Create a request so the client sees an outstanding item
                  in their Client Portal.
                </p>
              ) : (
                <ul className="space-y-3">
                  {state.documentRequests.map((request) => {
                    const status = REQUEST_STATUS[request.status] ?? {
                      label: request.status,
                      tone: 'neutral' as StatusTone,
                    }
                    return (
                      <li
                        key={request.id}
                        className="space-y-3 rounded-xl border border-border bg-surface-canvas p-3.5"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <p className="font-medium text-brand-navy">{request.title}</p>
                              <StatusBadge label={status.label} tone={status.tone} />
                            </div>
                            {request.instructions ? (
                              <p className="mt-1 text-sm text-text-secondary">
                                {request.instructions}
                              </p>
                            ) : null}
                            <p className="mt-1 text-xs text-text-muted">
                              Due {formatDateTimeInZone(request.dueAt, timeZone)} · Requested{' '}
                              {formatDateInZone(request.createdAt, timeZone)}
                            </p>
                          </div>
                          {canManage && !['accepted', 'cancelled'].includes(request.status) ? (
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              disabled={busy !== null}
                              onClick={() =>
                                setConfirm({
                                  kind: 'cancelRequest',
                                  requestId: request.id,
                                  title: request.title,
                                })
                              }
                            >
                              Cancel request
                            </Button>
                          ) : null}
                        </div>

                        {request.submissions.length === 0 ? (
                          <p className="text-xs text-text-muted">No files submitted yet.</p>
                        ) : (
                          <ul className="space-y-2">
                            {request.submissions.map((submission) => {
                              const subStatus = SUBMISSION_STATUS[submission.status] ?? {
                                label: submission.status,
                                tone: 'neutral' as StatusTone,
                              }
                              return (
                                <li
                                  key={submission.id}
                                  className="rounded-lg border border-border bg-surface-default p-3"
                                >
                                  <div className="flex flex-wrap items-start justify-between gap-2">
                                    <div className="min-w-0">
                                      <p className="truncate text-sm font-medium text-text-primary">
                                        {submission.fileName}
                                      </p>
                                      <p className="text-xs text-text-muted">
                                        {formatBytes(submission.size)} ·{' '}
                                        {formatDateTimeInZone(submission.createdAt, timeZone)}
                                      </p>
                                      {submission.reviewNote ? (
                                        <p className="mt-1 text-xs text-text-secondary">
                                          Review note: {submission.reviewNote}
                                        </p>
                                      ) : null}
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <StatusBadge label={subStatus.label} tone={subStatus.tone} />
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => void handleDownload(submission)}
                                      >
                                        <Download className="size-3.5" aria-hidden="true" />
                                        Download
                                      </Button>
                                    </div>
                                  </div>
                                  {canManage && submission.status === 'submitted' ? (
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() => {
                                          setReviewError(null)
                                          setReviewNote('')
                                          setReviewTarget({
                                            request,
                                            submission,
                                            decision: 'accepted',
                                          })
                                        }}
                                      >
                                        Accept document
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="text-state-danger"
                                        onClick={() => {
                                          setReviewError(null)
                                          setReviewNote('')
                                          setReviewTarget({
                                            request,
                                            submission,
                                            decision: 'needs_attention',
                                          })
                                        }}
                                      >
                                        Needs attention
                                      </Button>
                                    </div>
                                  ) : null}
                                </li>
                              )
                            })}
                          </ul>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </CardContent>

      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New document request</DialogTitle>
            <DialogDescription>
              The client will see this request in their Client Portal and can upload a file.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleCreateRequest} className="space-y-4">
            {requestError ? (
              <p
                role="alert"
                className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
              >
                {requestError}
              </p>
            ) : null}
            <FormField id="portal-request-title" label="Document title" required>
              <Input
                id="portal-request-title"
                value={requestTitle}
                onChange={(event) => setRequestTitle(event.target.value)}
                placeholder="e.g. Proof of business address"
                maxLength={120}
              />
            </FormField>
            <FormField id="portal-request-instructions" label="Instructions">
              <Textarea
                id="portal-request-instructions"
                rows={3}
                value={requestInstructions}
                onChange={(event) => setRequestInstructions(event.target.value)}
                placeholder="Tell the client what to provide and any helpful details."
                maxLength={1000}
              />
            </FormField>
            <FormField id="portal-request-due" label={`Due date (${timeZone})`}>
              <Input
                id="portal-request-due"
                type="datetime-local"
                value={requestDueLocal}
                onChange={(event) => setRequestDueLocal(event.target.value)}
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setRequestOpen(false)}
                disabled={busy !== null}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busy !== null || requestTitle.trim().length < 2}>
                {busy === 'create-request' ? 'Creating…' : 'Create request'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog
        open={reviewTarget !== null}
        onOpenChange={(open) => {
          if (!open) setReviewTarget(null)
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reviewTarget?.decision === 'accepted' ? 'Accept document' : 'Needs attention'}
            </DialogTitle>
            <DialogDescription>
              {reviewTarget
                ? `${reviewTarget.submission.fileName} for ${reviewTarget.request.title}`
                : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReview} className="space-y-4">
            {reviewError ? (
              <p
                role="alert"
                className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
              >
                {reviewError}
              </p>
            ) : null}
            <FormField
              id="portal-review-note"
              label={
                reviewTarget?.decision === 'accepted'
                  ? 'Review note (optional)'
                  : 'What needs to change?'
              }
              required={reviewTarget?.decision === 'needs_attention'}
            >
              <Textarea
                id="portal-review-note"
                rows={3}
                value={reviewNote}
                onChange={(event) => setReviewNote(event.target.value)}
                placeholder={
                  reviewTarget?.decision === 'accepted'
                    ? 'Optional note for the client'
                    : 'Explain what the client needs to fix or upload again'
                }
                maxLength={500}
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReviewTarget(null)}
                disabled={busy !== null}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={
                  busy !== null ||
                  (reviewTarget?.decision === 'needs_attention' && reviewNote.trim().length < 3)
                }
              >
                {busy === 'review'
                  ? 'Saving…'
                  : reviewTarget?.decision === 'accepted'
                    ? 'Accept document'
                    : 'Send back to client'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null)
        }}
        title={
          confirm?.kind === 'revokeGrant'
            ? 'Revoke Client Portal access?'
            : confirm?.kind === 'revokeInvite'
              ? 'Revoke invitation?'
              : 'Cancel document request?'
        }
        description={
          confirm?.kind === 'revokeGrant'
            ? `${confirm.email} will immediately lose access to the Client Portal.`
            : confirm?.kind === 'revokeInvite'
              ? `The pending invitation for ${confirm.email} will stop working.`
              : confirm
                ? `The client will no longer see "${confirm.title}" in their portal.`
                : undefined
        }
        confirmLabel={
          confirm?.kind === 'revokeGrant'
            ? 'Revoke access'
            : confirm?.kind === 'revokeInvite'
              ? 'Revoke invitation'
              : 'Cancel request'
        }
        destructive
        onConfirm={() => {
          if (confirm) void runConfirmed(confirm)
        }}
      />
    </Card>
  )
}
