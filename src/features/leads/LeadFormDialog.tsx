import {
  FIRM_ROLE_LABELS,
  LEAD_SERVICE_SUGGESTIONS,
  LEAD_SOURCES,
  LEAD_SOURCE_LABELS,
  type FirmRole,
  type LeadSource,
} from '@firmflow/shared'
import { TriangleAlert } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { StatusBadge } from '@/components/common/StatusBadge'
import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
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
import { workspaceErrorMessage } from '@/lib/workspace/workspaceService'

import type { TeamMember } from '@/lib/workspace/workspaceService'

import { fromDateTimeLocalValue, formatLeadStatusLabel, toDateTimeLocalValue } from './leadFormat'
import {
  createLead,
  findLeadDuplicateCandidates,
  updateLead,
  type DuplicateCandidate,
  type LeadFormValues,
  type LeadItem,
} from './leadService'

interface LeadFormDialogProps {
  mode: 'create' | 'edit'
  firmId: string
  timeZone: string
  activeRole: FirmRole
  members: TeamMember[]
  lead?: LeadItem
  onOpenChange: (open: boolean) => void
  onSaved: (lead: LeadItem) => void
  onOpenExisting: (leadId: string) => void
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^[+0-9()\-.\s]{5,40}$/

function duplicateReasonLabel(reason: string): string {
  if (reason === 'email') return 'Email matches'
  if (reason === 'phone') return 'Phone matches'
  if (reason === 'name_company') return 'Name + company match'
  return reason
}

export function LeadFormDialog({
  mode,
  firmId,
  timeZone,
  activeRole,
  members,
  lead,
  onOpenChange,
  onSaved,
  onOpenExisting,
}: LeadFormDialogProps) {
  const canAssign = activeRole === 'owner' || activeRole === 'admin' || activeRole === 'manager'
  const [displayName, setDisplayName] = useState(lead?.displayName ?? '')
  const [companyName, setCompanyName] = useState(lead?.companyName ?? '')
  const [email, setEmail] = useState(lead?.email ?? '')
  const [phone, setPhone] = useState(lead?.phone ?? '')
  const [source, setSource] = useState<LeadSource>(lead?.source ?? 'referral')
  const [sourceDetail, setSourceDetail] = useState(lead?.sourceDetail ?? '')
  const [serviceInterest, setServiceInterest] = useState(lead?.serviceInterest ?? '')
  const [assignedTo, setAssignedTo] = useState(lead?.assignedTo ?? '')
  const [nextFollowUpLocal, setNextFollowUpLocal] = useState(() =>
    toDateTimeLocalValue(lead?.nextFollowUpAt ?? null, timeZone),
  )
  const [notes, setNotes] = useState(lead?.notes ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | undefined>()
  const [saving, setSaving] = useState(false)
  const [review, setReview] = useState<{
    candidates: DuplicateCandidate[]
    values: LeadFormValues
  } | null>(null)

  function buildValues(): LeadFormValues | null {
    const nextErrors: Record<string, string> = {}
    const trimmedName = displayName.trim()
    const trimmedEmail = email.trim()
    const trimmedPhone = phone.trim()
    if (trimmedName.length < 2) nextErrors.displayName = 'Enter a contact name.'
    if (!trimmedEmail && !trimmedPhone) nextErrors.email = 'Enter an email address or phone number.'
    else {
      if (trimmedEmail && !EMAIL_PATTERN.test(trimmedEmail)) {
        nextErrors.email = 'Enter a valid email address.'
      }
      if (trimmedPhone && !PHONE_PATTERN.test(trimmedPhone)) {
        nextErrors.phone = 'Enter a valid phone number.'
      }
    }
    if (trimmedName.length > 120)
      nextErrors.displayName = 'Contact name must be 120 characters or fewer.'
    if (notes.trim().length > 2000) nextErrors.notes = 'Notes must be 2,000 characters or fewer.'
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return null

    return {
      displayName: trimmedName,
      companyName: companyName.trim(),
      email: trimmedEmail,
      phone: trimmedPhone,
      source,
      sourceDetail: sourceDetail.trim(),
      serviceInterest: serviceInterest.trim(),
      notes: notes.trim(),
      assignedTo: canAssign && assignedTo ? assignedTo : null,
      nextFollowUpAt: nextFollowUpLocal
        ? fromDateTimeLocalValue(nextFollowUpLocal, timeZone)
        : null,
    }
  }

  async function duplicateCheck(values: LeadFormValues): Promise<DuplicateCandidate[]> {
    return findLeadDuplicateCandidates({
      firmId,
      displayName: values.displayName,
      companyName: values.companyName,
      email: values.email,
      phone: values.phone,
      ...(lead ? { excludeLeadId: lead.id } : {}),
    })
  }

  function identityChanged(values: LeadFormValues): boolean {
    if (!lead) return true
    return (
      values.displayName !== lead.displayName ||
      values.companyName !== lead.companyName ||
      values.email !== lead.email ||
      values.phone !== lead.phone
    )
  }

  async function save(values: LeadFormValues, acknowledgedDuplicateIds: string[]) {
    setSaving(true)
    setFormError(undefined)
    try {
      const saved =
        mode === 'edit' && lead
          ? await updateLead({
              firmId,
              leadId: lead.id,
              values: {
                displayName: values.displayName,
                companyName: values.companyName,
                email: values.email,
                phone: values.phone,
                source: values.source,
                sourceDetail: values.sourceDetail,
                serviceInterest: values.serviceInterest,
                notes: values.notes,
                nextFollowUpAt: values.nextFollowUpAt,
              },
              acknowledgedDuplicateIds,
            })
          : await createLead({ firmId, values, acknowledgedDuplicateIds })
      setReview(null)
      onSaved(saved)
      onOpenChange(false)
    } catch (error) {
      const code =
        typeof error === 'object' && error !== null && 'code' in error
          ? String((error as { code: unknown }).code)
          : ''
      if (code === 'functions/failed-precondition') {
        const fresh = await duplicateCheck(values).catch(() => [])
        if (fresh.length > 0) {
          setReview({ candidates: fresh, values })
          setSaving(false)
          return
        }
      }
      setFormError(
        workspaceErrorMessage(
          error,
          'We could not save this lead. Please check the fields and try again.',
        ),
      )
    } finally {
      setSaving(false)
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const values = buildValues()
    if (!values) return
    setFormError(undefined)
    if (identityChanged(values)) {
      setSaving(true)
      try {
        const candidates = await duplicateCheck(values)
        if (candidates.length > 0) {
          setReview({ candidates, values })
          return
        }
      } catch {
        setFormError('Could not check for possible duplicates. Please try again.')
        return
      } finally {
        setSaving(false)
      }
    }
    await save(values, [])
  }

  const submitLabel = mode === 'create' ? 'Create lead' : 'Save changes'

  return (
    <Dialog open onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        {review ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <TriangleAlert className="size-5 text-state-warning" aria-hidden="true" />
                Possible duplicate lead found
              </DialogTitle>
              <DialogDescription>
                Review these existing leads in your firm before creating another record. Nothing has
                been saved yet, and FirmFlow never merges leads automatically.
              </DialogDescription>
            </DialogHeader>
            <ul className="space-y-3">
              {review.candidates.map((candidate) => (
                <li
                  key={candidate.id}
                  className="rounded-xl border border-border bg-surface-canvas p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-brand-navy">
                        {candidate.displayName}
                      </p>
                      {candidate.companyName ? (
                        <p className="text-xs text-text-secondary">{candidate.companyName}</p>
                      ) : null}
                      <p className="mt-1 text-xs text-text-muted">
                        {[candidate.email, candidate.phone].filter(Boolean).join(' · ') ||
                          'No contact details'}
                      </p>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {candidate.reasons.map((reason) => (
                          <StatusBadge
                            key={reason}
                            label={duplicateReasonLabel(reason)}
                            tone="warning"
                          />
                        ))}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-2">
                      <StatusBadge label={formatLeadStatusLabel(candidate.status)} tone="neutral" />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onOpenChange(false)
                          onOpenExisting(candidate.id)
                        }}
                      >
                        Open existing lead
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setReview(null)}
                disabled={saving}
              >
                Back to edit
              </Button>
              <Button
                type="button"
                onClick={() =>
                  void save(
                    review.values,
                    review.candidates.map((candidate) => candidate.id),
                  )
                }
                disabled={saving}
              >
                {saving ? 'Saving…' : mode === 'create' ? 'Create anyway' : 'Save anyway'}
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>{mode === 'create' ? 'Add lead' : 'Edit lead'}</DialogTitle>
              <DialogDescription>
                {mode === 'create'
                  ? 'Capture a prospect for your firm. Fields marked with * are required.'
                  : 'Update contact, qualification context, next action, or notes for this lead.'}
              </DialogDescription>
            </DialogHeader>

            <form noValidate onSubmit={handleSubmit} className="space-y-4">
              {formError ? (
                <p
                  role="alert"
                  className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
                >
                  {formError}
                </p>
              ) : null}

              <div className="grid gap-4 sm:grid-cols-2">
                <FormField
                  id="lead-display-name"
                  label="Contact name"
                  error={errors.displayName}
                  required
                >
                  <Input
                    id="lead-display-name"
                    value={displayName}
                    onChange={(event) => {
                      setDisplayName(event.target.value)
                      if (errors.displayName)
                        setErrors((current) => ({ ...current, displayName: '' }))
                    }}
                    placeholder="Avery Synthetic"
                    aria-invalid={errors.displayName ? true : undefined}
                  />
                </FormField>
                <FormField id="lead-company" label="Company">
                  <Input
                    id="lead-company"
                    value={companyName}
                    onChange={(event) => setCompanyName(event.target.value)}
                    placeholder="Northwind Demo LLC"
                  />
                </FormField>
                <FormField id="lead-email" label="Email" error={errors.email}>
                  <Input
                    id="lead-email"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value)
                      if (errors.email) setErrors((current) => ({ ...current, email: '' }))
                    }}
                    placeholder="avery@example.com"
                    aria-invalid={errors.email ? true : undefined}
                  />
                </FormField>
                <FormField id="lead-phone" label="Phone" error={errors.phone}>
                  <Input
                    id="lead-phone"
                    type="tel"
                    value={phone}
                    onChange={(event) => {
                      setPhone(event.target.value)
                      if (errors.phone) setErrors((current) => ({ ...current, phone: '' }))
                    }}
                    placeholder="+1 555 010 1000"
                    aria-invalid={errors.phone ? true : undefined}
                  />
                </FormField>
                <FormField id="lead-source" label="Source" required>
                  <select
                    id="lead-source"
                    value={source}
                    onChange={(event) => setSource(event.target.value as LeadSource)}
                    className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                  >
                    {LEAD_SOURCES.map((option) => (
                      <option key={option} value={option}>
                        {LEAD_SOURCE_LABELS[option]}
                      </option>
                    ))}
                  </select>
                </FormField>
                {source === 'other' ? (
                  <FormField id="lead-source-detail" label="Source detail">
                    <Input
                      id="lead-source-detail"
                      value={sourceDetail}
                      onChange={(event) => setSourceDetail(event.target.value)}
                      placeholder="e.g. Partner introduction"
                    />
                  </FormField>
                ) : (
                  <FormField id="lead-service" label="Service interest">
                    <Input
                      id="lead-service"
                      value={serviceInterest}
                      onChange={(event) => setServiceInterest(event.target.value)}
                      placeholder="Bookkeeping"
                      list="lead-service-suggestions"
                    />
                  </FormField>
                )}
                {source === 'other' ? (
                  <FormField id="lead-service" label="Service interest">
                    <Input
                      id="lead-service"
                      value={serviceInterest}
                      onChange={(event) => setServiceInterest(event.target.value)}
                      placeholder="Bookkeeping"
                      list="lead-service-suggestions"
                    />
                  </FormField>
                ) : null}
                <datalist id="lead-service-suggestions">
                  {LEAD_SERVICE_SUGGESTIONS.map((suggestion) => (
                    <option key={suggestion} value={suggestion} />
                  ))}
                </datalist>
                <FormField
                  id="lead-next-action"
                  label="Next action (optional)"
                  hint={`Shown in firm timezone (${timeZone}).`}
                >
                  <Input
                    id="lead-next-action"
                    type="datetime-local"
                    value={nextFollowUpLocal}
                    onChange={(event) => setNextFollowUpLocal(event.target.value)}
                  />
                </FormField>
                {mode === 'create' && canAssign ? (
                  <FormField id="lead-assignee" label="Assigned owner">
                    <select
                      id="lead-assignee"
                      value={assignedTo}
                      onChange={(event) => setAssignedTo(event.target.value)}
                      className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                    >
                      <option value="">Unassigned</option>
                      {members
                        .filter((member) => member.status === 'active')
                        .map((member) => (
                          <option key={member.uid} value={member.uid}>
                            {member.displayName || member.email} (
                            {FIRM_ROLE_LABELS[member.role] ?? member.role})
                          </option>
                        ))}
                    </select>
                  </FormField>
                ) : null}
                {mode === 'create' && !canAssign ? (
                  <div className="flex items-end">
                    <p className="rounded-lg border border-border bg-surface-canvas px-3 py-2 text-xs leading-relaxed text-text-secondary">
                      New leads you create are automatically assigned to you. A manager or admin can
                      reassign them later.
                    </p>
                  </div>
                ) : null}
              </div>

              <FormField id="lead-notes" label="Notes" error={errors.notes}>
                <Textarea
                  id="lead-notes"
                  rows={4}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Context, requirements, or conversation notes (max 2,000 characters)."
                  aria-invalid={errors.notes ? true : undefined}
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
                  {saving ? 'Saving…' : submitLabel}
                </Button>
              </DialogFooter>
            </form>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
