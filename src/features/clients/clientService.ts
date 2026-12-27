import { definedFields } from '@/lib/data/callableInput'
import { invalidateFirmQueries } from '@/lib/data/queryKeys'

import type {
  ClientStatus,
  ClientType,
  LeadStatus,
  OnboardingStatus,
  OnboardingStepStatus,
} from '@firmflow/shared'

import type { StatusTone } from '@/components/common/StatusBadge'

export const CLIENT_STATUS_LABELS: Record<ClientStatus, string> = {
  onboarding: 'Onboarding',
  active: 'Active',
  paused: 'Paused',
  former: 'Former',
  archived: 'Archived',
}

export const CLIENT_STATUS_TONES: Record<ClientStatus, StatusTone> = {
  onboarding: 'info',
  active: 'success',
  paused: 'warning',
  former: 'neutral',
  archived: 'neutral',
}

export const CLIENT_TYPE_LABELS: Record<ClientType, string> = {
  individual: 'Individual',
  business: 'Business',
  other: 'Other',
}

export const ONBOARDING_STATUS_LABELS: Record<OnboardingStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  blocked: 'Blocked',
  paused: 'Paused',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

export const ONBOARDING_STATUS_TONES: Record<OnboardingStatus, StatusTone> = {
  not_started: 'neutral',
  in_progress: 'info',
  blocked: 'danger',
  paused: 'warning',
  completed: 'success',
  cancelled: 'neutral',
}

export const STEP_STATUS_LABELS: Record<OnboardingStepStatus, string> = {
  not_started: 'Not started',
  in_progress: 'In progress',
  blocked: 'Blocked',
  completed: 'Completed',
  waived: 'Waived',
}

export const STEP_STATUS_TONES: Record<OnboardingStepStatus, StatusTone> = {
  not_started: 'neutral',
  in_progress: 'info',
  blocked: 'danger',
  completed: 'success',
  waived: 'warning',
}

export interface TemplateStep {
  title: string
  description: string
  isRequired: boolean
  clientVisible: boolean
  clientActionRequired: boolean
  sortOrder: number
}

export interface OnboardingTemplate {
  id: string
  name: string
  description: string
  status: 'active' | 'archived' | string
  steps: TemplateStep[]
  createdBy: string
  updatedBy: string
  createdAt: string | null
  updatedAt: string | null
}

export interface ClientItem {
  id: string
  displayName: string
  clientType: ClientType
  primaryContactName: string
  email: string
  phone: string
  status: ClientStatus
  relationshipOwnerUid: string
  relationshipOwnerLabel: string
  sourceLeadId: string | null
  onboardingId: string | null
  serviceCategories: string[]
  startDate: string | null
  internalNotes: string
  createdBy: string
  updatedBy: string
  createdAt: string | null
  updatedAt: string | null
  onboarding?: {
    id: string
    status: OnboardingStatus
    requiredStepCount: number
    completedRequiredCount: number
  } | null
}

export interface OnboardingStepItem {
  id: string
  onboardingId: string
  title: string
  description: string
  status: OnboardingStepStatus
  isRequired: boolean
  assignedTo: string | null
  assignedToLabel: string
  dueAt: string | null
  completedAt: string | null
  completedBy: string | null
  blockReason: string | null
  waivedAt: string | null
  waivedBy: string | null
  waiverReason: string | null
  clientVisible: boolean
  clientActionRequired: boolean
  clientResponse: string
  clientSubmittedAt: string | null
  clientSubmittedBy: string | null
  sortOrder: number
  createdAt: string | null
  updatedAt: string | null
}

export interface OnboardingItem {
  id: string
  clientId: string
  clientName?: string
  templateId: string | null
  templateName: string
  status: OnboardingStatus
  assignedTo: string | null
  assignedToLabel: string
  startedAt: string | null
  targetCompletionAt: string | null
  completedAt: string | null
  requiredStepCount: number
  completedRequiredCount: number
  totalStepCount: number
  pauseReason: string | null
  pausedAt: string | null
  cancelReason: string | null
  cancelledAt: string | null
  createdBy: string
  createdAt: string | null
  updatedAt: string | null
}

export interface OnboardingWithSteps extends OnboardingItem {
  steps: OnboardingStepItem[]
}

export interface ClientActivityItem {
  id: string
  type: string
  actorUid: string
  actorLabel: string
  summary: string
  metadata: Record<string, unknown>
  createdAt: string | null
}

export interface LinkedItem {
  id: string
  title: string
  status: string
  dueAt: string | null
  assignedTo: string | null
}

