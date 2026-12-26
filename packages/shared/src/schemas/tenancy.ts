import { z } from 'zod'

/**
 * Shared firm/tenancy contracts. Keep in sync with
 * `functions/src/tenancy-schema.ts` (a root drift test enforces parity).
 */
export const FIRM_STATUSES = ['active', 'suspended', 'deletion_pending', 'archived'] as const
export type FirmStatus = (typeof FIRM_STATUSES)[number]

export const FIRM_MEMBER_STATUSES = ['active', 'suspended', 'removed'] as const
export type FirmMemberStatus = (typeof FIRM_MEMBER_STATUSES)[number]

/** Roles that may be assigned through invitations or role changes (owner is transfer-only). */
export const ASSIGNABLE_FIRM_ROLES = ['admin', 'manager', 'staff'] as const
export type AssignableFirmRole = (typeof ASSIGNABLE_FIRM_ROLES)[number]

export const SUPPORTED_FIRM_LOCALES = ['en-US', 'en-GB', 'en-CA', 'en-AU'] as const
export type FirmLocale = (typeof SUPPORTED_FIRM_LOCALES)[number]

export const INVITATION_TTL_DAYS = 7

export interface FirmContact {
  email: string
  phone: string
  website: string
  addressLine1: string
  addressLine2: string
  city: string
  region: string
  postalCode: string
  country: string
}

export const EMPTY_FIRM_CONTACT: FirmContact = {
  email: '',
  phone: '',
  website: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  region: '',
  postalCode: '',
  country: '',
}

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format()
    return true
  } catch {
    return false
  }
}

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const websitePattern = /^https?:\/\/[^\s]+$/i
const phonePattern = /^[+0-9()\-.\s]{5,30}$/

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter an email address.')
  .max(254, 'Email must be 254 characters or fewer.')
  .email('Enter a valid email address.')

export const firmContactSchema = z.object({
  email: z
    .string()
    .trim()
    .max(254, 'Contact email must be 254 characters or fewer.')
    .refine((value) => value === '' || emailPattern.test(value), 'Enter a valid contact email.')
    .default(''),
  phone: z
    .string()
    .trim()
    .max(30, 'Phone number must be 30 characters or fewer.')
    .refine((value) => value === '' || phonePattern.test(value), 'Enter a valid phone number.')
    .default(''),
  website: z
    .string()
    .trim()
    .max(300, 'Website URL must be 300 characters or fewer.')
    .refine(
      (value) => value === '' || websitePattern.test(value),
      'Enter a valid URL starting with http:// or https://.',
    )
    .default(''),
  addressLine1: z
    .string()
    .trim()
    .max(160, 'Address line 1 must be 160 characters or fewer.')
    .default(''),
  addressLine2: z
    .string()
    .trim()
    .max(160, 'Address line 2 must be 160 characters or fewer.')
    .default(''),
  city: z.string().trim().max(80, 'City must be 80 characters or fewer.').default(''),
  region: z.string().trim().max(80, 'State or region must be 80 characters or fewer.').default(''),
  postalCode: z.string().trim().max(24, 'Postal code must be 24 characters or fewer.').default(''),
  country: z.string().trim().max(80, 'Country must be 80 characters or fewer.').default(''),
})

export const ensureUserProfileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(1, 'Enter your name.')
    .max(80, 'Name must be 80 characters or fewer.')
    .optional(),
})

export const createFirmSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Firm name must be at least 2 characters.')
    .max(80, 'Firm name must be 80 characters or fewer.'),
  timezone: z
    .string()
    .trim()
    .min(1, 'Choose a timezone.')
    .max(64, 'Timezone is too long.')
    .refine(isValidTimeZone, 'Choose a valid timezone.'),
  locale: z.enum(SUPPORTED_FIRM_LOCALES).default('en-US'),
})

const firmIdSchema = z.string().trim().min(1).max(128)
const firmNameSchema = createFirmSchema.shape.displayName
const timeZoneSchema = createFirmSchema.shape.timezone
const localeSchema = createFirmSchema.shape.locale

export const updateFirmSettingsSchema = z
  .object({
    firmId: firmIdSchema,
    displayName: firmNameSchema.optional(),
    timezone: timeZoneSchema.optional(),
    locale: localeSchema.optional(),
    contact: firmContactSchema.optional(),
  })
  .refine(
    (value) =>
      value.displayName !== undefined ||
      value.timezone !== undefined ||
      value.locale !== undefined ||
      value.contact !== undefined,
    { message: 'Provide at least one setting to update.' },
  )

export const listFirmTeamSchema = z.object({ firmId: firmIdSchema })

export const inviteMemberSchema = z.object({
  firmId: firmIdSchema,
  email: emailSchema,
  role: z.enum(ASSIGNABLE_FIRM_ROLES),
})

export const invitationTokenSchema = z.object({
  token: z
    .string()
    .trim()
    .min(16, 'Invalid invitation token.')
    .max(200, 'Invalid invitation token.')
    .regex(/^[A-Za-z0-9_-]+$/, 'Invalid invitation token.'),
})

export const invitationIdSchema = z.object({
  firmId: firmIdSchema,
  invitationId: z.string().trim().min(1).max(128),
})

export const memberUidSchema = z.object({
  firmId: firmIdSchema,
  memberUid: z.string().trim().min(1).max(128),
})

export const leaveFirmSchema = z.object({ firmId: firmIdSchema })

export const listFirmAuditEventsSchema = z.object({
  firmId: firmIdSchema,
  limit: z.number().int().min(1).max(25).optional(),
})

export const updateMemberRoleSchema = z.object({
  firmId: firmIdSchema,
  memberUid: z.string().trim().min(1).max(128),
  role: z.enum(ASSIGNABLE_FIRM_ROLES),
})

export const transferOwnershipSchema = z.object({
  firmId: firmIdSchema,
  memberUid: z.string().trim().min(1).max(128),
})

export type EnsureUserProfileInput = z.input<typeof ensureUserProfileSchema>
export type CreateFirmInput = z.input<typeof createFirmSchema>
export type UpdateFirmSettingsInput = z.input<typeof updateFirmSettingsSchema>
export type InviteMemberInput = z.input<typeof inviteMemberSchema>
export type UpdateMemberRoleInput = z.input<typeof updateMemberRoleSchema>
export type FirmContactInput = z.input<typeof firmContactSchema>
