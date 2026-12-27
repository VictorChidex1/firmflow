export const CLIENT_STATUSES = ['onboarding', 'active', 'paused', 'former', 'archived'] as const
export const CLIENT_TYPES = ['individual', 'business', 'other'] as const
export const ONBOARDING_STATUSES = [
  'not_started',
  'in_progress',
  'blocked',
  'paused',
  'completed',
  'cancelled',
] as const
export const ONBOARDING_STEP_STATUSES = [
  'not_started',
  'in_progress',
  'blocked',
  'completed',
  'waived',
] as const
