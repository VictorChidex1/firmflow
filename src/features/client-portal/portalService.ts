import { definedFields } from '@/lib/data/callableInput'
import { invalidateQueries } from '@/lib/data/queryCache'
import { invalidateFirmQueries } from '@/lib/data/queryKeys'

export type PortalStepStatus =
  'not_started' | 'in_progress' | 'action_needed' | 'submitted' | 'completed'

export interface PortalStep {
  id: string
  title: string
  description: string
  isRequired: boolean
  clientActionRequired: boolean
  status: PortalStepStatus
  dueAt: string | null
  clientResponse: string
  clientSubmittedAt: string | null
  sortOrder: number
}

export interface PortalSubmission {
  id: string
  fileName: string
  contentType: string
  size: number
  storagePath: string
  status: string
  reviewNote: string
  uploadedByType: string
  createdAt: string | null
  reviewedAt: string | null
}

export interface PortalDocumentRequest {
  id: string
  title: string
  instructions: string
  status: string
  dueAt: string | null
  createdAt: string | null
  updatedAt: string | null
  submissions: PortalSubmission[]
}

export interface ClientPortalContext {
  firm: { id: string; displayName: string; timezone: string }
  client: { id: string; displayName: string; primaryContactName: string; email: string }
  onboarding: {
    templateName: string
    status: string
    requiredStepCount: number
    completedRequiredCount: number
    totalStepCount: number
    steps: PortalStep[]
  } | null
  requests: PortalDocumentRequest[]
}

export interface PortalInvitation {
  id: string
  clientId: string
  invitedEmail: string
  status: string
  expiresAt: string | null
  createdAt: string | null
}

export interface PortalGrant {
  uid: string
  clientId: string
  email: string
  status: string
  acceptedAt: string | null
  createdAt: string | null
}

export interface ClientPortalAdminState {
  clientEmail: string
  invitations: PortalInvitation[]
  grants: PortalGrant[]
  documentRequests: PortalDocumentRequest[]
}

export interface PortalInvitationPreview {
  firmId: string
  firmDisplayName: string
  clientId: string
  clientDisplayName: string
  invitedEmail: string
  status: string
  expiresAt: string | null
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
function asNumber(value: unknown): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0
}

function parseSubmission(raw: unknown): PortalSubmission {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    fileName: asString(data.fileName),
    contentType: asString(data.contentType),
    size: asNumber(data.size),
    storagePath: asString(data.storagePath),
    status: asString(data.status, 'submitted'),
    reviewNote: asString(data.reviewNote),
    uploadedByType: asString(data.uploadedByType, 'client'),
    createdAt: asNullableString(data.createdAt),
    reviewedAt: asNullableString(data.reviewedAt),
  }
}

function parseRequest(raw: unknown): PortalDocumentRequest {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    title: asString(data.title),
    instructions: asString(data.instructions),
    status: asString(data.status, 'requested'),
    dueAt: asNullableString(data.dueAt),
    createdAt: asNullableString(data.createdAt),
    updatedAt: asNullableString(data.updatedAt),
    submissions: Array.isArray(data.submissions) ? data.submissions.map(parseSubmission) : [],
  }
}

function parseStep(raw: unknown): PortalStep {
  const data = asRecord(raw)
  return {
    id: asString(data.id),
    title: asString(data.title),
    description: asString(data.description),
    isRequired: data.isRequired !== false,
    clientActionRequired: data.clientActionRequired === true,
    status: asString(data.status, 'not_started') as PortalStepStatus,
    dueAt: asNullableString(data.dueAt),
    clientResponse: asString(data.clientResponse),
    clientSubmittedAt: asNullableString(data.clientSubmittedAt),
    sortOrder: asNumber(data.sortOrder),
  }
}

function invalidatePortalCaches(firmId: string) {
  invalidateFirmQueries(firmId, ['portal-admin'])
  invalidateQueries((key) => key.includes(':client-portal:'))
}