export interface ClientDetailResult {
  client: ClientItem
  onboarding: OnboardingWithSteps | null
  sourceLead: {
    id: string
    displayName: string
    companyName: string
    status: LeadStatus
  } | null
  tasks: LinkedItem[]
  followUps: LinkedItem[]
  activity: { items: ClientActivityItem[]; nextCursor: string | null }
}

export interface ClientFormValues {
  displayName: string
  clientType: ClientType
  primaryContactName: string
  email: string
  phone: string
  relationshipOwnerUid: string
  serviceCategories: string[]
  startDate: string | null
  internalNotes: string
}

export interface ConversionClientValues extends ClientFormValues {
  targetCompletionAt: string | null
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
function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}
function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}
function asStringArray(value: unknown): string[] {
  return Array.isArray(value) ? value.map((entry) => asString(entry)).filter(Boolean) : []
}

function parseTemplate(raw: unknown): OnboardingTemplate {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    name: asString(data.name),
    description: asString(data.description),
    status: asString(data.status, 'active'),
    steps: Array.isArray(data.steps)
      ? data.steps.map((entry, index) => {
          const step = asRecord(entry)
          return {
            title: asString(step.title),
            description: asString(step.description),
            isRequired: step.isRequired !== false,
            clientVisible: step.clientVisible === true,
            clientActionRequired: step.clientVisible === true && step.clientActionRequired === true,
            sortOrder: asNumber(step.sortOrder) || index,
          }
        })
      : [],
    createdBy: asString(data.createdBy),
    updatedBy: asString(data.updatedBy),
    createdAt: asNullableString(data.createdAt),
    updatedAt: asNullableString(data.updatedAt),
  }
}

function parseClient(raw: unknown): ClientItem {
  const data = asRecord(raw)
  const onboardingRaw = data.onboarding === undefined ? undefined : asRecord(data.onboarding)
  return {
    id: asString(data.id),
    displayName: asString(data.displayName),
    clientType: asString(data.clientType, 'business') as ClientType,
    primaryContactName: asString(data.primaryContactName),
    email: asString(data.email),
    phone: asString(data.phone),
    status: asString(data.status, 'onboarding') as ClientStatus,
    relationshipOwnerUid: asString(data.relationshipOwnerUid),
    relationshipOwnerLabel: asString(data.relationshipOwnerLabel, 'Unassigned'),
    sourceLeadId: asNullableString(data.sourceLeadId),
    onboardingId: asNullableString(data.onboardingId),
    serviceCategories: asStringArray(data.serviceCategories),
    startDate: asNullableString(data.startDate),
    internalNotes: asString(data.internalNotes),
    createdBy: asString(data.createdBy),
    updatedBy: asString(data.updatedBy),
    createdAt: asNullableString(data.createdAt),
    updatedAt: asNullableString(data.updatedAt),
    onboarding:
      onboardingRaw === undefined
        ? undefined
        : onboardingRaw && Object.keys(onboardingRaw).length > 0 && asString(onboardingRaw.id)
          ? {
              id: asString(onboardingRaw.id),
              status: asString(onboardingRaw.status, 'not_started') as OnboardingStatus,
              requiredStepCount: asNumber(onboardingRaw.requiredStepCount),
              completedRequiredCount: asNumber(onboardingRaw.completedRequiredCount),
            }
          : null,
  }
}

function parseStep(raw: unknown): OnboardingStepItem {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    onboardingId: asString(data.onboardingId),
    title: asString(data.title),
    description: asString(data.description),
    status: asString(data.status, 'not_started') as OnboardingStepStatus,
    isRequired: data.isRequired !== false,
    assignedTo: asNullableString(data.assignedTo),
    assignedToLabel: asString(data.assignedToLabel),
    dueAt: asNullableString(data.dueAt),
    completedAt: asNullableString(data.completedAt),
    completedBy: asNullableString(data.completedBy),
    blockReason: asNullableString(data.blockReason),
    waivedAt: asNullableString(data.waivedAt),
    waivedBy: asNullableString(data.waivedBy),
    waiverReason: asNullableString(data.waiverReason),
    clientVisible: data.clientVisible === true,
    clientActionRequired: data.clientVisible === true && data.clientActionRequired === true,
    clientResponse: asString(data.clientResponse),
    clientSubmittedAt: asNullableString(data.clientSubmittedAt),
    clientSubmittedBy: asNullableString(data.clientSubmittedBy),
    sortOrder: asNumber(data.sortOrder),
    createdAt: asNullableString(data.createdAt),
    updatedAt: asNullableString(data.updatedAt),
  }
}

