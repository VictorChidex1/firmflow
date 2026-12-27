import { FIRM_ROLE_LABELS, CLIENT_TYPES, type ClientType, type FirmRole } from '@firmflow/shared'
import { useEffect, useState, type FormEvent } from 'react'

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
import { useAuth } from '@/lib/auth/authContext'
import { workspaceErrorMessage, type TeamMember } from '@/lib/workspace/workspaceService'

import {
  CLIENT_TYPE_LABELS,
  convertLeadToClient,
  listOnboardingTemplates,
  type OnboardingTemplate,
} from '@/features/clients/clientService'

import { fromDateTimeLocalValue } from './leadFormat'
import type { LeadItem } from './leadService'

function conversionStorageKey(firmId: string, leadId: string): string {
  return `firmflow:conversion-key:${firmId}:${leadId}`
}

function stableIdempotencyKey(firmId: string, leadId: string): string {
  const key = conversionStorageKey(firmId, leadId)
  try {
    const existing = window.localStorage.getItem(key)
    if (existing && existing.length >= 16) return existing
    const created =
      typeof crypto !== 'undefined' && 'randomUUID' in crypto
        ? `conv-${crypto.randomUUID()}`
        : `conv-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
    window.localStorage.setItem(key, created)
    return created
  } catch {
    return `conv-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
  }
}

function clearIdempotencyKey(firmId: string, leadId: string) {
  try {
    window.localStorage.removeItem(conversionStorageKey(firmId, leadId))
  } catch {
    // Storage may be unavailable in private browsing; the server still enforces one conversion per lead.
  }
}

