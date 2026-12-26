import type { FirmContact } from '@firmflow/shared'
import { Contact } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { updateFirmSettings, workspaceErrorMessage } from '@/lib/workspace/workspaceService'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const WEBSITE_PATTERN = /^https?:\/\/[^\s]+$/i
const PHONE_PATTERN = /^[+0-9()\-.\s]{5,30}$/

type ContactErrors = Partial<Record<keyof FirmContact, string>>

interface FirmContactSettingsProps {
  canEdit: boolean
}

/** Firm contact details (business email, phone, website, address). */
export function FirmContactSettings({ canEdit }: FirmContactSettingsProps) {
  const { activeFirm, refresh } = useWorkspace()
  const [contact, setContact] = useState<FirmContact>(() => ({
    ...(activeFirm?.contact ?? {
      email: '',
      phone: '',
      website: '',
      addressLine1: '',
      addressLine2: '',
      city: '',
      region: '',
      postalCode: '',
      country: '',
    }),
  }))
  const [errors, setErrors] = useState<ContactErrors>({})
  const [formError, setFormError] = useState<string | undefined>()
  const [success, setSuccess] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  if (!activeFirm) return null

  function updateField(field: keyof FirmContact, value: string) {
    setContact((current) => ({ ...current, [field]: value }))
    if (errors[field]) setErrors((current) => ({ ...current, [field]: undefined }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!activeFirm || saving || !canEdit) return
    const nextErrors: ContactErrors = {}
    if (contact.email.trim() && !EMAIL_PATTERN.test(contact.email.trim())) {
      nextErrors.email = 'Enter a valid contact email.'
    }
    if (contact.phone.trim() && !PHONE_PATTERN.test(contact.phone.trim())) {
      nextErrors.phone = 'Enter a valid phone number.'
    }
    if (contact.website.trim() && !WEBSITE_PATTERN.test(contact.website.trim())) {
      nextErrors.website = 'Enter a valid URL starting with http:// or https://.'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length > 0) return

    setFormError(undefined)
    setSuccess(null)
    setSaving(true)
    try {
      await updateFirmSettings({ firmId: activeFirm.id, contact })
      await refresh()
      setSuccess('Contact details saved.')
    } catch (error) {
      setFormError(
        workspaceErrorMessage(error, 'We could not save contact details. Please try again.'),
      )
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card id="contact-details" className="scroll-mt-24">
      <CardHeader>
        <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
          <Contact className="size-5 text-brand-blue" aria-hidden="true" />
          Contact details
        </h2>
        <CardDescription>
          {canEdit
            ? 'Business contact information for your firm. All fields are optional.'
            : 'Only firm owners and admins can edit contact details.'}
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

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id="contact-email" label="Business email" error={errors.email}>
              <Input
                id="contact-email"
                type="email"
                value={contact.email}
                disabled={!canEdit}
                onChange={(event) => updateField('email', event.target.value)}
                placeholder="hello@yourfirm.com"
                aria-invalid={errors.email ? true : undefined}
              />
            </FormField>
            <FormField id="contact-phone" label="Phone" error={errors.phone}>
              <Input
                id="contact-phone"
                type="tel"
                value={contact.phone}
                disabled={!canEdit}
                onChange={(event) => updateField('phone', event.target.value)}
                placeholder="+1 555 010 1000"
                aria-invalid={errors.phone ? true : undefined}
              />
            </FormField>
            <FormField
              id="contact-website"
              label="Website"
              error={errors.website}
              className="sm:col-span-2"
            >
              <Input
                id="contact-website"
                type="url"
                value={contact.website}
                disabled={!canEdit}
                onChange={(event) => updateField('website', event.target.value)}
                placeholder="https://yourfirm.com"
                aria-invalid={errors.website ? true : undefined}
              />
            </FormField>
          </div>

          <div className="space-y-4 border-t border-border pt-4">
            <p className="text-sm font-medium text-brand-navy">Business address</p>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField id="contact-address-1" label="Address line 1" className="sm:col-span-2">
                <Input
                  id="contact-address-1"
                  value={contact.addressLine1}
                  disabled={!canEdit}
                  onChange={(event) => updateField('addressLine1', event.target.value)}
                  placeholder="Street address"
                />
              </FormField>
              <FormField
                id="contact-address-2"
                label="Address line 2 (optional)"
                className="sm:col-span-2"
              >
                <Input
                  id="contact-address-2"
                  value={contact.addressLine2}
                  disabled={!canEdit}
                  onChange={(event) => updateField('addressLine2', event.target.value)}
                  placeholder="Suite, floor, unit"
                />
              </FormField>
              <FormField id="contact-city" label="City">
                <Input
                  id="contact-city"
                  value={contact.city}
                  disabled={!canEdit}
                  onChange={(event) => updateField('city', event.target.value)}
                />
              </FormField>
              <FormField id="contact-region" label="State / region">
                <Input
                  id="contact-region"
                  value={contact.region}
                  disabled={!canEdit}
                  onChange={(event) => updateField('region', event.target.value)}
                />
              </FormField>
              <FormField id="contact-postal" label="Postal code">
                <Input
                  id="contact-postal"
                  value={contact.postalCode}
                  disabled={!canEdit}
                  onChange={(event) => updateField('postalCode', event.target.value)}
                />
              </FormField>
              <FormField id="contact-country" label="Country">
                <Input
                  id="contact-country"
                  value={contact.country}
                  disabled={!canEdit}
                  onChange={(event) => updateField('country', event.target.value)}
                />
              </FormField>
            </div>
          </div>

          {canEdit ? (
            <Button type="submit" className="h-10" disabled={saving}>
              {saving ? 'Saving…' : 'Save contact details'}
            </Button>
          ) : null}
        </form>
      </CardContent>
    </Card>
  )
}
