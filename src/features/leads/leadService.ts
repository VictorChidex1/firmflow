import { definedFields } from '@/lib/data/callableInput'
import { invalidateFirmQueries } from '@/lib/data/queryKeys'

import type {
  LeadNextActionFilter,
  LeadNextActionState,
  LeadSource,
  LeadStatus,
} from '@firmflow/shared'

export interface LeadItem {
  id: string
  displayName: string
  companyName: string
  email: string
  phone: string
  source: LeadSource
  sourceDetail: string
  serviceInterest: string
  notes: string
  status: LeadStatus
  assignedTo: string | null
  assignedToLabel: string
  lastContactedAt: string | null
  nextFollowUpAt: string | null
  closedReason: string | null
  closedAt: string | null
  convertedClientId: string | null
  onboardingId: string | null
  createdBy: string
  updatedBy: string
  createdAt: string | null
  updatedAt: string | null
  isOpen: boolean
  nextActionState: LeadNextActionState
}

export interface LeadActivityItem {
  id: string
  type: string
  actorUid: string
  actorLabel: string
  summary: string
  note: string
  metadata: Record<string, unknown>
  createdAt: string | null
}

export interface LeadListResult {
  items: LeadItem[]
  nextCursor: string | null
}

export interface LeadDetailResult {
  lead: LeadItem
  activity: { items: LeadActivityItem[]; nextCursor: string | null }
}

export interface DuplicateCandidate {
  id: string
  displayName: string
  companyName: string
  email: string
  phone: string
  status: LeadStatus
  reasons: string[]
}

export interface LeadSummaryResult {
  stageCounts: Record<LeadStatus, number>
  followUps: {
    overdue: number
    dueToday: number
    noNextAction: number
  }
}

export interface LeadQuery {
  search?: string
  status?: LeadStatus
  assignedTo?: string
  source?: LeadSource
  nextAction?: LeadNextActionFilter
}

export interface LeadFormValues {
  displayName: string
  companyName: string
  email: string
  phone: string
  source: LeadSource
  sourceDetail: string
  serviceInterest: string
  notes: string
  assignedTo: string | null
  nextFollowUpAt: string | null
}

async function callFunction<TOutput>(name: string, data: unknown): Promise<TOutput> {
  const [{ getFirebase }, { httpsCallable }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/functions'),
  ])
  const callable = httpsCallable<unknown, TOutput>(getFirebase().functions, name)
  const response = await callable(definedFields(data))
  return response.data
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

function asNullableString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}

function parseLead(raw: unknown): LeadItem {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    displayName: asString(data.displayName),
    companyName: asString(data.companyName),
    email: asString(data.email),
    phone: asString(data.phone),
    source: asString(data.source, 'other') as LeadSource,
    sourceDetail: asString(data.sourceDetail),
    serviceInterest: asString(data.serviceInterest),
    notes: asString(data.notes),
    status: asString(data.status, 'new') as LeadStatus,
    assignedTo: asNullableString(data.assignedTo),
    assignedToLabel: asString(data.assignedToLabel),
    lastContactedAt: asNullableString(data.lastContactedAt),
    nextFollowUpAt: asNullableString(data.nextFollowUpAt),
    closedReason: asNullableString(data.closedReason),
    closedAt: asNullableString(data.closedAt),
    convertedClientId: asNullableString(data.convertedClientId),
    onboardingId: asNullableString(data.onboardingId),
    createdBy: asString(data.createdBy),
    updatedBy: asString(data.updatedBy),
    createdAt: asNullableString(data.createdAt),
    updatedAt: asNullableString(data.updatedAt),
    isOpen: data.isOpen !== false,
    nextActionState: asString(data.nextActionState, 'none') as LeadNextActionState,
  }
}

function parseActivity(raw: unknown): LeadActivityItem {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    type: asString(data.type),
    actorUid: asString(data.actorUid),
    actorLabel: asString(data.actorLabel, 'Firm member'),
    summary: asString(data.summary),
    note: asString(data.note),
    metadata: asRecord(data.metadata),
    createdAt: asNullableString(data.createdAt),
  }
}

function parseActivityPage(raw: unknown): { items: LeadActivityItem[]; nextCursor: string | null } {
  const data = asRecord(raw)
  return {
    items: Array.isArray(data.items) ? data.items.map(parseActivity) : [],
    nextCursor: asNullableString(data.nextCursor),
  }
}

export async function listLeads(
  input: { firmId: string; limit?: number; cursor?: string } & LeadQuery,
): Promise<LeadListResult> {
  const raw = await callFunction<{ items?: unknown; nextCursor?: unknown }>('listLeads', input)
  return {
    items: Array.isArray(raw.items) ? raw.items.map(parseLead) : [],
    nextCursor: asNullableString(raw.nextCursor),
  }
}

