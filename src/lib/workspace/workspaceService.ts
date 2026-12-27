import { invalidateFirmQueries } from '@/lib/data/queryKeys'

import {
  EMPTY_FIRM_CONTACT,
  type CreateFirmInput,
  type FirmRole,
  type FirmMemberStatus,
  type FirmContact,
  type AssignableFirmRole,
  type UpdateFirmSettingsInput,
} from '@firmflow/shared'

export interface UserProfile {
  uid: string
  displayName: string
  email: string
  photoURL: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface FirmSummary {
  id: string
  displayName: string
  slug: string
  timezone: string
  locale: string
  contact: FirmContact
  status: string
  role: FirmRole
  createdAt: string | null
}

export interface FirmAuditEvent {
  id: string
  actorUid: string
  actorLabel: string
  action: string
  resourceType: string
  resourceId: string
  result: string
  createdAt: string | null
}

export interface WorkspaceData {
  profile: UserProfile
  firms: FirmSummary[]
}

export interface TeamMember {
  uid: string
  email: string
  displayName: string
  role: FirmRole
  status: FirmMemberStatus | string
  joinedAt: string | null
  createdAt: string | null
  updatedAt: string | null
}

export interface FirmInvitation {
  id: string
  invitedEmail: string
  role: AssignableFirmRole
  status: string
  expiresAt: string | null
  invitedAt: string | null
  createdAt: string | null
}

export interface TeamData {
  callerRole: FirmRole
  members: TeamMember[]
  invitations: FirmInvitation[]
}

export interface InvitationPreview {
  firmId: string
  firmDisplayName: string
  role: AssignableFirmRole | string
  invitedEmail: string
  status: string
  expiresAt: string | null
}

export interface CreatedInvitation {
  invitation: {
    id: string
    invitedEmail: string
    role: AssignableFirmRole
    status: string
    expiresAt: string
  }
  token: string
}

async function callFunction<TOutput>(name: string, data: unknown): Promise<TOutput> {
  const [{ getFirebase }, { httpsCallable }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/functions'),
  ])
  const callable = httpsCallable<unknown, TOutput>(getFirebase().functions, name)
  const response = await callable(data)
  return response.data
}

const SAFE_ERROR_CODES = new Set([
  'functions/invalid-argument',
  'functions/failed-precondition',
  'functions/not-found',
  'functions/already-exists',
  'functions/permission-denied',
  'functions/unauthenticated',
  'functions/resource-exhausted',
])

