import { describe, expect, it } from 'vitest'

import {
  APP_ERROR_CODES,
  CLIENT_STATUSES,
  FIRM_ROLES,
  FOLLOW_UP_CHANNELS,
  FOLLOW_UP_STATUSES,
  LEAD_STATUSES,
  ONBOARDING_STATUSES,
  ONBOARDING_STEP_STATUSES,
  TASK_PRIORITIES,
  TASK_STATUSES,
  callableErrorSchema,
  clientStatusSchema,
  firmRoleSchema,
  followUpChannelSchema,
  followUpStatusSchema,
  leadStatusSchema,
  onboardingStatusSchema,
  onboardingStepStatusSchema,
  taskPrioritySchema,
  taskStatusSchema,
} from '@firmflow/shared'

describe('shared domain contracts', () => {
  it('keeps workflow vocabularies aligned with the product specification', () => {
    expect(FIRM_ROLES).toEqual(['owner', 'admin', 'manager', 'staff', 'read_only'])
    expect(LEAD_STATUSES).toEqual([
      'new',
      'contacted',
      'qualified',
      'proposal',
      'won',
      'lost',
      'disqualified',
    ])
    expect(CLIENT_STATUSES).toEqual(['onboarding', 'active', 'paused', 'former', 'archived'])
    expect(ONBOARDING_STATUSES).toEqual([
      'not_started',
      'in_progress',
      'blocked',
      'paused',
      'completed',
      'cancelled',
    ])
    expect(ONBOARDING_STEP_STATUSES).toEqual([
      'not_started',
      'in_progress',
      'blocked',
      'completed',
      'waived',
    ])
    expect(TASK_STATUSES).toEqual(['open', 'in_progress', 'blocked', 'completed', 'cancelled'])
    expect(TASK_PRIORITIES).toEqual(['low', 'normal', 'high', 'urgent'])
    expect(FOLLOW_UP_STATUSES).toEqual([
      'upcoming',
      'due',
      'overdue',
      'waiting',
      'completed',
      'cancelled',
    ])
    expect(FOLLOW_UP_CHANNELS).toEqual(['email', 'phone', 'meeting', 'other'])
  })

  it.each([
    [firmRoleSchema, FIRM_ROLES],
    [leadStatusSchema, LEAD_STATUSES],
    [clientStatusSchema, CLIENT_STATUSES],
    [onboardingStatusSchema, ONBOARDING_STATUSES],
    [onboardingStepStatusSchema, ONBOARDING_STEP_STATUSES],
    [taskStatusSchema, TASK_STATUSES],
    [taskPrioritySchema, TASK_PRIORITIES],
    [followUpStatusSchema, FOLLOW_UP_STATUSES],
    [followUpChannelSchema, FOLLOW_UP_CHANNELS],
  ])('accepts every declared value and rejects unknown ones (%#)', (schema, values) => {
    for (const value of values) {
      expect(schema.safeParse(value).success).toBe(true)
    }
    expect(schema.safeParse('not_a_real_value').success).toBe(false)
  })

  it('validates the callable error envelope', () => {
    for (const code of APP_ERROR_CODES) {
      const result = callableErrorSchema.safeParse({ code, message: 'Safe message.' })
      expect(result.success).toBe(true)
    }
    expect(callableErrorSchema.safeParse({ code: 'unknown', message: 'x' }).success).toBe(false)
    expect(callableErrorSchema.safeParse({ code: 'internal', message: '' }).success).toBe(false)
  })
})
