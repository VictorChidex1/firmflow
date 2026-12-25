import { FIRM_ROLE_LABELS, type FirmRole } from '@firmflow/shared'
import { Building2, Settings } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/feedback/EmptyState'
import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { formatTimeZoneLabel, getTimeZoneOptions } from '@/lib/workspace/timezones'
import { updateFirmSettings, workspaceErrorMessage } from '@/lib/workspace/workspaceService'

/** Active firm settings: editable by owner/admin, read-only for manager/staff. */
export function SettingsPage() {
  const { activeFirm, activeRole, profile, refresh } = useWorkspace()
  const [displayName, setDisplayName] = useState(activeFirm?.displayName ?? '')
  const [timezone, setTimezone] = useState(activeFirm?.timezone ?? 'UTC')
  const [nameError, setNameError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | undefined>()
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const timezones = useMemo(() => getTimeZoneOptions(timezone), [timezone])

  const accountCard = (
    <Card>
      <CardHeader>
        <CardTitle className="text-base text-brand-navy">Your account</CardTitle>
        <CardDescription>Profile details are managed through Firebase Auth.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="space-y-3 text-sm">
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Name</dt>
            <dd className="min-w-0 truncate font-medium text-brand-navy">
              {profile?.displayName || '—'}
            </dd>
          </div>
          <div className="flex justify-between gap-3">
            <dt className="text-text-muted">Email</dt>
            <dd className="min-w-0 truncate font-medium text-brand-navy">
              {profile?.email || '—'}
            </dd>
          </div>
        </dl>
      </CardContent>
    </Card>
  )

  if (!activeFirm) {
    return (
      <div className="space-y-6">
        <PageHeader title="Settings" description="Account details and workspace configuration." />
        <Card>
          <CardContent className="pt-6">
            <EmptyState
              icon={Building2}
              title="No firm selected"
              description="Create a firm or accept an invitation link to configure firm settings. Your account details are shown below."
              action={
                <Button asChild variant="outline" size="sm">
                  <Link to="/app">Set up your firm</Link>
                </Button>
              }
            />
          </CardContent>
        </Card>
        {accountCard}
      </div>
    )
  }

  const canEdit = activeRole === 'owner' || activeRole === 'admin'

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
      await updateFirmSettings({ firmId: activeFirm.id, displayName: trimmed, timezone })
      await refresh()
      setSuccess('Firm settings saved.')
    } catch (error) {
      setFormError(
        workspaceErrorMessage(error, 'We could not save firm settings. Please try again.'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Firm details, timezone, and your current workspace role."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-brand-navy">
              <Building2 className="size-5 text-brand-blue" aria-hidden="true" />
              Firm details
            </CardTitle>
            <CardDescription>
              {canEdit
                ? 'Update your firm name and operating timezone.'
                : 'Only firm owners and admins can change firm settings.'}
            </CardDescription>
          </CardHeader>
          <CardContent>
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

              {canEdit ? (
                <Button type="submit" className="h-10" disabled={saving}>
                  {saving ? 'Saving…' : 'Save firm settings'}
                </Button>
              ) : null}
            </form>
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base text-brand-navy">
                <Settings className="size-4 text-brand-blue" aria-hidden="true" />
                Workspace reference
              </CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3 text-sm">
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">Firm reference</dt>
                  <dd className="font-medium text-brand-navy">
                    {activeFirm.slug || activeFirm.id}
                  </dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">Status</dt>
                  <dd className="font-medium text-state-success">{activeFirm.status}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt className="text-text-muted">Your role</dt>
                  <dd className="font-medium text-brand-navy">
                    {FIRM_ROLE_LABELS[activeRole as FirmRole] ?? activeRole}
                  </dd>
                </div>
              </dl>
            </CardContent>
          </Card>

          {accountCard}
        </div>
      </div>
    </div>
  )
}
