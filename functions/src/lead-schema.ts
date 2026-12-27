import { z } from 'zod'

/**
 * Server-side lead contracts. Mirrors `packages/shared/src/constants/leads.ts`
 * and `packages/shared/src/schemas/leads.ts`; root tests enforce parity.
 */
export const LEAD_STATUSES = [
  'new',
  'contacted',
  'qualified',
  'proposal',
  'won',
  'lost',
  'disqualified',
] as const
export type LeadStatus = (typeof LEAD_STATUSES)[number]

export const CLOSED_LEAD_STATUSES = ['won', 'lost', 'disqualified'] as const

export function isLeadClosed(status: LeadStatus): boolean {
  return (CLOSED_LEAD_STATUSES as readonly string[]).includes(status)
}

export const LEAD_STATUS_TRANSITIONS: Record<LeadStatus, readonly LeadStatus[]> = {
  new: ['contacted', 'qualified', 'lost', 'disqualified'],
  contacted: ['qualified', 'proposal', 'lost', 'disqualified'],
  qualified: ['proposal', 'won', 'lost', 'disqualified'],
  proposal: ['won', 'lost', 'disqualified'],
  won: [],
  lost: [],
  disqualified: [],
}

export function canTransitionLeadStatus(from: LeadStatus, to: LeadStatus): boolean {
  return LEAD_STATUS_TRANSITIONS[from].includes(to)
}

export const LEAD_SOURCES = [
  'referral',
  'website',
  'email',
  'phone',
  'networking',
  'event',
  'social',
  'other',
] as const
export type LeadSource = (typeof LEAD_SOURCES)[number]

export const LEAD_NEXT_ACTION_FILTERS = ['overdue', 'today', 'upcoming', 'none'] as const
export const LEAD_ACTIVITY_TYPES = [
  'lead_created',
  'lead_updated',
  'lead_assigned',
  'lead_unassigned',
  'status_changed',
  'next_action_updated',
  'note_added',
  'lead_converted',
] as const

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^[+0-9()\-.\s]{5,40}$/

const firmIdSchema = z.string().trim().min(1).max(128)
const leadIdSchema = z.string().trim().min(1).max(128)

const displayNameSchema = z
  .string()
  .trim()
  .min(2, 'Enter a contact name (at least 2 characters).')
  .max(120, 'Contact name must be 120 characters or fewer.')
const companyNameSchema = z
  .string()
  .trim()
  .max(160, 'Company name must be 160 characters or fewer.')
const emailSchema = z
  .string()
  .trim()
  .max(254, 'Email must be 254 characters or fewer.')
  .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'Enter a valid email address.')
  .transform((value) => value.toLowerCase())
const phoneSchema = z
  .string()
  .trim()
  .max(40, 'Phone number must be 40 characters or fewer.')
  .refine((value) => value === '' || PHONE_PATTERN.test(value), 'Enter a valid phone number.')
const sourceSchema = z.enum(LEAD_SOURCES)
const sourceDetailSchema = z
  .string()
  .trim()
  .max(80, 'Source detail must be 80 characters or fewer.')
const serviceInterestSchema = z
  .string()
  .trim()
  .max(120, 'Service interest must be 120 characters or fewer.')
const notesSchema = z.string().trim().max(2000, 'Notes must be 2,000 characters or fewer.')
const nextFollowUpSchema = z
  .string()
  .trim()
  .max(40)
  .refine(
    (value) =>
      value === '' || (!Number.isNaN(Date.parse(value)) && /^\d{4}-\d{2}-\d{2}T/.test(value)),
    'Enter a valid date and time.',
  )
  .nullable()
const acknowledgedSchema = z.array(z.string().trim().min(1).max(128)).max(5)

export const createLeadSchema = z
  .object({
    firmId: firmIdSchema,
    displayName: displayNameSchema,
    companyName: companyNameSchema.default(''),
    email: emailSchema.default(''),
    phone: phoneSchema.default(''),
    source: sourceSchema,
    sourceDetail: sourceDetailSchema.default(''),
    serviceInterest: serviceInterestSchema.default(''),
    notes: notesSchema.default(''),
    nextFollowUpAt: nextFollowUpSchema.default(null),
    assignedTo: z.string().trim().min(1).max(128).nullable().optional(),
    acknowledgedDuplicateIds: acknowledgedSchema.default([]),
  })
  .refine((value) => value.email !== '' || value.phone !== '', {
    message: 'Enter an email address or phone number.',
    path: ['email'],
  })

