import { describe, expect, it } from 'vitest'

import {
  convertLeadSchema as sharedConvertLeadSchema,
  createOnboardingTemplateSchema as sharedCreateTemplateSchema,
  setOnboardingStepStatusSchema as sharedStepStatusSchema,
} from '@firmflow/shared'

import {
  convertLeadSchema as functionsConvertLeadSchema,
  createOnboardingTemplateSchema as functionsCreateTemplateSchema,
  setOnboardingStepStatusSchema as functionsStepStatusSchema,
} from '../../functions/src/client-schema'

const template = {
  firmId: 'firm-1',
  name: 'Client Onboarding Checklist',
  description: '',
  steps: [
    { title: 'Collect engagement letter', description: '', isRequired: true },
    { title: 'Schedule kickoff call', description: '', isRequired: false },
  ],
}

const conversion = {
  firmId: 'firm-1',
  leadId: 'lead-1',
  templateId: 'template-1',
  idempotencyKey: 'phase5-idempotency-key-0001',
  client: {
    displayName: 'Northwind Demo LLC',
    clientType: 'business' as const,
    primaryContactName: 'Avery Synthetic',
    email: 'Avery@Example.com',
    phone: '+1 555 010 1000',
    relationshipOwnerUid: 'owner-1',
    serviceCategories: ['Bookkeeping'],
    startDate: null,
    internalNotes: '',
    targetCompletionAt: null,
  },
}

describe('Phase 5 client schema shared ↔ Functions drift check', () => {
  it('accepts valid templates on both sides and rejects templates without a required step', () => {
    expect(sharedCreateTemplateSchema.safeParse(template).success).toBe(true)
    expect(functionsCreateTemplateSchema.safeParse(template).success).toBe(true)
    const invalid = {
      ...template,
      steps: template.steps.map((step) => ({ ...step, isRequired: false })),
    }
    expect(sharedCreateTemplateSchema.safeParse(invalid).success).toBe(false)
    expect(functionsCreateTemplateSchema.safeParse(invalid).success).toBe(false)
  })

  it('normalizes conversion email identically and requires contact details', () => {
    const shared = sharedConvertLeadSchema.safeParse(conversion)
    const functions = functionsConvertLeadSchema.safeParse(conversion)
    expect(shared.success && shared.data.client.email).toBe('avery@example.com')
    expect(functions.success && functions.data.client.email).toBe('avery@example.com')

    const noContact = {
      ...conversion,
      client: { ...conversion.client, email: '', phone: '' },
    }
    expect(sharedConvertLeadSchema.safeParse(noContact).success).toBe(false)
    expect(functionsConvertLeadSchema.safeParse(noContact).success).toBe(false)
  })

  it('requires reasons for blocked and waived step transitions on both sides', () => {
    const base = {
      firmId: 'firm-1',
      onboardingId: 'onboarding-1',
      stepId: 'step-1',
    }
    for (const status of ['blocked', 'waived'] as const) {
      expect(sharedStepStatusSchema.safeParse({ ...base, status, reason: '' }).success).toBe(false)
      expect(functionsStepStatusSchema.safeParse({ ...base, status, reason: '' }).success).toBe(
        false,
      )
      expect(
        sharedStepStatusSchema.safeParse({ ...base, status, reason: 'Recorded reason' }).success,
      ).toBe(true)
      expect(
        functionsStepStatusSchema.safeParse({ ...base, status, reason: 'Recorded reason' }).success,
      ).toBe(true)
    }
  })
})
