import { z } from 'zod'

import {
  CLIENT_STATUSES,
  CLIENT_TYPES,
  ONBOARDING_STATUSES,
  ONBOARDING_STEP_STATUSES,
} from './client-status'

const clientStatusSchema = z.enum(CLIENT_STATUSES)
const clientTypeSchema = z.enum(CLIENT_TYPES)
const onboardingStatusSchema = z.enum(ONBOARDING_STATUSES)
const onboardingStepStatusSchema = z.enum(ONBOARDING_STEP_STATUSES)

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const dateTimeSchema = z
  .string()
  .trim()
  .max(40)
  .refine(
    (value) =>
      value === '' || (!Number.isNaN(Date.parse(value)) && /^\d{4}-\d{2}-\d{2}T/.test(value)),
    'Enter a valid date and time.',
  )
  .nullable()

const firmId = z.string().trim().min(1).max(128)
const id = z.string().trim().min(1).max(128)

export const templateStepSchema = z.object({
  title: z
    .string()
    .trim()
    .min(2, 'Step title must be at least 2 characters.')
    .max(120, 'Step title must be 120 characters or fewer.'),
  description: z
    .string()
    .trim()
    .max(500, 'Step description must be 500 characters or fewer.')
    .default(''),
  isRequired: z.boolean().default(true),
  clientVisible: z.boolean().default(false),
  clientActionRequired: z.boolean().default(false),
})

export const templateStepsSchema = z
  .array(templateStepSchema)
  .min(1, 'Add at least one onboarding step.')
  .max(20, 'A template can have at most 20 steps.')
  .refine((steps) => steps.some((step) => step.isRequired), {
    message: 'At least one step must be required.',
  })

export const createOnboardingTemplateSchema = z.object({
  firmId,
  name: z.string().trim().min(2, 'Template name must be at least 2 characters.').max(80),
  description: z.string().trim().max(500).default(''),
  steps: templateStepsSchema,
})

export const updateOnboardingTemplateSchema = z.object({
  firmId,
  templateId: id,
  name: z.string().trim().min(2).max(80).optional(),
  description: z.string().trim().max(500).optional(),
  steps: templateStepsSchema.optional(),
  status: z.enum(['active', 'archived']).optional(),
})

export const convertLeadSchema = z
  .object({
    firmId,
    leadId: id,
    templateId: id,
    idempotencyKey: z
      .string()
      .trim()
      .min(16, 'A valid idempotency key is required.')
      .max(128)
      .regex(/^[A-Za-z0-9_-]+$/, 'Invalid idempotency key.'),
    client: z.object({
      displayName: z.string().trim().min(2, 'Client name must be at least 2 characters.').max(160),
      clientType: clientTypeSchema,
      primaryContactName: z.string().trim().max(120).default(''),
      email: z
        .string()
        .trim()
        .max(254)
        .refine(
          (value) => value === '' || EMAIL_PATTERN.test(value),
          'Enter a valid email address.',
        )
        .transform((value) => value.toLowerCase()),
      phone: z.string().trim().max(40).default(''),
      relationshipOwnerUid: z.string().trim().min(1).max(128),
      serviceCategories: z.array(z.string().trim().min(1).max(60)).max(10).default([]),
      startDate: dateTimeSchema.default(null),
      internalNotes: z.string().trim().max(2000).default(''),
      targetCompletionAt: dateTimeSchema.default(null),
    }),
  })
  .refine((value) => value.client.email !== '' || value.client.phone !== '', {
    message: 'A client needs an email address or phone number.',
    path: ['client', 'email'],
  })

export const listClientsSchema = z.object({
  firmId,
  status: clientStatusSchema.optional(),
  assignedTo: z.union([z.literal('unassigned'), z.string().trim().min(1).max(128)]).optional(),
  search: z.string().trim().min(1).max(120).optional(),
  limit: z.number().int().min(1).max(50).optional(),
  cursor: z.string().trim().min(1).max(300).optional(),
})

export const getClientSchema = z.object({ firmId, clientId: id })

export const updateClientSchema = z
  .object({
    firmId,
    clientId: id,
    displayName: z.string().trim().min(2).max(160).optional(),
    clientType: clientTypeSchema.optional(),
    primaryContactName: z.string().trim().max(120).optional(),
    email: z
      .string()
      .trim()
      .max(254)
      .refine((value) => value === '' || EMAIL_PATTERN.test(value), 'Enter a valid email address.')
      .transform((value) => value.toLowerCase())
      .optional(),
    phone: z.string().trim().max(40).optional(),
    relationshipOwnerUid: z.string().trim().min(1).max(128).optional(),
    serviceCategories: z.array(z.string().trim().min(1).max(60)).max(10).optional(),
    startDate: dateTimeSchema.optional(),
    internalNotes: z.string().trim().max(2000).optional(),
  })
  .refine(
    (value) =>
      value.displayName !== undefined ||
      value.clientType !== undefined ||
      value.primaryContactName !== undefined ||
      value.email !== undefined ||
      value.phone !== undefined ||
      value.relationshipOwnerUid !== undefined ||
      value.serviceCategories !== undefined ||
      value.startDate !== undefined ||
      value.internalNotes !== undefined,
    { message: 'Provide at least one field to update.' },
  )

export const listOnboardingsSchema = z.object({
  firmId,
  status: onboardingStatusSchema.optional(),
  limit: z.number().int().min(1).max(50).optional(),
  cursor: z.string().trim().min(1).max(300).optional(),
})

export const updateOnboardingStepSchema = z
  .object({
    firmId,
    onboardingId: id,
    stepId: id,
    assignedTo: z.string().trim().min(1).max(128).nullable().optional(),
    dueAt: dateTimeSchema.optional(),
    clientVisible: z.boolean().optional(),
    clientActionRequired: z.boolean().optional(),
  })
  .refine(
    (value) =>
      value.assignedTo !== undefined ||
      value.dueAt !== undefined ||
      value.clientVisible !== undefined ||
      value.clientActionRequired !== undefined,
    {
      message: 'Provide an assignee, due date, or client portal setting to update.',
    },
  )

export const setOnboardingStepStatusSchema = z
  .object({
    firmId,
    onboardingId: id,
    stepId: id,
    status: onboardingStepStatusSchema,
    reason: z.string().trim().max(500).default(''),
  })
  .superRefine((value, context) => {
    if (value.status === 'blocked' && value.reason.length < 3) {
      context.addIssue({
        code: 'custom',
        path: ['reason'],
        message: 'Explain why the step is blocked (at least 3 characters).',
      })
    }
    if (value.status === 'waived' && value.reason.length < 3) {
      context.addIssue({
        code: 'custom',
        path: ['reason'],
        message: 'Explain why the step is waived (at least 3 characters).',
      })
    }
  })

const onboardingReasonSchema = z.object({
  firmId,
  onboardingId: id,
  reason: z.string().trim().min(3, 'Enter a reason (at least 3 characters).').max(500),
})

export const pauseOnboardingSchema = onboardingReasonSchema
export const cancelOnboardingSchema = onboardingReasonSchema
export const resumeOnboardingSchema = z.object({
  firmId,
  onboardingId: id,
  reason: z.string().trim().max(500).default(''),
})

export type ConvertLeadInput = z.input<typeof convertLeadSchema>
export type TemplateStepInput = z.input<typeof templateStepSchema>