/** Maps callable failures to safe, actionable messages (never raw internal errors). */
export function workspaceErrorMessage(error: unknown, fallback: string): string {
  if (typeof error === 'object' && error !== null && 'code' in error) {
    const code = String((error as { code: unknown }).code)
    if (code === 'functions/unauthenticated') return 'Sign in to continue.'
    if (SAFE_ERROR_CODES.has(code)) {
      const message = 'message' in error ? String((error as { message: unknown }).message) : ''
      if (message && message.length <= 300) return message
    }
  }
  return fallback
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

function parseContact(raw: unknown): FirmContact {
  const data = asRecord(raw)
  return {
    email: asString(data.email),
    phone: asString(data.phone),
    website: asString(data.website),
    addressLine1: asString(data.addressLine1),
    addressLine2: asString(data.addressLine2),
    city: asString(data.city),
    region: asString(data.region),
    postalCode: asString(data.postalCode),
    country: asString(data.country),
  }
}

function parseProfile(raw: unknown): UserProfile {
  const data = asRecord(raw)
  return {
    uid: asString(data.uid),
    displayName: asString(data.displayName),
    email: asString(data.email),
    photoURL: asNullableString(data.photoURL),
    createdAt: asNullableString(data.createdAt),
    updatedAt: asNullableString(data.updatedAt),
  }
}

export function parseWorkspaceData(raw: unknown): WorkspaceData {
  const data = asRecord(raw)
  const rawFirms = Array.isArray(data.firms) ? data.firms : []
  const firms = rawFirms.map((entry) => {
    const firm = asRecord(entry)
    return {
      id: asString(firm.id),
      displayName: asString(firm.displayName),
      slug: asString(firm.slug),
      timezone: asString(firm.timezone, 'UTC'),
      locale: asString(firm.locale, 'en-US'),
      contact: parseContact(firm.contact),
      status: asString(firm.status, 'active'),
      role: asString(firm.role, 'staff') as FirmRole,
      createdAt: asNullableString(firm.createdAt),
    }
  })
  return { profile: parseProfile(data.profile), firms }
}

export async function ensureUserProfile(displayName?: string): Promise<UserProfile> {
  const response = await callFunction<{ profile: unknown }>(
    'ensureUserProfile',
    displayName ? { displayName } : {},
  )
  return parseProfile(response.profile)
}

export async function fetchMyWorkspace(): Promise<WorkspaceData> {
  const response = await callFunction<unknown>('listMyFirms', {})
  return parseWorkspaceData(response)
}

export async function createFirm(
  input: CreateFirmInput,
): Promise<{ firmId: string; firm: FirmSummary }> {
  return callFunction<{ firmId: string; firm: FirmSummary }>('createFirm', input)
}

export async function updateFirmSettings(input: UpdateFirmSettingsInput): Promise<void> {
  await callFunction<unknown>('updateFirmSettings', input)
  invalidateFirmQueries(input.firmId)
}

export async function fetchFirmTeam(firmId: string): Promise<TeamData> {
  const raw = await callFunction<{
    callerRole?: unknown
    members?: unknown
    invitations?: unknown
  }>('listFirmTeam', { firmId })
  const members = Array.isArray(raw.members)
    ? raw.members.map((entry) => {
        const member = asRecord(entry)
        return {
          uid: asString(member.uid),
          email: asString(member.email),
          displayName: asString(member.displayName),
          role: asString(member.role, 'staff') as FirmRole,
          status: asString(member.status, 'active'),
          joinedAt: asNullableString(member.joinedAt),
          createdAt: asNullableString(member.createdAt),
          updatedAt: asNullableString(member.updatedAt),
        }
      })
    : []
  const invitations = Array.isArray(raw.invitations)
    ? raw.invitations.map((entry) => {
        const invitation = asRecord(entry)
        return {
          id: asString(invitation.id),
          invitedEmail: asString(invitation.invitedEmail),
          role: asString(invitation.role, 'staff') as AssignableFirmRole,
          status: asString(invitation.status, 'pending'),
          expiresAt: asNullableString(invitation.expiresAt),
          invitedAt: asNullableString(invitation.invitedAt),
          createdAt: asNullableString(invitation.createdAt),
        }
      })
    : []
  return {
    callerRole: asString(raw.callerRole, 'staff') as FirmRole,
    members,
    invitations,
  }
}

export async function createFirmInvitation(input: {
  firmId: string
  email: string
  role: AssignableFirmRole
}): Promise<CreatedInvitation> {
  const result = await callFunction<CreatedInvitation>('createFirmInvitation', input)
  invalidateFirmQueries(input.firmId)
  return result
}

export async function revokeFirmInvitation(input: {
  firmId: string
  invitationId: string
}): Promise<void> {
  await callFunction<unknown>('revokeFirmInvitation', input)
  invalidateFirmQueries(input.firmId)
}

export async function fetchInvitationPreview(token: string): Promise<InvitationPreview> {
  const raw = await callFunction<{ invitation?: unknown }>('getInvitationPreview', { token })
  const invitation = asRecord(raw.invitation)
  return {
    firmId: asString(invitation.firmId),
    firmDisplayName: asString(invitation.firmDisplayName),
    role: asString(invitation.role),
    invitedEmail: asString(invitation.invitedEmail),
    status: asString(invitation.status, 'pending'),
    expiresAt: asNullableString(invitation.expiresAt),
  }
}

export async function acceptFirmInvitation(
  token: string,
): Promise<{ firmId: string; firm: FirmSummary; replayed: boolean }> {
  const raw = await callFunction<{ firmId?: unknown; firm?: unknown; replayed?: unknown }>(
    'acceptFirmInvitation',
    { token },
  )
  const firm = asRecord(raw.firm)
  const firmId = asString(raw.firmId)
  if (firmId) invalidateFirmQueries(firmId)
  return {
    firmId,
    firm: {
      id: asString(firm.id, asString(raw.firmId)),
      displayName: asString(firm.displayName),
      slug: asString(firm.slug),
      timezone: asString(firm.timezone, 'UTC'),
      locale: asString(firm.locale, 'en-US'),
      contact: parseContact(firm.contact),
      status: asString(firm.status, 'active'),
      role: asString(firm.role, 'staff') as FirmRole,
      createdAt: asNullableString(firm.createdAt),
    },
    replayed: raw.replayed === true,
  }
}

export async function updateMemberRole(input: {
  firmId: string
  memberUid: string
  role: AssignableFirmRole
}): Promise<void> {
  await callFunction<unknown>('updateMemberRole', input)
  invalidateFirmQueries(input.firmId)
}

export async function setMemberStatus(input: {
  firmId: string
  memberUid: string
  action: 'suspend' | 'reactivate' | 'remove'
}): Promise<void> {
  const name =
    input.action === 'suspend'
      ? 'suspendMember'
      : input.action === 'reactivate'
        ? 'reactivateMember'
        : 'removeMember'
  await callFunction<unknown>(name, { firmId: input.firmId, memberUid: input.memberUid })
  invalidateFirmQueries(input.firmId)
}

export async function transferFirmOwnership(input: {
  firmId: string
  memberUid: string
}): Promise<void> {
  await callFunction<unknown>('transferFirmOwnership', input)
  invalidateFirmQueries(input.firmId)
}

export async function revokeMySessions(): Promise<void> {
  await callFunction<unknown>('revokeMySessions', {})
}

export async function fetchFirmAuditEvents(firmId: string, limit = 10): Promise<FirmAuditEvent[]> {
  const raw = await callFunction<{ events?: unknown }>('listFirmAuditEvents', { firmId, limit })
  if (!Array.isArray(raw.events)) return []
  return raw.events.map((entry) => {
    const event = asRecord(entry)
    return {
      id: asString(event.id),
      actorUid: asString(event.actorUid),
      actorLabel: asString(event.actorLabel, 'Firm member'),
      action: asString(event.action),
      resourceType: asString(event.resourceType),
      resourceId: asString(event.resourceId),
      result: asString(event.result, 'success'),
      createdAt: asNullableString(event.createdAt),
    }
  })
}

export async function leaveFirm(firmId: string): Promise<void> {
  await callFunction<unknown>('leaveFirm', { firmId })
  invalidateFirmQueries(firmId)
}

export function emptyFirmContact(): FirmContact {
  return { ...EMPTY_FIRM_CONTACT }
}
