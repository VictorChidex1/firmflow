/**
 * Stable, safe error codes for user-facing errors and structured logs
 * (Projectoverview.md §15). Never put raw internal error strings in these codes.
 */
export const APP_ERROR_CODES = [
  'unauthenticated',
  'email_not_verified',
  'firm_not_found',
  'firm_suspended',
  'membership_missing',
  'role_insufficient',
  'invalid_argument',
  'failed_precondition',
  'not_found',
  'already_exists',
  'conflict',
  'permission_denied',
  'unavailable',
  'deadline_exceeded',
  'resource_exhausted',
  'internal',
  'not_implemented',
] as const
export type AppErrorCode = (typeof APP_ERROR_CODES)[number]
