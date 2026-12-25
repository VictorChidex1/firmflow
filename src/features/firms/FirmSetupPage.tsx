import { Building2 } from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { usePlatformAdmin } from '@/lib/auth/platformAdminContext'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { defaultTimeZone, formatTimeZoneLabel, getTimeZoneOptions } from '@/lib/workspace/timezones'
import { createFirm, workspaceErrorMessage } from '@/lib/workspace/workspaceService'

import { AdminEnquiriesSection } from '../enquiries/AdminEnquiriesSection'

/** Firm onboarding shown at `/app` when a verified user has no active firm yet. */
export function FirmSetupPage() {
  const navigate = useNavigate()
  const { refresh } = useWorkspace()
  const { isAdmin } = usePlatformAdmin()
  const [displayName, setDisplayName] = useState('')
  const [timezone, setTimezone] = useState(() => defaultTimeZone())
  const [nameError, setNameError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | undefined>()
  const [submitting, setSubmitting] = useState(false)
  const timezones = useMemo(() => getTimeZoneOptions(timezone), [timezone])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    const trimmed = displayName.trim()
    if (trimmed.length < 2) {
      setNameError('Firm name must be at least 2 characters.')
      return
    }
    setNameError(undefined)
    setFormError(undefined)
    setSubmitting(true)
    try {
      const created = await createFirm({ displayName: trimmed, timezone })
      await refresh(created.firmId)
      navigate('/app', { replace: true })
    } catch (error) {
      setFormError(
        workspaceErrorMessage(error, 'We could not create your firm. Please try again shortly.'),
      )
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-8">
      <PageHeader
        title="Set up your firm"
        description="Create a firm workspace, or accept an invitation link from a firm administrator."
      />

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.85fr)]">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg text-brand-navy">
              <Building2 className="size-5 text-brand-blue" aria-hidden="true" />
              Create your firm
            </CardTitle>
            <CardDescription>
              You&apos;ll become the firm owner. You can invite your team after the workspace is
              created.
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

              <FormField id="firm-name" label="Firm name" error={nameError} required>
                <Input
                  id="firm-name"
                  value={displayName}
                  onChange={(event) => {
                    setDisplayName(event.target.value)
                    if (nameError) setNameError(undefined)
                  }}
                  placeholder="Northwind Accounting"
                  aria-invalid={nameError ? true : undefined}
                />
              </FormField>

              <FormField
                id="firm-timezone"
                label="Firm timezone"
                hint="Used for due dates and operational reporting."
                required
              >
                <select
                  id="firm-timezone"
                  value={timezone}
                  onChange={(event) => setTimezone(event.target.value)}
                  className="h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  {timezones.map((zone) => (
                    <option key={zone} value={zone}>
                      {formatTimeZoneLabel(zone)} ({zone})
                    </option>
                  ))}
                </select>
              </FormField>

              <Button type="submit" className="h-10" disabled={submitting}>
                {submitting ? 'Creating firm…' : 'Create firm workspace'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base text-brand-navy">Have an invitation?</CardTitle>
            <CardDescription>
              Open the invitation link a firm administrator shared with you. The link must be
              accepted while signed in with the invited email address.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 text-sm leading-relaxed text-text-secondary">
            <p>
              Invitations are one-time links and expire after 7 days. No invitation email is sent
              yet — administrators share the link directly from the Team page.
            </p>
          </CardContent>
        </Card>
      </div>

      {isAdmin ? <AdminEnquiriesSection /> : null}
    </div>
  )
}