function parseOnboarding(raw: unknown): OnboardingItem {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    clientId: asString(data.clientId),
    ...(typeof data.clientName === 'string' ? { clientName: data.clientName } : {}),
    templateId: asNullableString(data.templateId),
    templateName: asString(data.templateName),
    status: asString(data.status, 'not_started') as OnboardingStatus,
    assignedTo: asNullableString(data.assignedTo),
    assignedToLabel: asString(data.assignedToLabel),
    startedAt: asNullableString(data.startedAt),
    targetCompletionAt: asNullableString(data.targetCompletionAt),
    completedAt: asNullableString(data.completedAt),
    requiredStepCount: asNumber(data.requiredStepCount),
    completedRequiredCount: asNumber(data.completedRequiredCount),
    totalStepCount: asNumber(data.totalStepCount),
    pauseReason: asNullableString(data.pauseReason),
    pausedAt: asNullableString(data.pausedAt),
    cancelReason: asNullableString(data.cancelReason),
    cancelledAt: asNullableString(data.cancelledAt),
    createdBy: asString(data.createdBy),
    createdAt: asNullableString(data.createdAt),
    updatedAt: asNullableString(data.updatedAt),
  }
}

function parseActivity(raw: unknown): ClientActivityItem {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    type: asString(data.type),
    actorUid: asString(data.actorUid),
    actorLabel: asString(data.actorLabel, 'Firm member'),
    summary: asString(data.summary),
    metadata: asRecord(data.metadata),
    createdAt: asNullableString(data.createdAt),
  }
}

function parseActivityPage(raw: unknown): {
  items: ClientActivityItem[]
  nextCursor: string | null
} {
  const data = asRecord(raw)
  return {
    items: Array.isArray(data.items) ? data.items.map(parseActivity) : [],
    nextCursor: asNullableString(data.nextCursor),
  }
}

function parseLinkedItems(raw: unknown): LinkedItem[] {
  if (!Array.isArray(raw)) return []
  return raw.map((entry) => {
    const data = asRecord(entry)
    return {
      id: asString(data.id),
      title: asString(data.title),
      status: asString(data.status, 'open'),
      dueAt: asNullableString(data.dueAt),
      assignedTo: asNullableString(data.assignedTo),
    }
  })
}

export async function listOnboardingTemplates(firmId: string): Promise<OnboardingTemplate[]> {
  const raw = await callFunction<{ templates?: unknown }>('listOnboardingTemplates', { firmId })
  return Array.isArray(raw.templates) ? raw.templates.map(parseTemplate) : []
}

export async function createOnboardingTemplate(input: {
  firmId: string
  name: string
  description: string
  steps: Array<{
    title: string
    description: string
    isRequired: boolean
    clientVisible?: boolean
    clientActionRequired?: boolean
  }>
}): Promise<OnboardingTemplate> {
  const raw = await callFunction<{ template?: unknown }>('createOnboardingTemplate', input)
  invalidateFirmQueries(input.firmId, ['onboarding-templates'])
  return parseTemplate(raw.template)
}

export async function updateOnboardingTemplate(input: {
  firmId: string
  templateId: string
  name?: string
  description?: string
  steps?: Array<{ title: string; description: string; isRequired: boolean }>
  status?: 'active' | 'archived'
}): Promise<OnboardingTemplate> {
  const raw = await callFunction<{ template?: unknown }>('updateOnboardingTemplate', input)
  invalidateFirmQueries(input.firmId, ['onboarding-templates'])
  return parseTemplate(raw.template)
}

export async function convertLeadToClient(input: {
  firmId: string
  leadId: string
  templateId: string
  idempotencyKey: string
  client: ConversionClientValues
}): Promise<{
  clientId: string
  onboardingId: string
  leadId: string
  replayed: boolean
  client: {
    id: string
    displayName: string
    clientType: ClientType
    status: ClientStatus
    onboardingId: string
  }
}> {
  const raw = await callFunction<{
    clientId?: unknown
    onboardingId?: unknown
    leadId?: unknown
    replayed?: unknown
    client?: unknown
  }>('convertLeadToClient', input)
  const clientRaw = asRecord(raw.client)
  invalidateFirmQueries(input.firmId, ['leads', 'lead-summary', 'clients', 'onboardings'])
  return {
    clientId: asString(raw.clientId, asString(clientRaw.id)),
    onboardingId: asString(raw.onboardingId, asString(clientRaw.onboardingId)),
    leadId: asString(raw.leadId, input.leadId),
    replayed: raw.replayed === true,
    client: {
      id: asString(clientRaw.id),
      displayName: asString(clientRaw.displayName),
      clientType: asString(clientRaw.clientType, 'business') as ClientType,
      status: asString(clientRaw.status, 'onboarding') as ClientStatus,
      onboardingId: asString(clientRaw.onboardingId),
    },
  }
}