export async function getLead(input: {
  firmId: string
  leadId: string
}): Promise<LeadDetailResult> {
  const raw = await callFunction<{ lead?: unknown; activity?: unknown }>('getLead', input)
  return {
    lead: parseLead(raw.lead),
    activity: parseActivityPage(raw.activity),
  }
}

export async function listLeadActivity(input: {
  firmId: string
  leadId: string
  limit?: number
  cursor?: string
}): Promise<{ items: LeadActivityItem[]; nextCursor: string | null }> {
  const raw = await callFunction<unknown>('listLeadActivity', input)
  return parseActivityPage(raw)
}

export async function findLeadDuplicateCandidates(input: {
  firmId: string
  displayName: string
  companyName: string
  email: string
  phone: string
  excludeLeadId?: string
}): Promise<DuplicateCandidate[]> {
  const raw = await callFunction<{ candidates?: unknown }>('findLeadDuplicateCandidates', input)
  if (!Array.isArray(raw.candidates)) return []
  return raw.candidates.map((entry) => {
    const data = asRecord(entry)
    return {
      id: asString(data.id),
      displayName: asString(data.displayName),
      companyName: asString(data.companyName),
      email: asString(data.email),
      phone: asString(data.phone),
      status: asString(data.status, 'new') as LeadStatus,
      reasons: Array.isArray(data.reasons) ? data.reasons.map((reason) => asString(reason)) : [],
    }
  })
}

export async function createLead(input: {
  firmId: string
  values: LeadFormValues
  acknowledgedDuplicateIds?: string[]
}): Promise<LeadItem> {
  const raw = await callFunction<{ lead?: unknown }>('createLead', {
    firmId: input.firmId,
    ...input.values,
    acknowledgedDuplicateIds: input.acknowledgedDuplicateIds ?? [],
  })
  invalidateFirmQueries(input.firmId, ['leads', 'lead-summary'])
  return parseLead(raw.lead)
}

export async function updateLead(input: {
  firmId: string
  leadId: string
  values: Partial<LeadFormValues>
  acknowledgedDuplicateIds?: string[]
}): Promise<LeadItem> {
  const raw = await callFunction<{ lead?: unknown }>('updateLead', {
    firmId: input.firmId,
    leadId: input.leadId,
    ...input.values,
    acknowledgedDuplicateIds: input.acknowledgedDuplicateIds ?? [],
  })
  invalidateFirmQueries(input.firmId, ['leads', 'lead-summary'])
  return parseLead(raw.lead)
}

export async function assignLead(input: {
  firmId: string
  leadId: string
  assignedTo: string | null
}): Promise<LeadItem> {
  const raw = await callFunction<{ lead?: unknown }>('assignLead', input)
  invalidateFirmQueries(input.firmId, ['leads', 'lead-summary'])
  return parseLead(raw.lead)
}

export async function changeLeadStatus(input: {
  firmId: string
  leadId: string
  status: LeadStatus
  closedReason?: string
}): Promise<LeadItem> {
  const raw = await callFunction<{ lead?: unknown }>('changeLeadStatus', input)
  invalidateFirmQueries(input.firmId, ['leads', 'lead-summary'])
  return parseLead(raw.lead)
}

export async function addLeadActivity(input: {
  firmId: string
  leadId: string
  note: string
}): Promise<LeadActivityItem> {
  const raw = await callFunction<{ activity?: unknown }>('addLeadActivity', input)
  invalidateFirmQueries(input.firmId, ['leads', 'lead-summary'])
  return parseActivity(raw.activity)
}

export async function fetchLeadSummary(firmId: string): Promise<LeadSummaryResult> {
  const raw = await callFunction<{
    stageCounts?: unknown
    followUps?: unknown
  }>('getLeadSummary', { firmId })
  const stageRaw = asRecord(raw.stageCounts)
  const followRaw = asRecord(raw.followUps)
  const statuses: LeadStatus[] = [
    'new',
    'contacted',
    'qualified',
    'proposal',
    'won',
    'lost',
    'disqualified',
  ]
  const stageCounts = Object.fromEntries(
    statuses.map((status) => [
      status,
      typeof stageRaw[status] === 'number' ? (stageRaw[status] as number) : 0,
    ]),
  ) as Record<LeadStatus, number>
  return {
    stageCounts,
    followUps: {
      overdue: typeof followRaw.overdue === 'number' ? followRaw.overdue : 0,
      dueToday: typeof followRaw.dueToday === 'number' ? followRaw.dueToday : 0,
      noNextAction: typeof followRaw.noNextAction === 'number' ? followRaw.noNextAction : 0,
    },
  }
}
