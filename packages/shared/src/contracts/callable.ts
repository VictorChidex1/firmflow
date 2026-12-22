import { z } from 'zod'

import type { AppErrorCode } from '../constants/error-codes'
import { appErrorCodeSchema } from '../schemas/domain'

/**
 * Stable response envelope for authenticated callable Cloud Functions.
 * Functions return only fields the client needs and never raw internal errors.
 */
export interface CallableError {
  code: AppErrorCode
  /** Safe, human-readable message explaining the next action. */
  message: string
  /** Optional, non-sensitive field-level details (e.g. validation issues). */
  details?: Record<string, unknown>
}

export interface CallableSuccess<T> {
  ok: true
  data: T
}

export interface CallableFailure {
  ok: false
  error: CallableError
}

export type CallableResult<T> = CallableSuccess<T> | CallableFailure

export const callableErrorSchema: z.ZodType<CallableError> = z.object({
  code: appErrorCodeSchema,
  message: z.string().min(1),
  details: z.record(z.string(), z.unknown()).optional(),
})
