import type {
  ClientStatus,
  FollowUpChannel,
  FollowUpStatus,
  LeadStatus,
  TaskPriority,
  TaskStatus,
} from '@firmflow/shared'

/**
 * SYNTHETIC fixtures for tests and local UI previews only.
 * Names, emails (`*.example.invalid` / `example.com`), and companies are invented.
 * Never replace these with real customer, prospect, or client data.
 */

export const SYNTHETIC_FIRM = {
  id: 'firm_synthetic_001',
  displayName: 'Synthetic Ledger Co.',
  timezone: 'America/New_York',
} as const

export interface SyntheticLead {
  id: string
  fullName: string
  companyName: string
  email: string
  status: LeadStatus
  owner: string | null
}

export const syntheticLeads: SyntheticLead[] = [
  {
    id: 'lead_synthetic_001',
    fullName: 'Avery Synthetic',
    companyName: 'Northwind Demo LLC',
    email: 'avery@example.invalid',
    status: 'new',
    owner: null,
  },
  {
    id: 'lead_synthetic_002',
    fullName: 'Jordan Sample',
    companyName: 'Harbor Demo Books',
    email: 'jordan@example.invalid',
    status: 'qualified',
    owner: 'Morgan Placeholder',
  },
]

export interface SyntheticTask {
  id: string
  title: string
  status: TaskStatus
  priority: TaskPriority
}

export const syntheticTasks: SyntheticTask[] = [
  {
    id: 'task_synthetic_001',
    title: 'Prepare synthetic onboarding checklist',
    status: 'open',
    priority: 'normal',
  },
]

export interface SyntheticFollowUp {
  id: string
  purpose: string
  channel: FollowUpChannel
  status: FollowUpStatus
}

export const syntheticFollowUps: SyntheticFollowUp[] = [
  {
    id: 'followup_synthetic_001',
    purpose: 'Synthetic discovery call reminder',
    channel: 'phone',
    status: 'upcoming',
  },
]

export const SYNTHETIC_CLIENT_STATUSES: ClientStatus[] = ['onboarding', 'active']
