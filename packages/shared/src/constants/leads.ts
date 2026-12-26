import type { LeadStatus } from './statuses'

/** Lead source options (Projectoverview.md §8.4 / §9.5). */
export const LEAD_SOURCES = [
  'referral',
  'website',
  'email',
  'phone',
  'networking',
  'event',
  'social',
  'other',
] as const
export type LeadSource = (typeof LEAD_SOURCES)[number]

export const LEAD_SOURCE_LABELS: Record<LeadSource, string> = {
  referral: 'Referral',
  website: 'Website',
  email: 'Email enquiry',
  phone: 'Phone call',
  networking: 'Networking',
  event: 'Event',
  social: 'Social media',
  other: 'Other',
}

export const CLOSED_LEAD_STATUSES = [
  'won',
  'lost',
  'disqualified',
] as const satisfies readonly LeadStatus[]

export function isLeadClosed(status: LeadStatus): boolean {
  return (CLOSED_LEAD_STATUSES as readonly string[]).includes(status)
}

/** Server-enforced lead status transition graph (Phase 4). Closed statuses are terminal. */
export const LEAD_STATUS_TRANSITIONS: Record<LeadStatus, readonly LeadStatus[]> = {
  new: ['contacted', 'qualified', 'lost', 'disqualified'],
  contacted: ['qualified', 'proposal', 'lost', 'disqualified'],
  qualified: ['proposal', 'won', 'lost', 'disqualified'],
  proposal: ['won', 'lost', 'disqualified'],
  won: [],
  lost: [],
  disqualified: [],
}

export function canTransitionLeadStatus(from: LeadStatus, to: LeadStatus): boolean {
  return LEAD_STATUS_TRANSITIONS[from].includes(to)
}

export const LEAD_NEXT_ACTION_FILTERS = ['overdue', 'today', 'upcoming', 'none'] as const
export type LeadNextActionFilter = (typeof LEAD_NEXT_ACTION_FILTERS)[number]

export type LeadNextActionState = 'overdue' | 'due_today' | 'upcoming' | 'none' | 'closed'

export const LEAD_STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  proposal: 'Proposal',
  won: 'Won',
  lost: 'Lost',
  disqualified: 'Disqualified',
}

export const LEAD_SERVICE_SUGGESTIONS = [
  'Bookkeeping',
  'Accounting',
  'Tax preparation',
  'Payroll',
  'Advisory',
  'Company formation',
] as const
