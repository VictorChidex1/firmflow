import {
  CLIENT_TYPES,
  FIRM_ROLE_LABELS,
  type ClientType,
  type FirmRole,
  type OnboardingStepStatus,
} from '@firmflow/shared'
import {
  ArrowLeft,
  Building2,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  History,
  Mail,
  Pencil,
  Phone,
  Play,
  RotateCcw,
  UserRound,
} from 'lucide-react'
import { useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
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
  formatDateInZone,
  formatDateTimeInZone,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from '@/features/leads/leadFormat'

import { ClientPortalAdminCard } from './ClientPortalAdminCard'
import {
  CLIENT_STATUS_LABELS,
  CLIENT_STATUS_TONES,
  CLIENT_TYPE_LABELS,
  ONBOARDING_STATUS_LABELS,
  ONBOARDING_STATUS_TONES,
  STEP_STATUS_LABELS,
  STEP_STATUS_TONES,
  cancelOnboarding,
  getClient,
  pauseOnboarding,
  resumeOnboarding,
  setOnboardingStepStatus,
  updateClient,
  updateOnboardingStep,
  type ClientDetailResult,
  type ClientItem,
  type OnboardingStepItem,
  type OnboardingWithSteps,
} from './clientService'

interface LoadedDetail {
  key: string
  data: ClientDetailResult
}

function EditClientDialog({
  open,
  client,
  members,
  firmId,
  timeZone,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  client: ClientItem
  members: TeamMember[]
  firmId: string
  timeZone: string
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void>
}) {
  const [displayName, setDisplayName] = useState(client.displayName)
  const [clientType, setClientType] = useState<ClientType>(client.clientType)
  const [primaryContactName, setPrimaryContactName] = useState(client.primaryContactName)
  const [email, setEmail] = useState(client.email)
  const [phone, setPhone] = useState(client.phone)
  const [relationshipOwnerUid, setRelationshipOwnerUid] = useState(client.relationshipOwnerUid)
  const [serviceCategories, setServiceCategories] = useState(client.serviceCategories.join(', '))
  const [startDate, setStartDate] = useState(toDateTimeLocalValue(client.startDate, timeZone))
  const [internalNotes, setInternalNotes] = useState(client.internalNotes)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await updateClient({
        firmId,
        clientId: client.id,
        values: {
          displayName: displayName.trim(),
          clientType,
          primaryContactName: primaryContactName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          relationshipOwnerUid,
          serviceCategories: serviceCategories
            .split(',')
            .map((entry) => entry.trim())
            .filter(Boolean),
          startDate: fromDateTimeLocalValue(startDate, timeZone),
          internalNotes: internalNotes.trim(),
        },
      })
      await onSaved()
      onOpenChange(false)
    } catch (caught) {
      setError(workspaceErrorMessage(caught, 'Could not update this client. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  const activeMembers = members.filter((member) => member.status === 'active')

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Edit client</DialogTitle>
          <DialogDescription>
            Update operational client details. Onboarding steps and conversion source remain linked.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
            >
              {error}
            </p>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="client-edit-display-name" label="Client display name" required>
              <Input
                id="client-edit-display-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={160}
              />
            </FormField>
            <FormField id="client-edit-type" label="Client type" required>
              <select
                id="client-edit-type"
                value={clientType}
                onChange={(event) => setClientType(event.target.value as ClientType)}
                className="h-9 w-full rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {CLIENT_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {CLIENT_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="client-edit-contact" label="Main contact name">
              <Input
                id="client-edit-contact"
                value={primaryContactName}
                onChange={(event) => setPrimaryContactName(event.target.value)}
                maxLength={120}
              />
            </FormField>
            <FormField id="client-edit-owner" label="Relationship owner" required>
              <select
                id="client-edit-owner"
                value={relationshipOwnerUid}
                onChange={(event) => setRelationshipOwnerUid(event.target.value)}
                className="h-9 w-full rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {activeMembers.map((member) => (
                  <option key={member.uid} value={member.uid}>
                    {member.displayName || member.email} (
                    {FIRM_ROLE_LABELS[member.role] ?? member.role})
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="client-edit-email" label="Email">
              <Input
                id="client-edit-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
              />
            </FormField>
            <FormField id="client-edit-phone" label="Phone">
              <Input
                id="client-edit-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={40}
              />
            </FormField>
            <FormField id="client-edit-start-date" label={`Start date (${timeZone})`}>
              <Input
                id="client-edit-start-date"
                type="datetime-local"
                value={startDate}
                onChange={(event) => setStartDate(event.target.value)}
              />
            </FormField>
            <FormField
              id="client-edit-services"
              label="Service categories"
              hint="Separate categories with commas."
            >
              <Input
                id="client-edit-services"
                value={serviceCategories}
                onChange={(event) => setServiceCategories(event.target.value)}
                placeholder="Bookkeeping, Tax planning"
              />
            </FormField>
          </div>
          <FormField id="client-edit-notes" label="Internal notes">
            <Textarea
              id="client-edit-notes"
              rows={4}
              value={internalNotes}
              onChange={(event) => setInternalNotes(event.target.value)}
              maxLength={2000}
              placeholder="Operational context for the firm — do not store sensitive identifiers or financial credentials."
            />
          </FormField>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save client'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function StepEditorDialog({
  open,
  step,
  members,
  firmId,
  onboardingId,
  timeZone,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  step: OnboardingStepItem
  members: TeamMember[]
  firmId: string
  onboardingId: string
  timeZone: string
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void>
}) {
  const [assignedTo, setAssignedTo] = useState(step.assignedTo ?? '')
  const [dueAt, setDueAt] = useState(toDateTimeLocalValue(step.dueAt, timeZone))
  const [clientVisible, setClientVisible] = useState(step.clientVisible === true)
  const [clientActionRequired, setClientActionRequired] = useState(
    step.clientVisible === true && step.clientActionRequired === true,
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    setSaving(true)
    setError(null)
    try {
      await updateOnboardingStep({
        firmId,
        onboardingId,
        stepId: step.id,
        assignedTo: assignedTo || null,
        dueAt: fromDateTimeLocalValue(dueAt, timeZone),
        clientVisible,
        clientActionRequired: clientVisible && clientActionRequired,
      })
      await onSaved()
      onOpenChange(false)
    } catch (caught) {
      setError(workspaceErrorMessage(caught, 'Could not update this step. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Assign &amp; schedule step</DialogTitle>
          <DialogDescription>{step.title}</DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error ? (
            <p
              role="alert"
              className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
            >
              {error}
            </p>
          ) : null}
          <FormField id="step-edit-assignee" label="Assigned team member">
            <select
              id="step-edit-assignee"
              value={assignedTo}
              onChange={(event) => setAssignedTo(event.target.value)}
              className="h-9 w-full rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <option value="">Unassigned</option>
              {members
                .filter((member) => member.status === 'active')
                .map((member) => (
                  <option key={member.uid} value={member.uid}>
                    {member.displayName || member.email} (
                    {FIRM_ROLE_LABELS[member.role as FirmRole] ?? member.role})
                  </option>
                ))}
            </select>
          </FormField>
          <FormField id="step-edit-due" label={`Due date & time (${timeZone})`}>
            <Input
              id="step-edit-due"
              type="datetime-local"
              value={dueAt}
              onChange={(event) => setDueAt(event.target.value)}
            />
          </FormField>
          <div className="space-y-2 rounded-xl border border-border bg-surface-canvas p-3">
            <p className="text-xs font-semibold tracking-wide text-text-muted uppercase">
              Client Portal
            </p>
            <label className="flex items-center gap-2 text-sm text-text-secondary">
              <input
                type="checkbox"
                checked={clientVisible}
                onChange={(event) => {
                  setClientVisible(event.target.checked)
                  if (!event.target.checked) setClientActionRequired(false)
                }}
                className="size-4 rounded border-border accent-brand-blue"
              />
              Visible in Client Portal
            </label>
            <label className="flex items-center gap-2 text-sm text-text-secondary">
              <input
                type="checkbox"
                checked={clientActionRequired}
                disabled={!clientVisible}
                onChange={(event) => setClientActionRequired(event.target.checked)}
                className="size-4 rounded border-border accent-brand-blue disabled:opacity-50"
              />
              Client action required
            </label>
          </div>
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={saving}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving}>
              {saving ? 'Saving…' : 'Save step'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function OnboardingCard({
  onboarding,
  firmId,
  timeZone,
  canManage,
  currentUid,
  members,
  onChanged,
  onError,
}: {
  onboarding: OnboardingWithSteps
  firmId: string
  timeZone: string
  canManage: boolean
  currentUid: string
  members: TeamMember[]
  onChanged: () => Promise<void>
  onError: (message: string) => void
}) {
  const [busyKey, setBusyKey] = useState<string | null>(null)
  const [now] = useState(() => Date.now())
  const [editingStep, setEditingStep] = useState<OnboardingStepItem | null>(null)
  const [reasonAction, setReasonAction] = useState<{
    mode: 'block' | 'waive' | 'pause' | 'cancel'
    step?: OnboardingStepItem
  } | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState<string | null>(null)
  const [resumeOpen, setResumeOpen] = useState(false)
  const [resumeNote, setResumeNote] = useState('')

  const editable = !['paused', 'completed', 'cancelled'].includes(onboarding.status)

  async function changeStep(step: OnboardingStepItem, status: OnboardingStepStatus, note = '') {
    const key = `${step.id}:${status}`
    if (busyKey) return
    setBusyKey(key)
    onError('')
    try {
      await setOnboardingStepStatus({
        firmId,
        onboardingId: onboarding.id,
        stepId: step.id,
        status,
        reason: note,
      })
      setReasonAction(null)
      setReason('')
      setReasonError(null)
      await onChanged()
    } catch (caught) {
      const message = workspaceErrorMessage(caught, 'Could not update this step. Please try again.')
      if (reasonAction) setReasonError(message)
      else onError(message)
    } finally {
      setBusyKey(null)
    }
  }

  async function handleReasonSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!reasonAction || busyKey) return
    const trimmed = reason.trim()
    if (trimmed.length < 3) {
      setReasonError('Enter a reason of at least 3 characters.')
      return
    }
    if (reasonAction.mode === 'block' || reasonAction.mode === 'waive') {
      if (reasonAction.step)
        await changeStep(
          reasonAction.step,
          reasonAction.mode === 'block' ? 'blocked' : 'waived',
          trimmed,
        )
      return
    }
    setBusyKey(reasonAction.mode)
    onError('')
    try {
      if (reasonAction.mode === 'pause') {
        await pauseOnboarding({ firmId, onboardingId: onboarding.id, reason: trimmed })
      } else {
        await cancelOnboarding({ firmId, onboardingId: onboarding.id, reason: trimmed })
      }
      setReasonAction(null)
      setReason('')
      setReasonError(null)
      await onChanged()
    } catch (caught) {
      setReasonError(
        workspaceErrorMessage(caught, 'Could not update onboarding. Please try again.'),
      )
    } finally {
      setBusyKey(null)
    }
  }

  async function handleResume(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busyKey) return
    setBusyKey('resume')
    onError('')
    try {
      await resumeOnboarding({
        firmId,
        onboardingId: onboarding.id,
        reason: resumeNote.trim(),
      })
      setResumeOpen(false)
      setResumeNote('')
      await onChanged()
    } catch (caught) {
      onError(workspaceErrorMessage(caught, 'Could not resume onboarding. Please try again.'))
    } finally {
      setBusyKey(null)
    }
  }

  const percent =
    onboarding.requiredStepCount > 0
      ? Math.round((onboarding.completedRequiredCount / onboarding.requiredStepCount) * 100)
      : 0

  return (
    <Card>
      <CardHeader className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
              <ClipboardList className="size-5 text-brand-blue" aria-hidden="true" />
              Onboarding checklist
            </h2>
            <p className="mt-2 text-sm text-text-secondary">
              {onboarding.templateName || 'Onboarding'} · {onboarding.completedRequiredCount} of{' '}
              {onboarding.requiredStepCount} required steps complete ({percent}%)
            </p>
          </div>
          <StatusBadge
            label={ONBOARDING_STATUS_LABELS[onboarding.status] ?? onboarding.status}
            tone={ONBOARDING_STATUS_TONES[onboarding.status] ?? 'neutral'}
          />
        </div>
        <div
          role="progressbar"
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percent}
          aria-label="Required onboarding progress"
          className="h-2 w-full overflow-hidden rounded-full bg-surface-subtle"
        >
          <div className="h-full rounded-full bg-brand-blue" style={{ width: `${percent}%` }} />
        </div>
        <dl className="grid gap-2 text-xs text-text-secondary sm:grid-cols-3">
          <div>
            <dt className="text-text-muted">Started</dt>
            <dd className="mt-0.5">{formatDateInZone(onboarding.startedAt, timeZone)}</dd>
          </div>
          <div>
            <dt className="text-text-muted">Target completion</dt>
            <dd className="mt-0.5">
              {formatDateTimeInZone(onboarding.targetCompletionAt, timeZone)}
            </dd>
          </div>
          <div>
            <dt className="text-text-muted">Completed</dt>
            <dd className="mt-0.5">{formatDateInZone(onboarding.completedAt, timeZone)}</dd>
          </div>
        </dl>

        {onboarding.status === 'paused' ? (
          <div className="rounded-lg border border-state-warning/25 bg-state-warning-tint px-3 py-2 text-xs text-state-warning">
            Paused {formatDateTimeInZone(onboarding.pausedAt, timeZone)}
            {onboarding.pauseReason ? ` — ${onboarding.pauseReason}` : ''}. Step edits are blocked
            until onboarding is resumed.
          </div>
        ) : null}
        {onboarding.status === 'cancelled' ? (
          <div className="rounded-lg border border-border bg-surface-subtle px-3 py-2 text-xs text-text-secondary">
            Cancelled {formatDateTimeInZone(onboarding.cancelledAt, timeZone)}
            {onboarding.cancelReason ? ` — ${onboarding.cancelReason}` : ''}.
          </div>
        ) : null}
        {onboarding.status === 'completed' ? (
          <div className="rounded-lg border border-state-success/25 bg-state-success-tint px-3 py-2 text-xs text-state-success">
            All required steps are complete or waived. Client status is active.
          </div>
        ) : null}

        {canManage && onboarding.status !== 'completed' && onboarding.status !== 'cancelled' ? (
          <div className="flex flex-wrap gap-2">
            {onboarding.status === 'paused' ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setResumeOpen(true)}
                disabled={busyKey !== null}
              >
                <Play className="size-3.5" aria-hidden="true" />
                Resume onboarding
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => {
                  setReasonAction({ mode: 'pause' })
                  setReason('')
                  setReasonError(null)
                }}
                disabled={busyKey !== null}
              >
                Pause onboarding
              </Button>
            )}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setReasonAction({ mode: 'cancel' })
                setReason('')
                setReasonError(null)
              }}
              disabled={busyKey !== null}
              className="text-state-danger"
            >
              Cancel onboarding
            </Button>
          </div>
        ) : null}
      </CardHeader>
      <CardContent className="space-y-3">
        <ol className="space-y-3">
          {onboarding.steps.map((step) => {
            const canEditStep = canManage || (currentUid !== '' && step.assignedTo === currentUid)
            const stepBusy = busyKey?.startsWith(`${step.id}:`) ?? false
            const overdue =
              step.dueAt &&
              !['completed', 'waived'].includes(step.status) &&
              Date.parse(step.dueAt) < now
            return (
              <li
                key={step.id}
                className="space-y-3 rounded-xl border border-border bg-surface-canvas p-3.5"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-brand-navy">{step.title}</p>
                      <StatusBadge
                        label={STEP_STATUS_LABELS[step.status] ?? step.status}
                        tone={STEP_STATUS_TONES[step.status] ?? 'neutral'}
                      />
                      <span className="text-[11px] font-medium tracking-wide text-text-muted uppercase">
                        {step.isRequired ? 'Required' : 'Optional'}
                      </span>
                      {step.clientVisible ? (
                        <StatusBadge label="Client visible" tone="info" />
                      ) : null}
                      {step.clientVisible && step.clientActionRequired ? (
                        <StatusBadge label="Client action" tone="warning" />
                      ) : null}
                      {overdue ? <StatusBadge label="Overdue" tone="danger" /> : null}
                    </div>
                    {step.description ? (
                      <p className="mt-1 text-sm text-text-secondary">{step.description}</p>
                    ) : null}
                    <p className="mt-2 text-xs text-text-muted">
                      Assignee: {step.assignedToLabel || 'Unassigned'} · Due:{' '}
                      {formatDateTimeInZone(step.dueAt, timeZone)}
                    </p>
                    {step.blockReason ? (
                      <p className="mt-1 text-xs text-state-danger">Blocked: {step.blockReason}</p>
                    ) : null}
                    {step.waiverReason ? (
                      <p className="mt-1 text-xs text-state-warning">Waived: {step.waiverReason}</p>
                    ) : null}
                    {step.clientSubmittedAt ? (
                      <div className="mt-2 rounded-lg border border-brand-blue-border bg-brand-blue-tint p-2.5 text-xs text-brand-navy">
                        <p className="font-medium">
                          Client submitted a response ·{' '}
                          {formatDateTimeInZone(step.clientSubmittedAt, timeZone)}
                        </p>
                        <p className="mt-1 whitespace-pre-line">{step.clientResponse}</p>
                      </div>
                    ) : null}
                  </div>
                  {canManage && editable ? (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setEditingStep(step)}
                      disabled={busyKey !== null}
                    >
                      <Pencil className="size-3.5" aria-hidden="true" />
                      Assign / due
                    </Button>
                  ) : null}
                </div>

                {canEditStep && editable ? (
                  <div className="flex flex-wrap gap-2">
                    {step.status === 'not_started' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() => void changeStep(step, 'in_progress')}
                      >
                        {stepBusy && busyKey?.endsWith(':in_progress') ? 'Updating…' : 'Start step'}
                      </Button>
                    ) : null}
                    {['not_started', 'in_progress'].includes(step.status) ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() => void changeStep(step, 'completed')}
                      >
                        <CheckCircle2 className="size-3.5" aria-hidden="true" />
                        {stepBusy && busyKey?.endsWith(':completed')
                          ? 'Updating…'
                          : 'Mark complete'}
                      </Button>
                    ) : null}
                    {['not_started', 'in_progress'].includes(step.status) ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() => {
                          setReasonAction({ mode: 'block', step })
                          setReason('')
                          setReasonError(null)
                        }}
                        className="text-state-danger"
                      >
                        Block step
                      </Button>
                    ) : null}
                    {step.status === 'in_progress' ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() => void changeStep(step, 'not_started')}
                      >
                        Reset to not started
                      </Button>
                    ) : null}
                    {step.status === 'blocked' ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() => void changeStep(step, 'in_progress')}
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        Unblock step
                      </Button>
                    ) : null}
                    {['not_started', 'in_progress', 'blocked'].includes(step.status) &&
                    canManage ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() => {
                          setReasonAction({ mode: 'waive', step })
                          setReason('')
                          setReasonError(null)
                        }}
                      >
                        Waive step
                      </Button>
                    ) : null}
                    {['completed', 'waived'].includes(step.status) && canManage ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={busyKey !== null}
                        onClick={() => void changeStep(step, 'in_progress')}
                      >
                        <RotateCcw className="size-3.5" aria-hidden="true" />
                        Reopen step
                      </Button>
                    ) : null}
                  </div>
                ) : !editable ? null : (
                  <p className="text-xs text-text-muted">
                    Only owners, admins, managers, or the assigned staff member can update this
                    step.
                  </p>
                )}
              </li>
            )
          })}
        </ol>
      </CardContent>

      {editingStep ? (
        <StepEditorDialog
          open
          step={editingStep}
          members={members}
          firmId={firmId}
          onboardingId={onboarding.id}
          timeZone={timeZone}
          onOpenChange={(open) => {
            if (!open) setEditingStep(null)
          }}
          onSaved={onChanged}
        />
      ) : null}

      <Dialog
        open={reasonAction !== null}
        onOpenChange={(open) => {
          if (!open) {
            setReasonAction(null)
            setReasonError(null)
          }
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {reasonAction?.mode === 'pause'
                ? 'Pause onboarding'
                : reasonAction?.mode === 'cancel'
                  ? 'Cancel onboarding'
                  : reasonAction?.mode === 'block'
                    ? 'Block onboarding step'
                    : 'Waive onboarding step'}
            </DialogTitle>
            <DialogDescription>
              {reasonAction?.step
                ? `Step: ${reasonAction.step.title}. A recorded reason is required and will appear in client activity.`
                : 'A recorded reason is required and will appear in client activity.'}
              {reasonAction?.mode === 'cancel'
                ? ' Cancelling stops this onboarding permanently; it cannot be resumed.'
                : ''}
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleReasonSubmit} className="space-y-4">
            {reasonError ? (
              <p
                role="alert"
                className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
              >
                {reasonError}
              </p>
            ) : null}
            <FormField id="onboarding-reason" label="Reason" required>
              <Textarea
                id="onboarding-reason"
                rows={3}
                value={reason}
                onChange={(event) => {
                  setReason(event.target.value)
                  if (reasonError) setReasonError(null)
                }}
                placeholder="Explain the reason for the team and audit trail"
                maxLength={500}
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setReasonAction(null)
                  setReasonError(null)
                }}
                disabled={busyKey !== null}
              >
                Close
              </Button>
              <Button
                type="submit"
                variant={reasonAction?.mode === 'cancel' ? 'destructive' : 'default'}
                disabled={busyKey !== null || reason.trim().length < 3}
              >
                {busyKey ? 'Saving…' : 'Confirm'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={resumeOpen} onOpenChange={setResumeOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Resume onboarding</DialogTitle>
            <DialogDescription>
              The onboarding status returns to its computed state from the current checklist steps.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleResume} className="space-y-4">
            <FormField id="onboarding-resume-note" label="Resume note (optional)">
              <Textarea
                id="onboarding-resume-note"
                rows={2}
                value={resumeNote}
                onChange={(event) => setResumeNote(event.target.value)}
                maxLength={500}
              />
            </FormField>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setResumeOpen(false)}
                disabled={busyKey !== null}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={busyKey !== null}>
                {busyKey ? 'Resuming…' : 'Resume onboarding'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </Card>
  )
}