export function ConvertLeadDialog({
  open,
  lead,
  firmId,
  timeZone,
  members,
  onOpenChange,
  onConverted,
}: {
  open: boolean
  lead: LeadItem
  firmId: string
  timeZone: string
  members: TeamMember[]
  onOpenChange: (open: boolean) => void
  onConverted: (result: { clientId: string; onboardingId: string; replayed: boolean }) => void
}) {
  const { user } = useAuth()
  const activeMembers = members.filter((member) => member.status === 'active')
  const defaultOwner =
    activeMembers.find((member) => member.uid === lead.assignedTo)?.uid ??
    activeMembers.find((member) => member.uid === user?.uid)?.uid ??
    activeMembers[0]?.uid ??
    ''

  const [templates, setTemplates] = useState<OnboardingTemplate[] | null>(null)
  const [templatesError, setTemplatesError] = useState<string | null>(null)
  const [templateId, setTemplateId] = useState('')
  const [displayName, setDisplayName] = useState(lead.companyName || lead.displayName)
  const [clientType, setClientType] = useState<ClientType>(
    lead.companyName ? 'business' : 'individual',
  )
  const [primaryContactName, setPrimaryContactName] = useState(
    lead.companyName ? lead.displayName : '',
  )
  const [email, setEmail] = useState(lead.email)
  const [phone, setPhone] = useState(lead.phone)
  const [relationshipOwnerUid, setRelationshipOwnerUid] = useState(defaultOwner)
  const [serviceCategories, setServiceCategories] = useState(
    lead.serviceInterest ? lead.serviceInterest : '',
  )
  const [targetCompletionAt, setTargetCompletionAt] = useState('')
  const [internalNotes, setInternalNotes] = useState(lead.notes)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    let cancelled = false
    listOnboardingTemplates(firmId)
      .then((items) => {
        if (cancelled) return
        const active = items.filter((template) => template.status === 'active')
        setTemplates(active)
        setTemplateId(active[0]?.id ?? '')
      })
      .catch((caught: unknown) => {
        if (cancelled) return
        setTemplates([])
        setTemplatesError(
          workspaceErrorMessage(caught, 'Could not load onboarding templates. Please try again.'),
        )
      })
    return () => {
      cancelled = true
    }
  }, [open, firmId])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    if (!templateId) {
      setError('Create or select an active onboarding template before converting.')
      return
    }
    const ownerUid = relationshipOwnerUid || defaultOwner
    if (!ownerUid) {
      setError('Choose a relationship owner.')
      return
    }
    setSaving(true)
    setError(null)
    const idempotencyKey = stableIdempotencyKey(firmId, lead.id)
    try {
      const result = await convertLeadToClient({
        firmId,
        leadId: lead.id,
        templateId,
        idempotencyKey,
        client: {
          displayName: displayName.trim(),
          clientType,
          primaryContactName: primaryContactName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          relationshipOwnerUid: ownerUid,
          serviceCategories: serviceCategories
            .split(',')
            .map((entry) => entry.trim())
            .filter(Boolean),
          startDate: null,
          internalNotes: internalNotes.trim(),
          targetCompletionAt: fromDateTimeLocalValue(targetCompletionAt, timeZone),
        },
      })
      clearIdempotencyKey(firmId, lead.id)
      onConverted(result)
    } catch (caught) {
      setError(workspaceErrorMessage(caught, 'Could not convert this lead. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Convert to client</DialogTitle>
          <DialogDescription>
            This atomically creates one client, snapshots an onboarding checklist from the selected
            template, and keeps the lead and its history linked. Retrying this attempt reuses the
            same idempotency key and cannot create a duplicate client.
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
          {templatesError ? (
            <p
              role="alert"
              className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
            >
              {templatesError}
            </p>
          ) : null}
          <FormField
            id="convert-template"
            label="Onboarding template"
            required
            hint={
              templates && templates.length === 0
                ? 'No active templates yet. Ask an owner or admin to create one in Onboarding → Templates.'
                : 'Steps are copied into this onboarding; later template edits will not affect it.'
            }
          >
            <select
              id="convert-template"
              value={templateId}
              onChange={(event) => setTemplateId(event.target.value)}
              disabled={templates === null}
              className="h-9 w-full rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
            >
              {templates === null ? (
                <option value="">Loading templates…</option>
              ) : (
                <>
                  {templates.length === 0 ? <option value="">No active templates</option> : null}
                  {templates.map((template) => (
                    <option key={template.id} value={template.id}>
                      {template.name} ({template.steps.length} steps)
                    </option>
                  ))}
                </>
              )}
            </select>
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="convert-display-name" label="Client display name" required>
              <Input
                id="convert-display-name"
                value={displayName}
                onChange={(event) => setDisplayName(event.target.value)}
                maxLength={160}
              />
            </FormField>
            <FormField id="convert-client-type" label="Client type" required>
              <select
                id="convert-client-type"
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
            <FormField id="convert-contact" label="Main contact name">
              <Input
                id="convert-contact"
                value={primaryContactName}
                onChange={(event) => setPrimaryContactName(event.target.value)}
                maxLength={120}
              />
            </FormField>
            <FormField id="convert-owner" label="Relationship owner" required>
              <select
                id="convert-owner"
                value={relationshipOwnerUid}
                onChange={(event) => setRelationshipOwnerUid(event.target.value)}
                className="h-9 w-full rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {activeMembers.map((member) => (
                  <option key={member.uid} value={member.uid}>
                    {member.displayName || member.email} (
                    {FIRM_ROLE_LABELS[member.role as FirmRole] ?? member.role})
                  </option>
                ))}
              </select>
            </FormField>
            <FormField id="convert-email" label="Email">
              <Input
                id="convert-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                maxLength={254}
              />
            </FormField>
            <FormField id="convert-phone" label="Phone">
              <Input
                id="convert-phone"
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                maxLength={40}
              />
            </FormField>
            <FormField
              id="convert-services"
              label="Service categories"
              hint="Separate with commas."
            >
              <Input
                id="convert-services"
                value={serviceCategories}
                onChange={(event) => setServiceCategories(event.target.value)}
                placeholder="Bookkeeping, Tax planning"
              />
            </FormField>
            <FormField id="convert-target" label={`Target onboarding completion (${timeZone})`}>
              <Input
                id="convert-target"
                type="datetime-local"
                value={targetCompletionAt}
                onChange={(event) => setTargetCompletionAt(event.target.value)}
              />
            </FormField>
          </div>
          <FormField id="convert-notes" label="Internal notes">
            <Textarea
              id="convert-notes"
              rows={3}
              value={internalNotes}
              onChange={(event) => setInternalNotes(event.target.value)}
              maxLength={2000}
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
            <Button type="submit" disabled={saving || !templateId || templates === null}>
              {saving ? 'Converting…' : 'Convert to client'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
