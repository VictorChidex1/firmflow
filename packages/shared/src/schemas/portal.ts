import { z } from 'zod'

export const PORTAL_MAX_UPLOAD_BYTES = 5 * 1024 * 1024

export const PORTAL_ALLOWED_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const optionalDateTimeSchema = z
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
const fileNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(180)
  .refine((value) => !/[\\/]/.test(value), 'File name cannot include path separators.')

export const portalTokenSchema = z.object({
  token: z.string().trim().min(20).max(256),
})

export const clientPortalInviteSchema = z.object({ firmId, clientId: id })
export const clientPortalInviteIdSchema = z.object({ firmId, invitationId: id })
export const clientPortalGrantSchema = z.object({ firmId, uid: id })
export const clientPortalAdminStateSchema = z.object({ firmId, clientId: id })
export const getClientPortalContextSchema = z.object({})

export const submitClientPortalStepSchema = z.object({
  firmId,
  clientId: id,
  stepId: id,
  response: z
    .string()
    .trim()
    .min(1, 'Enter a response before submitting.')
    .max(2000, 'Response must be 2,000 characters or fewer.'),
})

export const createClientDocumentRequestSchema = z.object({
  firmId,
  clientId: id,
  title: z.string().trim().min(2, 'Request title must be at least 2 characters.').max(120),
  instructions: z
    .string()
    .trim()
    .max(1000, 'Instructions must be 1,000 characters or fewer.')
    .default(''),
  dueAt: optionalDateTimeSchema.default(null),
})

export const cancelClientDocumentRequestSchema = z.object({
  firmId,
  clientId: id,
  requestId: id,
})

export const prepareClientPortalUploadSchema = z.object({
  firmId,
  clientId: id,
  requestId: id,
  fileName: fileNameSchema,
  contentType: z.enum(PORTAL_ALLOWED_MIME_TYPES),
  size: z.number().int().min(1).max(PORTAL_MAX_UPLOAD_BYTES),
})

export const submitClientPortalDocumentSchema = z.object({
  firmId,
  clientId: id,
  requestId: id,
  submissionId: id,
  fileName: fileNameSchema,
  contentType: z.enum(PORTAL_ALLOWED_MIME_TYPES),
  size: z.number().int().min(1).max(PORTAL_MAX_UPLOAD_BYTES),
})

export const reviewClientPortalDocumentSchema = z
  .object({
    firmId,
    clientId: id,
    requestId: id,
    submissionId: id,
    decision: z.enum(['accepted', 'needs_attention']),
    note: z.string().trim().max(500).default(''),
  })
  .superRefine((value, context) => {
    if (value.decision === 'needs_attention' && value.note.length < 3) {
      context.addIssue({
        code: 'custom',
        path: ['note'],
        message: 'Explain what the client needs to fix (at least 3 characters).',
      })
    }
  })

export const clientPortalEmailSchema = z
  .string()
  .trim()
  .max(254)
  .refine((value) => EMAIL_PATTERN.test(value), 'Enter a valid email address.')

export type ClientPortalInviteInput = z.input<typeof clientPortalInviteSchema>
export type ClientDocumentRequestInput = z.input<typeof createClientDocumentRequestSchema>