export function ClientDetailPage() {
  const { clientId = '' } = useParams()
  const { activeFirm, activeRole } = useWorkspace()
  const { user } = useAuth()
  const firmId = activeFirm?.id ?? ''
  const timeZone = activeFirm?.timezone ?? 'UTC'
  const key = `${firmId}|${clientId}`

  const [loaded, setLoaded] = useState<LoadedDetail | null>(null)
  const [failed, setFailed] = useState<{ key: string; message: string } | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [members, setMembers] = useState<TeamMember[]>([])
  const [editOpen, setEditOpen] = useState(false)

  const canManage = activeRole === 'owner' || activeRole === 'admin' || activeRole === 'manager'

  useEffect(() => {
    if (!firmId || !clientId) return
    let cancelled = false
    getClient({ firmId, clientId })
      .then((data) => {
        if (cancelled) return
        setLoaded({ key, data })
        setFailed(null)
      })
      .catch((error: unknown) => {
        if (cancelled) return
        setFailed({
          key,
          message: workspaceErrorMessage(error, 'Could not load this client. Please try again.'),
        })
      })
    return () => {
      cancelled = true
    }
  }, [firmId, clientId, key])

  useEffect(() => {
    if (!firmId || !canManage) return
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
  }, [firmId, canManage])

  async function refresh() {
    if (!firmId || !clientId) return
    try {
      const data = await getClient({ firmId, clientId })
      setLoaded({ key, data })
      setFailed(null)
    } catch (caught) {
      setActionError(
        workspaceErrorMessage(caught, 'Could not refresh this client. Please try again.'),
      )
    }
  }

  if (!activeFirm) return null

  const current = loaded?.key === key ? loaded : null
  const error = failed?.key === key ? failed.message : null
  const data = current?.data ?? null

  if (!data) {
    return (
      <div className="space-y-6">
        <Link
          to="/app/clients"
          className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          Back to clients
        </Link>
        {error ? (
          <ErrorState
            description={error}
            action={
              <Button asChild variant="outline" size="sm">
                <Link to="/app/clients">Back to clients</Link>
              </Button>
            }
          />
        ) : (
          <LoadingState label="Loading client…" />
        )}
      </div>
    )
  }

  const { client, onboarding, sourceLead, tasks, followUps } = data

  return (
    <div className="space-y-6">
      <Link
        to="/app/clients"
        className="inline-flex items-center gap-1.5 rounded-sm text-sm font-medium text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to clients
      </Link>

      <PageHeader
        title={client.displayName}
        description={`${CLIENT_TYPE_LABELS[client.clientType] ?? client.clientType} · Relationship owner: ${client.relationshipOwnerLabel}`}
        actions={
          canManage ? (
            <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
              <Pencil className="size-3.5" aria-hidden="true" />
              Edit client
            </Button>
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

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
                <Building2 className="size-5 text-brand-blue" aria-hidden="true" />
                Client overview
              </h2>
              <StatusBadge
                label={CLIENT_STATUS_LABELS[client.status] ?? client.status}
                tone={CLIENT_STATUS_TONES[client.status] ?? 'neutral'}
              />
            </CardHeader>
            <CardContent>
              <dl className="grid gap-4 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs text-text-muted">Main contact</dt>
                  <dd className="mt-1 font-medium text-text-primary">
                    {client.primaryContactName || '—'}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Email</dt>
                  <dd className="mt-1">
                    {client.email ? (
                      <a
                        href={`mailto:${client.email}`}
                        className="inline-flex items-center gap-1.5 font-medium text-brand-blue underline underline-offset-4 hover:no-underline"
                      >
                        <Mail className="size-3.5" aria-hidden="true" />
                        {client.email}
                      </a>
                    ) : (
                      <span className="text-text-muted">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Phone</dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-medium text-text-primary">
                    {client.phone ? (
                      <>
                        <Phone className="size-3.5 text-text-muted" aria-hidden="true" />
                        {client.phone}
                      </>
                    ) : (
                      <span className="text-text-muted">—</span>
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Relationship owner</dt>
                  <dd className="mt-1 flex items-center gap-1.5 font-medium text-text-primary">
                    <UserRound className="size-3.5 text-text-muted" aria-hidden="true" />
                    {client.relationshipOwnerLabel}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Start date</dt>
                  <dd className="mt-1 text-text-secondary">
                    {formatDateInZone(client.startDate, timeZone)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-text-muted">Source lead</dt>
                  <dd className="mt-1 text-text-secondary">
                    {sourceLead ? (
                      <Link
                        to={`/app/leads/${sourceLead.id}`}
                        className="font-medium text-brand-blue hover:underline"
                      >
                        {sourceLead.companyName || sourceLead.displayName}
                      </Link>
                    ) : (
                      '—'
                    )}
                  </dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs text-text-muted">Service categories</dt>
                  <dd className="mt-1 flex flex-wrap gap-1.5">
                    {client.serviceCategories.length > 0 ? (
                      client.serviceCategories.map((category) => (
                        <span
                          key={category}
                          className="rounded-full border border-border bg-surface-subtle px-2 py-0.5 text-xs font-medium text-text-secondary"
                        >
                          {category}
                        </span>
                      ))
                    ) : (
                      <span className="text-text-muted">—</span>
                    )}
                  </dd>
                </div>
              </dl>
              {client.internalNotes ? (
                <div className="mt-4 rounded-lg border border-border bg-surface-canvas p-3.5">
                  <p className="text-xs text-text-muted">Internal notes</p>
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-text-primary">
                    {client.internalNotes}
                  </p>
                </div>
              ) : null}
            </CardContent>
          </Card>

          {onboarding ? (
            <OnboardingCard
              onboarding={onboarding}
              firmId={firmId}
              timeZone={timeZone}
              canManage={canManage}
              currentUid={user?.uid ?? ''}
              members={members}
              onChanged={refresh}
              onError={setActionError}
            />
          ) : null}

          <ClientPortalAdminCard firmId={firmId} clientId={client.id} canManage={canManage} />

          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
                <CalendarClock className="size-5 text-brand-blue" aria-hidden="true" />
                Linked tasks &amp; follow-ups
              </h2>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-brand-navy">Tasks</h3>
                {tasks.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-dashed border-border bg-surface-canvas p-3 text-xs leading-relaxed text-text-muted">
                    No linked tasks yet. Task management and linking arrive in Phase 6; this section
                    is read-only for now.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2 text-sm">
                    {tasks.map((task) => (
                      <li key={task.id} className="rounded-lg border border-border p-2.5">
                        <p className="font-medium text-text-primary">{task.title || 'Task'}</p>
                        <p className="text-xs text-text-muted">{task.status}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div>
                <h3 className="text-sm font-semibold text-brand-navy">Follow-ups</h3>
                {followUps.length === 0 ? (
                  <p className="mt-2 rounded-lg border border-dashed border-border bg-surface-canvas p-3 text-xs leading-relaxed text-text-muted">
                    No linked follow-ups yet. Follow-up management and linking arrive in Phase 6;
                    this section is read-only for now.
                  </p>
                ) : (
                  <ul className="mt-2 space-y-2 text-sm">
                    {followUps.map((item) => (
                      <li key={item.id} className="rounded-lg border border-border p-2.5">
                        <p className="font-medium text-text-primary">{item.title || 'Follow-up'}</p>
                        <p className="text-xs text-text-muted">{item.status}</p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
                <History className="size-5 text-brand-blue" aria-hidden="true" />
                Client activity
              </h2>
            </CardHeader>
            <CardContent>
              {data.activity.items.length === 0 ? (
                <p className="text-sm text-text-muted">No activity recorded yet.</p>
              ) : (
                <ol className="space-y-4">
                  {data.activity.items.map((activity) => (
                    <li key={activity.id} className="flex gap-3">
                      <span
                        aria-hidden="true"
                        className="mt-1.5 size-2 shrink-0 rounded-full bg-brand-blue"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-brand-navy">{activity.summary}</p>
                        <p className="mt-0.5 text-xs text-text-muted">
                          {activity.actorLabel} ·{' '}
                          {formatDateTimeInZone(activity.createdAt, timeZone)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {editOpen ? (
        <EditClientDialog
          open={editOpen}
          client={client}
          members={members}
          firmId={firmId}
          timeZone={timeZone}
          onOpenChange={setEditOpen}
          onSaved={refresh}
        />
      ) : null}
    </div>
  )
}