export async function getClientPortalContext(): Promise<ClientPortalContext> {
  const raw = await callFunction<unknown>('getClientPortalContext', {})
  const data = asRecord(raw)
  const firm = asRecord(data.firm)
  const client = asRecord(data.client)
  const onboardingRaw = data.onboarding ? asRecord(data.onboarding) : null
  return {
    firm: {
      id: asString(firm.id),
      displayName: asString(firm.displayName),
      timezone: asString(firm.timezone, 'UTC'),
    },
    client: {
      id: asString(client.id),
      displayName: asString(client.displayName),
      primaryContactName: asString(client.primaryContactName),
      email: asString(client.email),
    },
    onboarding:
      onboardingRaw && Object.keys(onboardingRaw).length > 0
        ? {
            templateName: asString(onboardingRaw.templateName),
            status: asString(onboardingRaw.status, 'not_started'),
            requiredStepCount: asNumber(onboardingRaw.requiredStepCount),
            completedRequiredCount: asNumber(onboardingRaw.completedRequiredCount),
            totalStepCount: asNumber(onboardingRaw.totalStepCount),
            steps: Array.isArray(onboardingRaw.steps) ? onboardingRaw.steps.map(parseStep) : [],
          }
        : null,
    requests: Array.isArray(data.requests) ? data.requests.map(parseRequest) : [],
  }
}

export async function submitClientPortalStep(input: {
  firmId: string
  clientId: string
  stepId: string
  response: string
}): Promise<void> {
  await callFunction<unknown>('submitClientPortalStep', input)
  invalidatePortalCaches(input.firmId)
}

export async function prepareClientPortalUpload(input: {
  firmId: string
  clientId: string
  requestId: string
  fileName: string
  contentType: string
  size: number
}): Promise<{ submissionId: string; storagePath: string; maxBytes: number }> {
  const raw = await callFunction<{
    submissionId?: unknown
    storagePath?: unknown
    maxBytes?: unknown
  }>('prepareClientPortalUpload', input)
  return {
    submissionId: asString(raw.submissionId),
    storagePath: asString(raw.storagePath),
    maxBytes: asNumber(raw.maxBytes),
  }
}

export async function submitClientPortalDocument(input: {
  firmId: string
  clientId: string
  requestId: string
  submissionId: string
  fileName: string
  contentType: string
  size: number
}): Promise<PortalSubmission> {
  const raw = await callFunction<{ submission?: unknown }>('submitClientPortalDocument', input)
  invalidatePortalCaches(input.firmId)
  return parseSubmission(raw.submission)
}

export async function uploadPortalFile(storagePath: string, file: File): Promise<void> {
  const [{ getFirebase }, { ref, uploadBytes }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/storage'),
  ])
  const storageRef = ref(getFirebase().storage, storagePath)
  await uploadBytes(storageRef, file, { contentType: file.type })
}

export async function downloadPortalFile(storagePath: string): Promise<Blob> {
  const [{ getFirebase }, { getBlob, ref }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/storage'),
  ])
  return getBlob(ref(getFirebase().storage, storagePath))
}

export function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  URL.revokeObjectURL(url)
}

export async function getClientPortalInvitationPreview(
  token: string,
): Promise<PortalInvitationPreview> {
  const raw = await callFunction<{ invitation?: unknown }>('getClientPortalInvitationPreview', {
    token,
  })
  const data = asRecord(raw.invitation)
  return {
    firmId: asString(data.firmId),
    firmDisplayName: asString(data.firmDisplayName),
    clientId: asString(data.clientId),
    clientDisplayName: asString(data.clientDisplayName),
    invitedEmail: asString(data.invitedEmail),
    status: asString(data.status, 'pending'),
    expiresAt: asNullableString(data.expiresAt),
  }
}

