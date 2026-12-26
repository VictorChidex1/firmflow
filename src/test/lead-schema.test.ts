import { describe, expect, it } from 'vitest'

import {
  LEAD_SOURCES,
  LEAD_STATUS_TRANSITIONS,
  canTransitionLeadStatus,
  createLeadSchema,
  isLeadClosed,
  updateLeadSchema,
} from '@firmflow/shared'

import {
  LEAD_SOURCES as FUNCTION_SOURCES,
  LEAD_STATUS_TRANSITIONS as FUNCTION_TRANSITIONS,
  canTransitionLeadStatus as functionsCanTransition,
  createLeadSchema as functionsCreateLeadSchema,
  isLeadClosed as functionsIsLeadClosed,
  updateLeadSchema as functionsUpdateLeadSchema,
} from '../../functions/src/lead-schema'

describe('lead contract shared ↔ Functions drift check', () => {
  it('declares the same sources, transition graph, and closed states', () => {
    expect(FUNCTION_SOURCES).toEqual(LEAD_SOURCES)
    expect(FUNCTION_TRANSITIONS).toEqual(LEAD_STATUS_TRANSITIONS)
    for (const from of Object.keys(LEAD_STATUS_TRANSITIONS) as Array<
      keyof typeof LEAD_STATUS_TRANSITIONS
    >) {
      expect(functionsIsLeadClosed(from)).toBe(isLeadClosed(from))
      for (const to of Object.keys(LEAD_STATUS_TRANSITIONS) as Array<
        keyof typeof LEAD_STATUS_TRANSITIONS
      >) {
        expect(functionsCanTransition(from, to)).toBe(canTransitionLeadStatus(from, to))
      }
    }
  })

  it('validates create/update fixtures identically', () => {
    const createFixtures = [
      {
        firmId: 'firm-1',
        displayName: 'Avery Synthetic',
        companyName: 'Northwind Demo LLC',
        email: 'AVERY@example.com',
        phone: '+1 555 010 1000',
        source: 'referral',
        serviceInterest: 'Bookkeeping',
        nextFollowUpAt: '2027-01-05T10:30:00.000Z',
      },
      { firmId: 'firm-1', displayName: 'No Contact', source: 'other' },
      { firmId: 'firm-1', displayName: 'A', email: 'avery@example.com', source: 'website' },
      {
        firmId: 'firm-1',
        displayName: 'Bad Email',
        email: 'not-an-email',
        source: 'website',
      },
      {
        firmId: 'firm-1',
        displayName: 'Bad Source',
        email: 'x@example.com',
        source: 'unknown',
      },
      {
        firmId: 'firm-1',
        displayName: 'Bad Date',
        email: 'x@example.com',
        source: 'website',
        nextFollowUpAt: 'tomorrow',
      },
    ]
    for (const fixture of createFixtures) {
      expect(functionsCreateLeadSchema.safeParse(fixture).success).toBe(
        createLeadSchema.safeParse(fixture).success,
      )
    }
    const updateFixtures = [
      { firmId: 'firm-1', leadId: 'lead-1', notes: 'Updated' },
      { firmId: 'firm-1', leadId: 'lead-1', email: 'new@example.com', phone: '' },
      { firmId: 'firm-1', leadId: 'lead-1' },
      { firmId: 'firm-1', leadId: 'lead-1', nextFollowUpAt: null },
    ]
    for (const fixture of updateFixtures) {
      expect(functionsUpdateLeadSchema.safeParse(fixture).success).toBe(
        updateLeadSchema.safeParse(fixture).success,
      )
    }
  })

  it('approves only forward transitions and keeps closed states terminal', () => {
    expect(canTransitionLeadStatus('new', 'qualified')).toBe(true)
    expect(canTransitionLeadStatus('qualified', 'proposal')).toBe(true)
    expect(canTransitionLeadStatus('proposal', 'won')).toBe(true)
    expect(canTransitionLeadStatus('proposal', 'contacted')).toBe(false)
    expect(canTransitionLeadStatus('new', 'won')).toBe(false)
    expect(canTransitionLeadStatus('won', 'qualified')).toBe(false)
    expect(isLeadClosed('lost')).toBe(true)
    expect(isLeadClosed('disqualified')).toBe(true)
    expect(isLeadClosed('qualified')).toBe(false)
  })
})
