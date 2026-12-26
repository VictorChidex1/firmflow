import { FIRM_ROLE_LABELS, type FirmLocale, type FirmRole } from '@firmflow/shared'
import { Building2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'

import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { formatTimeZoneLabel, getTimeZoneOptions } from '@/lib/workspace/timezones'
import { updateFirmSettings, workspaceErrorMessage } from '@/lib/workspace/workspaceService'

import { FIRM_LOCALE_OPTIONS, formatDateOnly } from './settingsLabels'

interface FirmProfileSettingsProps {
  canEdit: boolean
}

/** Firm name, timezone, regional format, and read-only workspace reference. */
export function FirmProfileSettings({ canEdit }: FirmProfileSettingsProps) {
  const { activeFirm, activeRole, refresh } = useWorkspace()
  const [displayName, setDisplayName] = useState(activeFirm?.displayName ?? '')
  const [timezone, setTimezone] = useState(activeFirm?.timezone ?? 'UTC')
  const [locale, setLocale] = useState(activeFirm?.locale ?? 'en-US')
  const [nameError, setNameError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | undefined>()
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const timezones = useMemo(() => getTimeZoneOptions(timezone), [timezone])

  if (!activeFirm) return null

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeFirm || saving || !canEdit) return
    const trimmed = displayName.trim()
    if (trimmed.length < 2) {
      setNameError('Firm name must be at least 2 characters.')
      return
    }
    setNameError(undefined)
    setFormError(undefined)
    setSuccess(null)
    setSaving(true)
    try {
      await updateFirmSettings({
        firmId: activeFirm.id,
        displayName: trimmed,
        timezone,
        locale: locale as FirmLocale,
      })
      await refresh()
      setSuccess('Firm profile saved.')
    } catch (error) {
      setFormError(
        workspaceErrorMessage(error, 'We could not save firm settings. Please try again.'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card id="firm-profile" className="scroll-mt-24">
      <CardHeader>
        <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
          <Building2 className="size-5 text-brand-blue" aria-hidden="true" />
          Firm profile
        </h2>
        <CardDescription>
          {canEdit
            ? 'Core workspace identity used across the firm.'
            : 'Only firm owners and admins can edit the firm profile.'}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <p
              role="alert"
              className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
            >
              {formError}
            </p>
          ) : null}
          {success ? (
            <p
              role="status"
              className="rounded-lg border border-state-success/25 bg-state-success-tint px-3 py-2 text-sm text-state-success"
            >
              {success}
            </p>
          ) : null}

          <FormField id="settings-firm-name" label="Firm name" error={nameError} required>
            <Input
              id="settings-firm-name"
              value={displayName}
              disabled={!canEdit}
              onChange={(event) => {
                setDisplayName(event.target.value)
                if (nameError) setNameError(undefined)
              }}
              aria-invalid={nameError ? true : undefined}
            />
          </FormField>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="settings-timezone" label="Firm timezone" required>
              <select
                id="settings-timezone"
                value={timezone}
                disabled={!canEdit}
                onChange={(event) => setTimezone(event.target.value)}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
              >
                {timezones.map((zone) => (
                  <option key={zone} value={zone}>
                    {formatTimeZoneLabel(zone)} ({zone})
                  </option>
                ))}
              </select>
            </FormField>

            <FormField
              id="settings-locale"
              label="Regional format"
              hint="Used for date and number formatting."
              required
            >
              <select
                id="settings-locale"
                value={locale}
                disabled={!canEdit}
                onChange={(event) => setLocale(event.target.value)}
                className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
              >
                {FIRM_LOCALE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          {canEdit ? (
            <Button type="submit" className="h-10" disabled={saving}>
              {saving ? 'Saving…' : 'Save firm profile'}
            </Button>
          ) : null}
        </form>

        <dl className="grid gap-3 border-t border-border pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <dt className="text-xs text-text-muted">Workspace reference</dt>
            <dd className="mt-0.5 truncate font-medium text-brand-navy">
              {activeFirm.slug || activeFirm.id}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-muted">Status</dt>
            <dd className="mt-0.5 font-medium text-state-success">Active</dd>
          </div>
          <div>
            <dt className="text-xs text-text-muted">Your role</dt>
            <dd className="mt-0.5 font-medium text-brand-navy">
              {FIRM_ROLE_LABELS[activeRole as FirmRole] ?? activeRole}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-text-muted">Created</dt>
            <dd className="mt-0.5 font-medium text-brand-navy">
              {formatDateOnly(activeFirm.createdAt)}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )
}