export const updateLeadSchema = z
  .object({
    firmId: firmIdSchema,
    leadId: leadIdSchema,
    displayName: displayNameSchema.optional(),
    companyName: companyNameSchema.optional(),
    email: emailSchema.optional(),
    phone: phoneSchema.optional(),
    source: sourceSchema.optional(),
    sourceDetail: sourceDetailSchema.optional(),
    serviceInterest: serviceInterestSchema.optional(),
    notes: notesSchema.optional(),
    nextFollowUpAt: nextFollowUpSchema.optional(),
    acknowledgedDuplicateIds: acknowledgedSchema.optional(),
  })
  .refine(
    (value) =>
      value.displayName !== undefined ||
      value.companyName !== undefined ||
      value.email !== undefined ||
      value.phone !== undefined ||
      value.source !== undefined ||
      value.sourceDetail !== undefined ||
      value.serviceInterest !== undefined ||
      value.notes !== undefined ||
      value.nextFollowUpAt !== undefined,
    { message: 'Provide at least one field to update.' },
  )

export const assignLeadSchema = z.object({
  firmId: firmIdSchema,
  leadId: leadIdSchema,
  assignedTo: z.string().trim().min(1).max(128).nullable(),
})

export const changeLeadStatusSchema = z
  .object({
    firmId: firmIdSchema,
    leadId: leadIdSchema,
    status: z.enum(LEAD_STATUSES),
    closedReason: z
      .string()
      .trim()
      .max(500, 'Closed reason must be 500 characters or fewer.')
      .default(''),
  })
  .superRefine((value, context) => {
    if (value.status === 'lost' || value.status === 'disqualified') {
      if (value.closedReason.length < 3) {
        context.addIssue({
          code: 'custom',
          path: ['closedReason'],
          message: 'Explain why the lead is closed (at least 3 characters).',
        })
      }
    }
  })

export const addLeadActivitySchema = z.object({
  firmId: firmIdSchema,
  leadId: leadIdSchema,
  note: z
    .string()
    .trim()
    .min(1, 'Enter a note.')
    .max(2000, 'Note must be 2,000 characters or fewer.'),
})

export const findLeadDuplicatesSchema = z
  .object({
    firmId: firmIdSchema,
    displayName: z.string().trim().max(120).default(''),
    companyName: z.string().trim().max(160).default(''),
    email: z.string().trim().max(254).default(''),
    phone: z.string().trim().max(40).default(''),
    excludeLeadId: leadIdSchema.optional(),
  })
  .refine((value) => value.email !== '' || value.phone !== '', {
    message: 'Enter an email address or phone number.',
  })

export const listLeadsSchema = z
  .object({
    firmId: firmIdSchema,
    limit: z.number().int().min(1).max(50).optional(),
    cursor: z.string().trim().min(1).max(300).optional(),
    search: z.string().trim().min(1).max(120).optional(),
    status: z.enum(LEAD_STATUSES).optional(),
    assignedTo: z.union([z.literal('unassigned'), z.string().trim().min(1).max(128)]).optional(),
    source: z.enum(LEAD_SOURCES).optional(),
    nextAction: z.enum(LEAD_NEXT_ACTION_FILTERS).optional(),
  })
  .refine(
    (value) =>
      !value.nextAction || (!value.search && !value.status && !value.assignedTo && !value.source),
    { message: 'Follow-up filters cannot be combined with other filters.' },
  )

export const getLeadSchema = z.object({
  firmId: firmIdSchema,
  leadId: leadIdSchema,
})

export const listLeadActivitySchema = z.object({
  firmId: firmIdSchema,
  leadId: leadIdSchema,
  limit: z.number().int().min(1).max(50).optional(),
  cursor: z.string().trim().min(1).max(300).optional(),
})

export const getLeadSummarySchema = z.object({ firmId: firmIdSchema })