export async function acceptClientPortalInvitation(token: string): Promise<{
  firmId: string
  clientId: string
  firmDisplayName: string
  clientDisplayName: string
  replayed: boolean
}> {
  const raw = await callFunction<{
    firmId?: unknown
    clientId?: unknown
    firmDisplayName?: unknown
    clientDisplayName?: unknown
    replayed?: unknown
  }>('acceptClientPortalInvitation', { token })
  const firmId = asString(raw.firmId)
  invalidatePortalCaches(firmId)
  return {
    firmId,
    clientId: asString(raw.clientId),
    firmDisplayName: asString(raw.firmDisplayName),
    clientDisplayName: asString(raw.clientDisplayName),
    replayed: raw.replayed === true,
  }
}

export async function getClientPortalAdminState(input: {
  firmId: string
  clientId: string
}): Promise<ClientPortalAdminState> {
  const raw = await callFunction<unknown>('getClientPortalAdminState', input)
  const data = asRecord(raw)
  return {
    clientEmail: asString(data.clientEmail),
    invitations: Array.isArray(data.invitations)
      ? data.invitations.map((entry): PortalInvitation => {
          const item = asRecord(entry)
          return {
            id: asString(item.id),
            clientId: asString(item.clientId),
            invitedEmail: asString(item.invitedEmail),
            status: asString(item.status, 'pending'),
            expiresAt: asNullableString(item.expiresAt),
            createdAt: asNullableString(item.createdAt),
          }
        })
      : [],
    grants: Array.isArray(data.grants)
      ? data.grants.map((entry): PortalGrant => {
          const item = asRecord(entry)
          return {
            uid: asString(item.uid),
            clientId: asString(item.clientId),
            email: asString(item.email),
            status: asString(item.status, 'active'),
            acceptedAt: asNullableString(item.acceptedAt),
            createdAt: asNullableString(item.createdAt),
          }
        })
      : [],
    documentRequests: Array.isArray(data.documentRequests)
      ? data.documentRequests.map(parseRequest)
      : [],
  }
}

export async function createClientPortalInvitation(input: {
  firmId: string
  clientId: string
}): Promise<{ invitation: PortalInvitation; token: string }> {
  const raw = await callFunction<{ invitation?: unknown; token?: unknown }>(
    'createClientPortalInvitation',
    input,
  )
  const data = asRecord(raw.invitation)
  invalidatePortalCaches(input.firmId)
  return {
    invitation: {
      id: asString(data.id),
      clientId: asString(data.clientId),
      invitedEmail: asString(data.invitedEmail),
      status: asString(data.status, 'pending'),
      expiresAt: asNullableString(data.expiresAt),
      createdAt: asNullableString(data.createdAt),
    },
    token: asString(raw.token),
  }
}

export async function revokeClientPortalInvitation(input: {
  firmId: string
  invitationId: string
}): Promise<void> {
  await callFunction<unknown>('revokeClientPortalInvitation', input)
  invalidatePortalCaches(input.firmId)
}

export async function revokeClientPortalGrant(input: {
  firmId: string
  uid: string
}): Promise<void> {
  await callFunction<unknown>('revokeClientPortalGrant', input)
  invalidatePortalCaches(input.firmId)
}

export async function createClientDocumentRequest(input: {
  firmId: string
  clientId: string
  title: string
  instructions: string
  dueAt: string | null
}): Promise<PortalDocumentRequest> {
  const raw = await callFunction<{ request?: unknown }>('createClientDocumentRequest', input)
  invalidatePortalCaches(input.firmId)
  return parseRequest(raw.request)
}

export async function cancelClientDocumentRequest(input: {
  firmId: string
  clientId: string
  requestId: string
}): Promise<void> {
  await callFunction<unknown>('cancelClientDocumentRequest', input)
  invalidatePortalCaches(input.firmId)
}

export async function reviewClientPortalDocument(input: {
  firmId: string
  clientId: string
  requestId: string
  submissionId: string
  decision: 'accepted' | 'needs_attention'
  note: string
}): Promise<PortalDocumentRequest> {
  const raw = await callFunction<{ request?: unknown }>('reviewClientPortalDocument', input)
  invalidatePortalCaches(input.firmId)
  return parseRequest(raw.request)
}
