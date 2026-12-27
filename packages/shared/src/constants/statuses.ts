/**
 * Workflow status vocabulary shared between the React app and Cloud Functions.
 * Values mirror Projectoverview.md §5 and §9. Status sets are contracts, not
 * permission grants — authorization lives in Security Rules and Functions.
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

export const CLIENT_STATUSES = ['onboarding', 'active', 'paused', 'former', 'archived'] as const
export type ClientStatus = (typeof CLIENT_STATUSES)[number]

export const CLIENT_TYPES = ['individual', 'business', 'other'] as const
export type ClientType = (typeof CLIENT_TYPES)[number]

export const ONBOARDING_STATUSES = [
  'not_started',
  'in_progress',
  'blocked',
  'paused',
  'completed',
  'cancelled',
] as const
export type OnboardingStatus = (typeof ONBOARDING_STATUSES)[number]

export const ONBOARDING_STEP_STATUSES = [
  'not_started',
  'in_progress',
  'blocked',
  'completed',
  'waived',
] as const
export type OnboardingStepStatus = (typeof ONBOARDING_STEP_STATUSES)[number]

export const TASK_STATUSES = ['open', 'in_progress', 'blocked', 'completed', 'cancelled'] as const
export type TaskStatus = (typeof TASK_STATUSES)[number]

export const TASK_PRIORITIES = ['low', 'normal', 'high', 'urgent'] as const
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export const FOLLOW_UP_STATUSES = [
  'upcoming',
  'due',
  'overdue',
  'waiting',
  'completed',
  'cancelled',
] as const
export type FollowUpStatus = (typeof FOLLOW_UP_STATUSES)[number]

export const FOLLOW_UP_CHANNELS = ['email', 'phone', 'meeting', 'other'] as const
export type FollowUpChannel = (typeof FOLLOW_UP_CHANNELS)[number]

export const AUTOMATION_REVIEW_MODES = ['human_approval', 'auto_send'] as const
export type AutomationReviewMode = (typeof AUTOMATION_REVIEW_MODES)[number]

export const AUTOMATION_JOB_STATUSES = [
  'queued',
  'processing',
  'completed',
  'skipped',
  'failed',
  'uncertain',
  'cancelled',
] as const
export type AutomationJobStatus = (typeof AUTOMATION_JOB_STATUSES)[number]

export const EMAIL_OUTBOX_STATUSES = [
  'queued',
  'approved',
  'accepted',
  'failed',
  'skipped',
  'uncertain',
] as const
export type EmailOutboxStatus = (typeof EMAIL_OUTBOX_STATUSES)[number]