export async function listClients(input: {
  firmId: string
  status?: ClientStatus
  assignedTo?: string
  search?: string
  limit?: number
  cursor?: string
}): Promise<{ items: ClientItem[]; nextCursor: string | null }> {
  const raw = await callFunction<{ items?: unknown; nextCursor?: unknown }>('listClients', input)
  return {
    items: Array.isArray(raw.items) ? raw.items.map(parseClient) : [],
    nextCursor: asNullableString(raw.nextCursor),
  }
}

export async function getClient(input: {
  firmId: string
  clientId: string
}): Promise<ClientDetailResult> {
  const raw = await callFunction<{
    client?: unknown
    onboarding?: unknown
    sourceLead?: unknown
    tasks?: unknown
    followUps?: unknown
    activity?: unknown
  }>('getClient', input)
  const onboardingRaw = asRecord(raw.onboarding)
  const onboarding =
    onboardingRaw && Object.keys(onboardingRaw).length > 0 && asString(onboardingRaw.id)
      ? {
          ...parseOnboarding(onboardingRaw),
          steps: Array.isArray(onboardingRaw.steps)
            ? onboardingRaw.steps.map(parseStep).sort((a, b) => a.sortOrder - b.sortOrder)
            : [],
        }
      : null
  const sourceRaw = asRecord(raw.sourceLead)
  const sourceLead =
    sourceRaw && Object.keys(sourceRaw).length > 0 && asString(sourceRaw.id)
      ? {
          id: asString(sourceRaw.id),
          displayName: asString(sourceRaw.displayName),
          companyName: asString(sourceRaw.companyName),
          status: asString(sourceRaw.status, 'won') as LeadStatus,
        }
      : null
  return {
    client: parseClient(raw.client),
    onboarding,
    sourceLead,
    tasks: parseLinkedItems(raw.tasks),
    followUps: parseLinkedItems(raw.followUps),
    activity: parseActivityPage(raw.activity),
  }
}

export async function updateClient(input: {
  firmId: string
  clientId: string
  values: Partial<ClientFormValues>
}): Promise<ClientItem> {
  const raw = await callFunction<{ client?: unknown }>('updateClient', {
    firmId: input.firmId,
    clientId: input.clientId,
    ...input.values,
  })
  invalidateFirmQueries(input.firmId, ['clients'])
  return parseClient(raw.client)
}

export async function listOnboardings(input: {
  firmId: string
  status?: OnboardingStatus
  limit?: number
  cursor?: string
}): Promise<{ items: OnboardingItem[]; nextCursor: string | null }> {
  const raw = await callFunction<{ items?: unknown; nextCursor?: unknown }>(
    'listOnboardings',
    input,
  )
  return {
    items: Array.isArray(raw.items) ? raw.items.map(parseOnboarding) : [],
    nextCursor: asNullableString(raw.nextCursor),
  }
}

export async function updateOnboardingStep(input: {
  firmId: string
  onboardingId: string
  stepId: string
  assignedTo?: string | null
  dueAt?: string | null
  clientVisible?: boolean
  clientActionRequired?: boolean
}): Promise<OnboardingStepItem> {
  const raw = await callFunction<{ step?: unknown }>('updateOnboardingStep', input)
  invalidateFirmQueries(input.firmId, ['clients', 'onboardings'])
  return parseStep(raw.step)
}

export async function setOnboardingStepStatus(input: {
  firmId: string
  onboardingId: string
  stepId: string
  status: OnboardingStepStatus
  reason?: string
}): Promise<OnboardingItem> {
  const raw = await callFunction<{ onboarding?: unknown }>('setOnboardingStepStatus', input)
  invalidateFirmQueries(input.firmId, ['clients', 'onboardings'])
  return parseOnboarding(raw.onboarding)
}

export async function pauseOnboarding(input: {
  firmId: string
  onboardingId: string
  reason: string
}): Promise<OnboardingItem> {
  const raw = await callFunction<{ onboarding?: unknown }>('pauseOnboarding', input)
  invalidateFirmQueries(input.firmId, ['clients', 'onboardings'])
  return parseOnboarding(raw.onboarding)
}

export async function resumeOnboarding(input: {
  firmId: string
  onboardingId: string
  reason?: string
}): Promise<OnboardingItem> {
  const raw = await callFunction<{ onboarding?: unknown }>('resumeOnboarding', input)
  invalidateFirmQueries(input.firmId, ['clients', 'onboardings'])
  return parseOnboarding(raw.onboarding)
}

export async function cancelOnboarding(input: {
  firmId: string
  onboardingId: string
  reason: string
}): Promise<OnboardingItem> {
  const raw = await callFunction<{ onboarding?: unknown }>('cancelOnboarding', input)
  invalidateFirmQueries(input.firmId, ['clients', 'onboardings'])
  return parseOnboarding(raw.onboarding)
}
