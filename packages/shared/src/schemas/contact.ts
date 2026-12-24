import { z } from 'zod'

/**
 * Public contact-form contract shared by the website form and the
 * `submitContactEnquiry` callable. Keep in sync with
 * `functions/src/contact-schema.ts` (a cross-check test enforces drift safety).
 */
export const CONTACT_ENQUIRY_TYPES = [
  'general',
  'product',
  'support',
  'custom-requirements',
] as const

export type ContactEnquiryType = (typeof CONTACT_ENQUIRY_TYPES)[number]

export const CONTACT_ENQUIRY_TYPE_LABELS: Record<ContactEnquiryType, string> = {
  general: 'General enquiry',
  product: 'Product question',
  support: 'Support request',
  'custom-requirements': 'Custom requirements',
}

export const CONTACT_ENQUIRY_LIMITS = {
  name: 120,
  email: 254,
  firmName: 160,
  messageMin: 10,
  messageMax: 4000,
  websiteUrl: 300,
} as const

export const contactEnquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(CONTACT_ENQUIRY_LIMITS.name, 'Name must be 120 characters or fewer.'),
  workEmail: z
    .string()
    .trim()
    .min(1, 'Enter your work email.')
    .max(CONTACT_ENQUIRY_LIMITS.email, 'Email must be 254 characters or fewer.')
    .email('Enter a valid email address.'),
  firmName: z
    .string()
    .trim()
    .max(CONTACT_ENQUIRY_LIMITS.firmName, 'Firm name must be 160 characters or fewer.')
    .default(''),
  enquiryType: z.enum(CONTACT_ENQUIRY_TYPES),
  message: z
    .string()
    .trim()
    .min(CONTACT_ENQUIRY_LIMITS.messageMin, 'Tell us a little more (at least 10 characters).')
    .max(CONTACT_ENQUIRY_LIMITS.messageMax, 'Message must be 4,000 characters or fewer.'),
  websiteUrl: z
    .string()
    .trim()
    .max(CONTACT_ENQUIRY_LIMITS.websiteUrl, 'Website URL is too long.')
    .refine(
      (value) => value === '' || /^https?:\/\/[^\s]+$/i.test(value),
      'Enter a valid URL starting with http:// or https://.',
    )
    .default(''),
  /** Honeypot field — must stay empty. Hidden from users; bots tend to fill it. */
  hp: z.string().max(0, 'Invalid submission.').default(''),
})

export type ContactEnquiryPayload = z.input<typeof contactEnquirySchema>
export type ContactEnquiryData = z.output<typeof contactEnquirySchema>
