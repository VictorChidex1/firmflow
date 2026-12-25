import type {
  CreateFirmInput,
  FirmRole,
  FirmMemberStatus,
  AssignableFirmRole,
  UpdateFirmSettingsInput,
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
  status: string
  role: FirmRole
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
      status: asString(firm.status, 'active'),
      role: asString(firm.role, 'staff') as FirmRole,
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
  return callFunction<CreatedInvitation>('createFirmInvitation', input)
}

export async function revokeFirmInvitation(input: {
  firmId: string
  invitationId: string
}): Promise<void> {
  await callFunction<unknown>('revokeFirmInvitation', input)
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
  return {
    firmId: asString(raw.firmId),
    firm: {
      id: asString(firm.id, asString(raw.firmId)),
      displayName: asString(firm.displayName),
      slug: asString(firm.slug),
      timezone: asString(firm.timezone, 'UTC'),
      status: asString(firm.status, 'active'),
      role: asString(firm.role, 'staff') as FirmRole,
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
}

export async function transferFirmOwnership(input: {
  firmId: string
  memberUid: string
}): Promise<void> {
  await callFunction<unknown>('transferFirmOwnership', input)
}
