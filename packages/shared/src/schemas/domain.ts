import { z } from 'zod'

import { APP_ERROR_CODES } from '../constants/error-codes'
import { FIRM_ROLES } from '../constants/roles'
import {
  AUTOMATION_JOB_STATUSES,
  AUTOMATION_REVIEW_MODES,
  CLIENT_STATUSES,
  CLIENT_TYPES,
  EMAIL_OUTBOX_STATUSES,
  FOLLOW_UP_CHANNELS,
  FOLLOW_UP_STATUSES,
  LEAD_STATUSES,
  ONBOARDING_STATUSES,
  ONBOARDING_STEP_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../constants/statuses'

export const firmRoleSchema = z.enum(FIRM_ROLES)
export const leadStatusSchema = z.enum(LEAD_STATUSES)
export const clientStatusSchema = z.enum(CLIENT_STATUSES)
export const clientTypeSchema = z.enum(CLIENT_TYPES)
export const onboardingStatusSchema = z.enum(ONBOARDING_STATUSES)
export const onboardingStepStatusSchema = z.enum(ONBOARDING_STEP_STATUSES)
export const taskStatusSchema = z.enum(TASK_STATUSES)
export const taskPrioritySchema = z.enum(TASK_PRIORITIES)
export const followUpStatusSchema = z.enum(FOLLOW_UP_STATUSES)
export const followUpChannelSchema = z.enum(FOLLOW_UP_CHANNELS)
export const automationReviewModeSchema = z.enum(AUTOMATION_REVIEW_MODES)
export const automationJobStatusSchema = z.enum(AUTOMATION_JOB_STATUSES)
export const emailOutboxStatusSchema = z.enum(EMAIL_OUTBOX_STATUSES)
export const appErrorCodeSchema = z.enum(APP_ERROR_CODES)
