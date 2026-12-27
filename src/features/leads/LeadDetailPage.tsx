import {
  FIRM_ROLE_LABELS,
  LEAD_SOURCE_LABELS,
  LEAD_STATUS_LABELS,
  LEAD_STATUS_TRANSITIONS,
  type FirmRole,
  type LeadSource,
  type LeadStatus,
} from '@firmflow/shared'
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  History,
  Mail,
  MessageSquare,
  Phone,
  UserRound,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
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
import { useAuth } from '@/lib/auth/authContext'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import {
  fetchFirmTeam,
  workspaceErrorMessage,
  type TeamMember,
} from '@/lib/workspace/workspaceService'

import {
  followUpIndicator,
  formatDateInZone,
  formatDateTimeInZone,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from './leadFormat'
import { ConvertLeadDialog } from './ConvertLeadDialog'
import { LeadFormDialog } from './LeadFormDialog'
import {
  addLeadActivity,
  assignLead,
  changeLeadStatus,
  getLead,
  listLeadActivity,
  updateLead,
  type LeadActivityItem,
  type LeadItem,
} from './leadService'

const STATUS_TONES: Record<LeadStatus, StatusTone> = {
  new: 'neutral',
  contacted: 'info',
  qualified: 'info',
  proposal: 'warning',
  won: 'success',
  lost: 'neutral',
  disqualified: 'danger',
}

function statusLabel(status: LeadStatus): string {
  return LEAD_STATUS_LABELS[status] ?? status
}

function sourceLabel(lead: LeadItem): string {
  const base = LEAD_SOURCE_LABELS[lead.source as LeadSource] ?? lead.source
  return lead.source === 'other' && lead.sourceDetail ? `${base} — ${lead.sourceDetail}` : base
}

interface LoadedDetail {
  key: string
  lead: LeadItem
  activities: LeadActivityItem[]
  nextCursor: string | null
}

function NextActionEditor({
  lead,
  canEdit,
  timeZone,
  firmId,
  onSaved,
  onError,
}: {
  lead: LeadItem
  canEdit: boolean
  timeZone: string
  firmId: string
  onSaved: () => Promise<void>
  onError: (message: string) => void
}) {
  const [localValue, setLocalValue] = useState(() =>
    toDateTimeLocalValue(lead.nextFollowUpAt, timeZone),
  )
  const [saving, setSaving] = useState(false)

  async function save(nextValue: string | null) {
    if (saving) return
    setSaving(true)
    try {
      await updateLead({
        firmId,
        leadId: lead.id,
        values: { nextFollowUpAt: nextValue },
      })
      await onSaved()
    } catch (error) {
      onError(workspaceErrorMessage(error, 'Could not update the next action. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const iso = localValue ? fromDateTimeLocalValue(localValue, timeZone) : null
    void save(iso)
  }

  const indicator = followUpIndicator(lead.nextActionState)

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge label={indicator.label} tone={indicator.tone} />
        {lead.nextFollowUpAt ? (
          <span className="text-sm text-text-secondary tabular-nums">
            {formatDateTimeInZone(lead.nextFollowUpAt, timeZone)}
          </span>
        ) : null}
      </div>
      {canEdit && lead.isOpen ? (
        <form onSubmit={handleSubmit} className="space-y-2">
          <label
            htmlFor="lead-detail-next-action"
            className="text-xs font-medium text-text-secondary"
          >
            Next action date &amp; time ({timeZone})
          </label>
          <div className="flex flex-wrap gap-2">
            <Input
              id="lead-detail-next-action"
              type="datetime-local"
              value={localValue}
              onChange={(event) => setLocalValue(event.target.value)}
              className="max-w-[15rem]"
            />
            <Button type="submit" variant="outline" size="sm" disabled={saving}>
              {saving ? 'Saving…' : 'Save next action'}
            </Button>
            {lead.nextFollowUpAt ? (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={saving}
                onClick={() => {
                  setLocalValue('')
                  void save(null)
                }}
              >
                Clear
              </Button>
            ) : null}
          </div>
        </form>
      ) : !canEdit ? (
        <p className="text-xs text-text-muted">
          Only managers, admins, owners, or the assigned staff member can change the next action.
        </p>
      ) : null}
    </div>
  )
}

function AssigneeEditor({
  lead,
  canAssign,
  members,
  firmId,
  onSaved,
  onError,
}: {
  lead: LeadItem
  canAssign: boolean
  members: TeamMember[]
  firmId: string
  onSaved: () => Promise<void>
  onError: (message: string) => void
}) {
  const [assignedTo, setAssignedTo] = useState(lead.assignedTo ?? '')
  const [saving, setSaving] = useState(false)

  async function handleSave() {
    if (saving) return
    setSaving(true)
    try {
      await assignLead({
        firmId,
        leadId: lead.id,
        assignedTo: assignedTo || null,
      })
      await onSaved()
    } catch (error) {
      onError(workspaceErrorMessage(error, 'Could not update the lead owner. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  if (!canAssign) {
    return (
      <p className="text-sm font-medium text-brand-navy">{lead.assignedToLabel || 'Unassigned'}</p>
    )
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <label htmlFor="lead-detail-assignee" className="sr-only">
        Assigned owner
      </label>
      <select
        id="lead-detail-assignee"
        value={assignedTo}
        onChange={(event) => setAssignedTo(event.target.value)}
        className="h-9 min-w-[13rem] rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <option value="">Unassigned</option>
        {members
          .filter((member) => member.status === 'active')
          .map((member) => (
            <option key={member.uid} value={member.uid}>
              {member.displayName || member.email} ({FIRM_ROLE_LABELS[member.role] ?? member.role})
            </option>
          ))}
      </select>
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => void handleSave()}
        disabled={saving || assignedTo === (lead.assignedTo ?? '')}
      >
        {saving ? 'Saving…' : 'Save owner'}
      </Button>
    </div>
  )
}

export function LeadDetailPage() {
  const { leadId = '' } = useParams()
  const { activeFirm, activeRole } = useWorkspace()
  const { user } = useAuth()
  const navigate = useNavigate()
  const firmId = activeFirm?.id ?? ''
  const timeZone = activeFirm?.timezone ?? 'UTC'
  const key = `${firmId}|${leadId}`

  const [loaded, setLoaded] = useState<LoadedDetail | null>(null)
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null)
  const [loadingMoreActivity, setLoadingMoreActivity] = useState(false)
  const [activityError, setActivityError] = useState<string | null>(null)
  const [members, setMembers] = useState<TeamMember[]>([])
  const [editOpen, setEditOpen] = useState(false)
  const [convertOpen, setConvertOpen] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [statusBusy, setStatusBusy] = useState<LeadStatus | null>(null)
  const [closingStatus, setClosingStatus] = useState<LeadStatus | null>(null)
  const [closedReason, setClosedReason] = useState('')
  const [closeError, setCloseError] = useState<string | null>(null)
  const [note, setNote] = useState('')
  const [noteSaving, setNoteSaving] = useState(false)

  const canAssign = activeRole === 'owner' || activeRole === 'admin' || activeRole === 'manager'

  useEffect(() => {
    if (!firmId || !leadId) return
    let cancelled = false
    getLead({ firmId, leadId })
      .then((result) => {
        if (cancelled) return
        setLoaded({
          key,
          lead: result.lead,
          activities: result.activity.items,
          nextCursor: result.activity.nextCursor,
        })
        setFailed(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setFailed({
          key,
          message: workspaceErrorMessage(error, 'Could not load this lead. Please try again.'),
        })
      })
    return () => {
      cancelled = true
    }
  }, [firmId, leadId, key])

  useEffect(() => {
    if (!firmId || !canAssign) return
    let cancelled = false
    fetchFirmTeam(firmId)
      .then((team) => {
        if (!cancelled) setMembers(team.members)
      })
      .catch(() => {
        if (!cancelled) setMembers([])
      })
    return () => {
      cancelled = true
    }
  }, [firmId, canAssign])

  if (!activeFirm) return null

  const current = loaded?.key === key ? loaded : null
  const error = failed?.key === key ? failed.message : null
  const lead = current?.lead ?? null

  async function refreshDetail() {
    if (!firmId || !leadId) return
    try {
      const result = await getLead({ firmId, leadId })
      setLoaded({
        key,
        lead: result.lead,
        activities: result.activity.items,
        nextCursor: result.activity.nextCursor,
      })
      setFailed(null)
    } catch (caught) {
      setActionError(
        workspaceErrorMessage(caught, 'Could not refresh this lead. Please try again.'),
      )
    }
  }

  if (!lead) {
    return (
      <div className="space-y-6">
        <Link
          to="/app/leads"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to leads
        </Link>
        {error ? (
          <ErrorState
            description={error}
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/app/leads">Back to leads</Link>
              </Button>
            }
          />
        ) : (
          <LoadingState label="Loading lead…" />
        )}
      </div>
    )
  }

  const canEditLead = canAssign || (activeRole === 'staff' && lead.assignedTo === user?.uid)
  const allowedTransitions = LEAD_STATUS_TRANSITIONS[lead.status]
  const canConvert =
    canAssign && !lead.convertedClientId && ['qualified', 'proposal', 'won'].includes(lead.status)

  async function performStatusChange(status: LeadStatus, reason: string) {
    if (!lead || statusBusy) return
    setStatusBusy(status)
    setActionError(null)
    try {
      await changeLeadStatus({
        firmId,
        leadId: lead.id,
        status,
        closedReason: reason,
      })
      setClosingStatus(null)
      setClosedReason('')
      setCloseError(null)
      await refreshDetail()
    } catch (caught) {
      const message = workspaceErrorMessage(
        caught,
        'Could not change this lead status. Please try again.',
      )
      if (closingStatus) setCloseError(message)
      else setActionError(message)
    } finally {
      setStatusBusy(null)
    }
  }

  function handleTransitionClick(status: LeadStatus) {
    if (status === 'lost' || status === 'disqualified') {
      setClosingStatus(status)
      setClosedReason('')
      setCloseError(null)
      return
    }
    void performStatusChange(status, '')
  }

  async function handleAddNote(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!lead || noteSaving) return
    const trimmed = note.trim()
    if (!trimmed) return
    setNoteSaving(true)
    setActionError(null)
    try {
      await addLeadActivity({ firmId, leadId: lead.id, note: trimmed })
      setNote('')
      await refreshDetail()
    } catch (caught) {
      setActionError(workspaceErrorMessage(caught, 'Could not add this note. Please try again.'))
    } finally {
      setNoteSaving(false)
    }
  }

  async function loadMoreActivity() {
    if (!lead || !current?.nextCursor || loadingMoreActivity) return
    setLoadingMoreActivity(true)
    setActivityError(null)
    try {
      const page = await listLeadActivity({
        firmId,
        leadId: lead.id,
        cursor: current.nextCursor,
      })
      setLoaded((previous) => {
        if (!previous || previous.key !== key) return previous
        return {
          key,
          lead: previous.lead,
          activities: [...previous.activities, ...page.items],
          nextCursor: page.nextCursor,
        }
      })
    } catch {
      setActivityError('Could not load more activity. Please try again.')
    } finally {
      setLoadingMoreActivity(false)
    }
  }

  return (
    <div className="space-y-6">
      <Link
        to="/app/leads"
        className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to leads
      </Link>

      <PageHeader
        title={lead.displayName}
        description={
          lead.companyName
            ? `${lead.companyName} · ${sourceLabel(lead)}`
            : `Lead · ${sourceLabel(lead)}`
        }
        actions={
          canEditLead || canConvert ? (
            <>
              {canConvert ? (
                <Button size="sm" onClick={() => setConvertOpen(true)}>
                  Convert to client
                </Button>
              ) : null}
              {canEditLead ? (
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  Edit lead
                </Button>
              ) : null}
            </>
          ) : undefined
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

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,0.9fr)]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
                <UserRound className="size-5 text-brand-blue" aria-hidden="true" />
                Contact &amp; details
              </h2>
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-text-muted">Email</dt>
                  <dd className="mt-1">
                    {lead.email ? (
                      <a
                        href={`mailto:${lead.email}`}
                        className="inline-flex items-center gap-1.5 font-medium text-brand-blue underline underline-offset-4 hover:no-underline"
                      >
                        <Mail className="size-3.5" aria-hidden="true" />
                        {lead.email}
                      </a>
                    ) : (
                      <span className="text-text-muted">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Phone</dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-medium text-text-primary">
                    {lead.phone ? (
                      <>
                        <Phone className="size-3.5 text-text-muted" aria-hidden="true" />
                        {lead.phone}
                      </>
                    ) : (
                      <span className="text-text-muted">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Company</dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-medium text-text-primary">
                    <Building2 className="size-3.5 text-text-muted" aria-hidden="true" />
                    {lead.companyName || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Source</dt>
                  <dd className="mt-1 font-medium text-text-primary">{sourceLabel(lead)}</dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Service interest</dt>
                  <dd className="mt-1 font-medium text-text-primary">
                    {lead.serviceInterest || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Last contacted</dt>
                  <dd className="mt-1 text-text-secondary">
                    {formatDateTimeInZone(lead.lastContactedAt, timeZone)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Created</dt>
                  <dd className="mt-1 text-text-secondary">
                    {formatDateInZone(lead.createdAt, timeZone)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Lead reference</dt>
                  <dd className="mt-1 font-mono text-xs text-text-muted">{lead.id}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
                <MessageSquare className="size-5 text-brand-blue" aria-hidden="true" />
                Notes
              </h2>
            </CardHeader>
            <CardContent>
              {lead.notes ? (
                <p className="rounded-lg border border-border bg-surface-canvas p-3.5 text-sm leading-relaxed whitespace-pre-line text-text-primary">
                  {lead.notes}
                </p>
              ) : (
                <p className="text-sm text-text-muted">
                  No notes yet. Use Edit lead to add context or requirements.
                </p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
                <History className="size-5 text-brand-blue" aria-hidden="true" />
                Activity
              </h2>
            </CardHeader>
            <CardContent className="space-y-5">
              {canEditLead ? (
                <form onSubmit={handleAddNote} className="space-y-2">
                  <label htmlFor="lead-note" className="text-xs font-medium text-text-secondary">
                    Add a note
                  </label>
                  <Textarea
                    id="lead-note"
                    rows={3}
                    value={note}
                    onChange={(event) => setNote(event.target.value)}
                    placeholder="Record a call, meeting outcome, or next step…"
                    maxLength={2000}
                  />
                  <div className="flex justify-end">
                    <Button type="submit" size="sm" disabled={noteSaving || !note.trim()}>
                      {noteSaving ? 'Adding…' : 'Add note'}
                    </Button>
                  </div>
                </form>
              ) : (
                <p className="text-xs text-text-muted">
                  Notes can be added by managers, admins, owners, or the assigned staff member.
                </p>
              )}

              {current && current.activities.length === 0 ? (
                <p className="text-sm text-text-muted">No activity recorded yet.</p>
              ) : null}
              <ol className="space-y-4">
                {current?.activities.map((activity) => (
                  <li key={activity.id} className="flex gap-3">
                    <span
                      aria-hidden="true"
                      className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-blue"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-brand-navy">{activity.summary}</p>
                      {activity.note ? (
                        <p className="mt-1 rounded-lg border border-border bg-surface-canvas p-2.5 text-xs leading-relaxed whitespace-pre-line text-text-secondary">
                          {activity.note}
                        </p>
                      ) : null}
                      {typeof activity.metadata.closedReason === 'string' ? (
                        <p className="mt-1 text-xs text-text-secondary">
                          Reason: {activity.metadata.closedReason}
                        </p>
                      ) : null}
                      <p className="mt-0.5 text-xs text-text-muted">
                        {activity.actorLabel} · {formatDateTimeInZone(activity.createdAt, timeZone)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
              {activityError ? (
                <p role="alert" className="text-sm text-state-danger">
                  {activityError}
                </p>
              ) : null}
              {current?.nextCursor ? (
                <div className="flex justify-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => void loadMoreActivity()}
                    disabled={loadingMoreActivity}
                  >
                    {loadingMoreActivity ? 'Loading…' : 'Load more activity'}
                  </Button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <h2 className="text-lg leading-none font-semibold tracking-tight text-brand-navy">
                Pipeline status
              </h2>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge label={statusLabel(lead.status)} tone={STATUS_TONES[lead.status]} />
                {!lead.isOpen ? <StatusBadge label="Closed" tone="neutral" /> : null}
              </div>
              {lead.convertedClientId ? (
                <div className="space-y-2 rounded-lg border border-state-success/25 bg-state-success-tint p-3 text-xs text-state-success">
                  <p className="font-medium">Converted to a client</p>
                  <p>
                    <Link
                      to={`/app/clients/${lead.convertedClientId}`}
                      className="font-medium underline underline-offset-4 hover:no-underline"
                    >
                      Open client record
                    </Link>
                    {lead.onboardingId ? (
                      <>
                        {' · '}
                        <Link
                          to={`/app/clients/${lead.convertedClientId}`}
                          className="font-medium underline underline-offset-4 hover:no-underline"
                        >
                          Open onboarding
                        </Link>
                      </>
                    ) : null}
                  </p>
                </div>
              ) : canConvert ? (
                <div className="space-y-2 rounded-lg border border-border bg-surface-canvas p-3">
                  <p className="text-xs text-text-secondary">
                    This lead is eligible for conversion. Conversion creates one client and
                    snapshots the selected onboarding template.
                  </p>
                  <Button type="button" size="sm" onClick={() => setConvertOpen(true)}>
                    Convert to client
                  </Button>
                </div>
              ) : null}
              {!lead.isOpen ? (
                <div className="space-y-1 text-xs text-text-secondary">
                  {lead.closedReason ? (
                    <p>
                      <span className="text-text-muted">Reason:</span> {lead.closedReason}
                    </p>
                  ) : null}
                  <p>
                    <span className="text-text-muted">Closed:</span>{' '}
                    {formatDateTimeInZone(lead.closedAt, timeZone)}
                  </p>
                  <p className="text-text-muted">
                    Closed leads are terminal in Phase 4 and cannot be reopened.
                  </p>
                </div>
              ) : allowedTransitions.length > 0 ? (
                canEditLead ? (
                  <div className="space-y-2">
                    <p className="text-xs text-text-muted">Move this lead to:</p>
                    <div className="flex flex-wrap gap-2">
                      {allowedTransitions.map((next) => (
                        <Button
                          key={next}
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => handleTransitionClick(next)}
                          disabled={statusBusy !== null}
                          className={
                            next === 'lost' || next === 'disqualified'
                              ? 'text-state-danger'
                              : undefined
                          }
                        >
                          {statusBusy === next ? 'Updating…' : `Move to ${statusLabel(next)}`}
                        </Button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <p className="text-xs text-text-muted">
                    Only managers, admins, owners, or the assigned staff member can change this
                    lead&apos;s status.
                  </p>
                )
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
                <CalendarClock className="size-5 text-brand-blue" aria-hidden="true" />
                Next action
              </h2>
            </CardHeader>
            <CardContent>
              <NextActionEditor
                key={`${lead.id}:${lead.nextFollowUpAt ?? 'none'}`}
                lead={lead}
                canEdit={canEditLead}
                timeZone={timeZone}
                firmId={firmId}
                onSaved={refreshDetail}
                onError={setActionError}
              />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
                <UserRound className="size-5 text-brand-blue" aria-hidden="true" />
                Assigned owner
              </h2>
            </CardHeader>
            <CardContent>
              <AssigneeEditor
                key={`${lead.id}:${lead.assignedTo ?? 'unassigned'}`}
                lead={lead}
                canAssign={canAssign}
                members={members}
                firmId={firmId}
                onSaved={refreshDetail}
                onError={setActionError}
              />
            </CardContent>
          </Card>
        </div>
      </div>

      {convertOpen ? (
        <ConvertLeadDialog
          open={convertOpen}
          lead={lead}
          firmId={firmId}
          timeZone={timeZone}
          members={members}
          onOpenChange={setConvertOpen}
          onConverted={(result) => {
            setConvertOpen(false)
            navigate(`/app/clients/${result.clientId}`)
          }}
        />
      ) : null}

      {editOpen ? (
        <LeadFormDialog
          mode="edit"
          firmId={firmId}
          timeZone={timeZone}
          activeRole={activeRole as FirmRole}
          members={members}
          lead={lead}
          onOpenChange={setEditOpen}
          onSaved={() => {
            setEditOpen(false)
            void refreshDetail()
          }}
          onOpenExisting={(existingId) => {
            setEditOpen(false)
            navigate(`/app/leads/${existingId}`)
          }}
        />
      ) : null}

      <Dialog
        open={closingStatus !== null}
        onOpenChange={(open) => {
          if (!open) {
            setClosingStatus(null)
            setCloseError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Mark lead as {closingStatus ? statusLabel(closingStatus) : ''}
            </DialogTitle>
            <DialogDescription>
              This closes the lead permanently in Phase 4 and clears any next action. A reason is
              required and will be recorded in the activity history.
            </DialogDescription>
          </DialogHeader>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (!closingStatus) return
              const trimmed = closedReason.trim()
              if (trimmed.length < 3) {
                setCloseError('Explain why the lead is closed (at least 3 characters).')
                return
              }
              void performStatusChange(closingStatus, trimmed)
            }}
            className="space-y-4"
          >
            {closeError ? (
              <p
                role="alert"
                className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
              >
                {closeError}
              </p>
            ) : null}
            <FormField id="lead-closed-reason" label="Reason for closing" required>
              <Textarea
                id="lead-closed-reason"
                rows={3}
                value={closedReason}
                onChange={(event) => {
                  setClosedReason(event.target.value)
                  if (closeError) setCloseError(null)
                }}
                placeholder="e.g. Chose another provider"
                maxLength={500}
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setClosingStatus(null)
                  setCloseError(null)
                }}
                disabled={statusBusy !== null}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="destructive"
                disabled={statusBusy !== null || closedReason.trim().length < 3}
              >
                {statusBusy
                  ? 'Closing…'
                  : `Mark ${closingStatus ? statusLabel(closingStatus) : ''}`}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  )
}
