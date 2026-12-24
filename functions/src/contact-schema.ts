import { z } from 'zod'

/**
 * Server-side copy of the public contact-form contract. Mirrors
 * `packages/shared/src/schemas/contact.ts` — a cross-check test in the root
 * suite enforces that both definitions accept/reject identical fixtures.
 */
export const CONTACT_ENQUIRY_TYPES = [
  'general',
  'product',
  'support',
  'custom-requirements',
] as const

export const contactEnquirySchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(120, 'Name must be 120 characters or fewer.'),
  workEmail: z
    .string()
    .trim()
    .min(1, 'Enter your work email.')
    .max(254, 'Email must be 254 characters or fewer.')
    .email('Enter a valid email address.'),
  firmName: z.string().trim().max(160, 'Firm name must be 160 characters or fewer.').default(''),
  enquiryType: z.enum(CONTACT_ENQUIRY_TYPES),
  message: z
    .string()
    .trim()
    .min(10, 'Tell us a little more (at least 10 characters).')
    .max(4000, 'Message must be 4,000 characters or fewer.'),
  websiteUrl: z
    .string()
    .trim()
    .max(300, 'Website URL is too long.')
    .refine(
      (value) => value === '' || /^https?:\/\/[^\s]+$/i.test(value),
      'Enter a valid URL starting with http:// or https://.',
    )
    .default(''),
  hp: z.string().max(0, 'Invalid submission.').default(''),
})

export type ContactEnquiryData = z.output<typeof contactEnquirySchema>
