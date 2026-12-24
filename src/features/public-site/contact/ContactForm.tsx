import {
  CONTACT_ENQUIRY_TYPES,
  CONTACT_ENQUIRY_TYPE_LABELS,
  contactEnquirySchema,
  type ContactEnquiryData,
  type ContactEnquiryType,
} from '@firmflow/shared'
import { CircleCheck, Loader2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { FormField } from '@/components/forms/FormField'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'

import { mapContactError, submitContactEnquiry } from './contactService'

interface FormValues {
  name: string
  workEmail: string
  firmName: string
  enquiryType: ContactEnquiryType
  message: string
  websiteUrl: string
  hp: string
}

const INITIAL_VALUES: FormValues = {
  name: '',
  workEmail: '',
  firmName: '',
  enquiryType: 'general',
  message: '',
  websiteUrl: '',
  hp: '',
}

type FieldName = 'name' | 'workEmail' | 'firmName' | 'enquiryType' | 'message' | 'websiteUrl'
type FieldErrors = Partial<Record<FieldName, string>>

const FIELD_IDS: Record<FieldName, string> = {
  name: 'contact-name',
  workEmail: 'contact-email',
  firmName: 'contact-firm',
  enquiryType: 'contact-type',
  message: 'contact-message',
  websiteUrl: 'contact-website',
}

function validate(values: FormValues): { data?: ContactEnquiryData; errors: FieldErrors } {
  const parsed = contactEnquirySchema.safeParse(values)
  if (parsed.success) return { data: parsed.data, errors: {} }

  const errors: FieldErrors = {}
  for (const issue of parsed.error.issues) {
    const key = issue.path[0]
    if (typeof key === 'string' && key !== 'hp' && !(key in errors)) {
      errors[key as FieldName] = issue.message
    }
  }
  return { errors }
}

/**
 * Public contact form. Validates with the shared Zod contract, prevents
 * duplicate submissions, preserves input on failure, and only reports success
 * after the Cloud Function confirms the message was stored (no email is sent).
 */
export function ContactForm() {
  const [values, setValues] = useState<FormValues>(INITIAL_VALUES)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success'>('idle')

  function updateField<Key extends keyof FormValues>(key: Key, value: FormValues[Key]) {
    setValues((current) => ({ ...current, [key]: value }))
    if (key !== 'hp' && errors[key as FieldName]) {
      setErrors((current) => ({ ...current, [key]: undefined }))
    }
    if (formError) setFormError(null)
  }

  function handleBlur(field: FieldName) {
    const result = validate(values)
    setErrors((current) => ({ ...current, [field]: result.errors[field] }))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'submitting') return

    const result = validate(values)
    if (!result.data) {
      setErrors(result.errors)
      setFormError(null)
      const firstField = (Object.keys(result.errors) as FieldName[])[0]
      if (firstField) document.getElementById(FIELD_IDS[firstField])?.focus()
      return
    }

    setErrors({})
    setFormError(null)
    setStatus('submitting')
    try {
      await submitContactEnquiry(result.data)
      setStatus('success')
    } catch (error) {
      setFormError(mapContactError(error).message)
      setStatus('idle')
    }
  }

  if (status === 'success') {
    return (
      <Card>
        <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
          <div className="flex size-12 items-center justify-center rounded-full bg-state-success-tint text-state-success">
            <CircleCheck className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <h2 className="text-lg font-semibold text-brand-navy">Enquiry received</h2>
            <p className="mx-auto max-w-sm text-sm leading-relaxed text-text-secondary">
              Thank you — your message has been received and stored for review. No email
              confirmation is sent.
            </p>
          </div>
          <Button
            variant="outline"
            onClick={() => {
              setValues(INITIAL_VALUES)
              setErrors({})
              setFormError(null)
              setStatus('idle')
            }}
          >
            Send another message
          </Button>
        </CardContent>
      </Card>
    )
  }

  const submitting = status === 'submitting'

  return (
    <Card>
      <CardContent className="px-6 py-6 sm:px-8 sm:py-8">
        <form noValidate onSubmit={handleSubmit} className="space-y-4">
          {formError ? (
            <p
              role="alert"
              className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
            >
              {formError}
            </p>
          ) : null}

          {/* Honeypot: hidden from users and assistive tech; bots may fill it. */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-hp">Leave this field empty</label>
            <input
              id="contact-hp"
              name="hp"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={values.hp}
              onChange={(event) => updateField('hp', event.target.value)}
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <FormField id={FIELD_IDS.name} label="Name" error={errors.name} required>
              <Input
                id={FIELD_IDS.name}
                name="name"
                autoComplete="name"
                value={values.name}
                onChange={(event) => updateField('name', event.target.value)}
                onBlur={() => handleBlur('name')}
                aria-invalid={errors.name ? true : undefined}
                placeholder="Your full name"
              />
            </FormField>

            <FormField
              id={FIELD_IDS.workEmail}
              label="Work email"
              error={errors.workEmail}
              required
            >
              <Input
                id={FIELD_IDS.workEmail}
                name="workEmail"
                type="email"
                inputMode="email"
                autoComplete="email"
                value={values.workEmail}
                onChange={(event) => updateField('workEmail', event.target.value)}
                onBlur={() => handleBlur('workEmail')}
                aria-invalid={errors.workEmail ? true : undefined}
                placeholder="you@yourfirm.com"
              />
            </FormField>

            <FormField id={FIELD_IDS.firmName} label="Firm or company" error={errors.firmName}>
              <Input
                id={FIELD_IDS.firmName}
                name="firmName"
                autoComplete="organization"
                value={values.firmName}
                onChange={(event) => updateField('firmName', event.target.value)}
                onBlur={() => handleBlur('firmName')}
                aria-invalid={errors.firmName ? true : undefined}
                placeholder="Optional"
              />
            </FormField>

            <FormField
              id={FIELD_IDS.enquiryType}
              label="Enquiry type"
              error={errors.enquiryType}
              required
            >
              <select
                id={FIELD_IDS.enquiryType}
                name="enquiryType"
                value={values.enquiryType}
                onChange={(event) =>
                  updateField('enquiryType', event.target.value as ContactEnquiryType)
                }
                onBlur={() => handleBlur('enquiryType')}
                aria-invalid={errors.enquiryType ? true : undefined}
                className="h-9 w-full rounded-sm border border-input bg-transparent px-3 py-1 text-sm shadow-xs transition-[color,box-shadow] outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                {CONTACT_ENQUIRY_TYPES.map((type) => (
                  <option key={type} value={type}>
                    {CONTACT_ENQUIRY_TYPE_LABELS[type]}
                  </option>
                ))}
              </select>
            </FormField>
          </div>

          <FormField id={FIELD_IDS.message} label="Message" error={errors.message} required>
            <Textarea
              id={FIELD_IDS.message}
              name="message"
              rows={6}
              value={values.message}
              onChange={(event) => updateField('message', event.target.value)}
              onBlur={() => handleBlur('message')}
              aria-invalid={errors.message ? true : undefined}
              placeholder="Tell us what you'd like to know or discuss."
            />
          </FormField>

          <FormField
            id={FIELD_IDS.websiteUrl}
            label="Website"
            hint="Optional — only if you'd like us to see your firm's website."
            error={errors.websiteUrl}
          >
            <Input
              id={FIELD_IDS.websiteUrl}
              name="websiteUrl"
              type="url"
              inputMode="url"
              value={values.websiteUrl}
              onChange={(event) => updateField('websiteUrl', event.target.value)}
              onBlur={() => handleBlur('websiteUrl')}
              aria-invalid={errors.websiteUrl ? true : undefined}
              placeholder="https://"
            />
          </FormField>

          <p className="text-xs leading-relaxed text-text-muted">
            Please do not include confidential client information, tax identifiers or financial
            records in this form.
          </p>

          <Button type="submit" size="lg" className="h-11 w-full sm:w-auto" disabled={submitting}>
            {submitting ? (
              <>
                <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                Sending…
              </>
            ) : (
              'Send message'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
