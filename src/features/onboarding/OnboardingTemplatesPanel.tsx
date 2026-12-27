import { Archive, ArchiveRestore, Pencil, Plus, Trash2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { RefreshErrorNotice } from '@/components/feedback/RefreshErrorNotice'
import { FormField } from '@/components/forms/FormField'
import { StatusBadge } from '@/components/common/StatusBadge'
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

import { formatDateTimeInZone } from '@/features/leads/leadFormat'

import {
  createOnboardingTemplate,
  listOnboardingTemplates,
  updateOnboardingTemplate,
  type OnboardingTemplate,
} from '@/features/clients/clientService'

interface DraftStep {
  title: string
  description: string
  isRequired: boolean
  clientVisible: boolean
  clientActionRequired: boolean
}

interface DraftTemplate {
  name: string
  description: string
  steps: DraftStep[]
}

function emptyDraft(): DraftTemplate {
  return {
    name: '',
    description: '',
    steps: [
      {
        title: '',
        description: '',
        isRequired: true,
        clientVisible: false,
        clientActionRequired: false,
      },
    ],
  }
}

function draftFromTemplate(template: OnboardingTemplate): DraftTemplate {
  return {
    name: template.name,
    description: template.description,
    steps: template.steps.map((step) => ({
      title: step.title,
      description: step.description,
      isRequired: step.isRequired,
      clientVisible: step.clientVisible === true,
      clientActionRequired: step.clientVisible === true && step.clientActionRequired === true,
    })),
  }
}

function TemplateEditorDialog({
  open,
  firmId,
  template,
  onOpenChange,
  onSaved,
}: {
  open: boolean
  firmId: string
  template: OnboardingTemplate | null
  onOpenChange: (open: boolean) => void
  onSaved: () => Promise<void>
}) {
  const [draft, setDraft] = useState<DraftTemplate>(() =>
    template ? draftFromTemplate(template) : emptyDraft(),
  )
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  function updateStep(index: number, patch: Partial<DraftStep>) {
    setDraft((current) => ({
      ...current,
      steps: current.steps.map((step, i) => (i === index ? { ...step, ...patch } : step)),
    }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return
    const name = draft.name.trim()
    const steps = draft.steps.map((step) => ({
      title: step.title.trim(),
      description: step.description.trim(),
      isRequired: step.isRequired,
      clientVisible: step.clientVisible,
      clientActionRequired: step.clientVisible && step.clientActionRequired,
    }))
    if (name.length < 2) {
      setError('Template name must be at least 2 characters.')
      return
    }
    if (steps.length < 1 || steps.length > 20) {
      setError('A template needs between 1 and 20 steps.')
      return
    }
    if (steps.some((step) => step.title.length < 2)) {
      setError('Every step needs a title of at least 2 characters.')
      return
    }
    if (!steps.some((step) => step.isRequired)) {
      setError('At least one step must be required.')
      return
    }
    setSaving(true)
    setError(null)
    try {
      if (template) {
        await updateOnboardingTemplate({
          firmId,
          templateId: template.id,
          name,
          description: draft.description.trim(),
          steps,
        })
      } else {
        await createOnboardingTemplate({
          firmId,
          name,
          description: draft.description.trim(),
          steps,
        })
      }
      await onSaved()
      onOpenChange(false)
    } catch (caught) {
      setError(workspaceErrorMessage(caught, 'Could not save this template. Please try again.'))
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {template ? 'Edit onboarding template' : 'New onboarding template'}
          </DialogTitle>
          <DialogDescription>
            Templates snapshot their steps into each onboarding at conversion time. Changes here do
            not alter onboarding already in progress.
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
          <FormField id="template-name" label="Template name" required>
            <Input
              id="template-name"
              value={draft.name}
              onChange={(event) =>
                setDraft((current) => ({ ...current, name: event.target.value }))
              }
              placeholder="e.g. Monthly bookkeeping onboarding"
              maxLength={80}
            />
          </FormField>
          <FormField id="template-description" label="Description">
            <Textarea
              id="template-description"
              rows={2}
              value={draft.description}
              onChange={(event) =>
                setDraft((current) => ({ ...current, description: event.target.value }))
              }
              placeholder="When should this checklist be used?"
              maxLength={500}
            />
          </FormField>
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-brand-navy">Steps</p>
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={draft.steps.length >= 20}
                onClick={() =>
                  setDraft((current) => ({
                    ...current,
                    steps: [
                      ...current.steps,
                      {
                        title: '',
                        description: '',
                        isRequired: true,
                        clientVisible: false,
                        clientActionRequired: false,
                      },
                    ],
                  }))
                }
              >
                <Plus className="size-3.5" aria-hidden="true" />
                Add step
              </Button>
            </div>
            <ol className="space-y-3">
              {draft.steps.map((step, index) => (
                <li
                  key={index}
                  className="space-y-2 rounded-xl border border-border bg-surface-canvas p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-semibold tracking-wide text-text-muted uppercase">
                      Step {index + 1}
                    </p>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={draft.steps.length <= 1}
                      onClick={() =>
                        setDraft((current) => ({
                          ...current,
                          steps: current.steps.filter((_, i) => i !== index),
                        }))
                      }
                      aria-label={`Remove step ${index + 1}`}
                    >
                      <Trash2 className="size-3.5" aria-hidden="true" />
                      Remove
                    </Button>
                  </div>
                  <FormField id={`template-step-title-${index}`} label="Title" required>
                    <Input
                      id={`template-step-title-${index}`}
                      value={step.title}
                      onChange={(event) => updateStep(index, { title: event.target.value })}
                      placeholder="e.g. Collect engagement letter"
                      maxLength={120}
                    />
                  </FormField>
                  <FormField id={`template-step-description-${index}`} label="Description">
                    <Textarea
                      id={`template-step-description-${index}`}
                      rows={2}
                      value={step.description}
                      onChange={(event) => updateStep(index, { description: event.target.value })}
                      placeholder="Optional guidance for the team member completing this step"
                      maxLength={500}
                    />
                  </FormField>
                  <div className="flex flex-wrap gap-x-5 gap-y-2">
                    <label className="inline-flex items-center gap-2 text-sm text-text-secondary">
                      <input
                        type="checkbox"
                        checked={step.isRequired}
                        onChange={(event) =>
                          updateStep(index, { isRequired: event.target.checked })
                        }
                        className="size-4 rounded border-border accent-brand-blue"
                      />
                      Required to complete onboarding
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-text-secondary">
                      <input
                        type="checkbox"
                        checked={step.clientVisible}
                        onChange={(event) =>
                          updateStep(index, {
                            clientVisible: event.target.checked,
                            clientActionRequired: event.target.checked
                              ? step.clientActionRequired
                              : false,
                          })
                        }
                        className="size-4 rounded border-border accent-brand-blue"
                      />
                      Visible in Client Portal
                    </label>
                    <label className="inline-flex items-center gap-2 text-sm text-text-secondary">
                      <input
                        type="checkbox"
                        checked={step.clientActionRequired}
                        disabled={!step.clientVisible}
                        onChange={(event) =>
                          updateStep(index, { clientActionRequired: event.target.checked })
                        }
                        className="size-4 rounded border-border accent-brand-blue disabled:opacity-50"
                      />
                      Client action required
                    </label>
                  </div>
                </li>
              ))}
            </ol>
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
              {saving ? 'Saving…' : template ? 'Save changes' : 'Create template'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function OnboardingTemplatesPanel() {
  const { activeFirm, activeRole } = useWorkspace()
  const firmId = activeFirm?.id ?? ''
  const timeZone = activeFirm?.timezone ?? 'UTC'
  const canManage = activeRole === 'owner' || activeRole === 'admin'

  const [editorOpen, setEditorOpen] = useState(false)
  const [editing, setEditing] = useState<OnboardingTemplate | null>(null)
  const [actionError, setActionError] = useState<string | null>(null)
  const [busyId, setBusyId] = useState<string | null>(null)

  const templatesQuery = useCachedQuery<OnboardingTemplate[]>(
    firmId ? queryKeys.onboardingTemplates(firmId) : null,
    () => listOnboardingTemplates(firmId),
    { enabled: Boolean(firmId) },
  )

  if (!activeFirm) return null
  const current = templatesQuery.data ?? null
  const failed = Boolean(templatesQuery.error) && !current
  const items = current ?? []

  function refresh() {
    void templatesQuery.refetch({ force: true })
  }

  async function toggleArchive(template: OnboardingTemplate) {
    if (busyId) return
    setBusyId(template.id)
    setActionError(null)
    try {
      await updateOnboardingTemplate({
        firmId,
        templateId: template.id,
        status: template.status === 'active' ? 'archived' : 'active',
      })
      refresh()
    } catch (caught) {
      setActionError(
        workspaceErrorMessage(caught, 'Could not update this template. Please try again.'),
      )
    } finally {
      setBusyId(null)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="max-w-2xl text-sm text-text-secondary">
          Reusable checklists used when a lead is converted to a client. Archived templates stay
          readable on existing onboardings but cannot be selected for new conversions.
        </p>
        {canManage ? (
          <Button
            size="sm"
            onClick={() => {
              setEditing(null)
              setEditorOpen(true)
            }}
          >
            <Plus className="size-4" aria-hidden="true" />
            New template
          </Button>
        ) : null}
      </div>

      {actionError ? (
        <p
          role="alert"
          className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
        >
          {actionError}
        </p>
      ) : null}
      {!canManage ? (
        <p className="rounded-lg border border-border bg-surface-canvas px-3 py-2 text-xs text-text-muted">
          Only firm owners and admins can create, edit, or archive onboarding templates.
        </p>
      ) : null}

      {current && templatesQuery.error ? <RefreshErrorNotice onRetry={refresh} /> : null}

      {failed ? (
        <ErrorState
          description="Could not load onboarding templates. Please try again."
          action={
            <Button variant="outline" size="sm" onClick={refresh}>
              Try again
            </Button>
          }
        />
      ) : !current ? (
        <LoadingState label="Loading templates…" />
      ) : items.length === 0 ? (
        <EmptyState
          title="No onboarding templates yet"
          description="Create a firm-approved checklist before converting a qualified lead to a client."
        />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          {items.map((template) => (
            <Card key={template.id}>
              <CardHeader className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="text-base font-semibold text-brand-navy">{template.name}</h3>
                    {template.description ? (
                      <p className="mt-1 text-sm text-text-secondary">{template.description}</p>
                    ) : null}
                  </div>
                  <StatusBadge
                    label={template.status === 'active' ? 'Active' : 'Archived'}
                    tone={template.status === 'active' ? 'success' : 'neutral'}
                  />
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                <ol className="space-y-2 text-sm">
                  {template.steps.map((step, index) => (
                    <li key={`${template.id}-${index}`} className="flex gap-2">
                      <span className="mt-0.5 font-mono text-xs text-text-muted tabular-nums">
                        {String(index + 1).padStart(2, '0')}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-medium text-text-primary">{step.title}</p>
                        {step.description ? (
                          <p className="text-xs text-text-muted">{step.description}</p>
                        ) : null}
                      </div>
                      <span className="text-[11px] font-medium tracking-wide text-text-muted uppercase">
                        {step.isRequired ? 'Required' : 'Optional'}
                      </span>
                    </li>
                  ))}
                </ol>
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                  <span className="text-xs text-text-muted">
                    Updated {formatDateTimeInZone(template.updatedAt, timeZone)}
                  </span>
                  {canManage ? (
                    <div className="flex flex-wrap gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setEditing(template)
                          setEditorOpen(true)
                        }}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busyId === template.id}
                        onClick={() => void toggleArchive(template)}
                      >
                        {template.status === 'active' ? (
                          <>
                            <Archive className="size-3.5" aria-hidden="true" />
                            Archive
                          </>
                        ) : (
                          <>
                            <ArchiveRestore className="size-3.5" aria-hidden="true" />
                            Restore
                          </>
                        )}
                      </Button>
                    </div>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {editorOpen ? (
        <TemplateEditorDialog
          open={editorOpen}
          firmId={firmId}
          template={editing}
          onOpenChange={setEditorOpen}
          onSaved={async () => {
            refresh()
          }}
        />
      ) : null}
    </div>
  )
}
