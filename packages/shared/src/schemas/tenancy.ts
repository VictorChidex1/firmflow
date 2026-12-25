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

export const INVITATION_TTL_DAYS = 7

export function isValidTimeZone(value: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: value }).format()
    return true
  } catch {
    return false
  }
}

const emailSchema = z
  .string()
  .trim()
  .min(1, 'Enter an email address.')
  .max(254, 'Email must be 254 characters or fewer.')
  .email('Enter a valid email address.')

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
})

const firmIdSchema = z.string().trim().min(1).max(128)

export const updateFirmSettingsSchema = createFirmSchema.extend({
  firmId: firmIdSchema,
})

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
