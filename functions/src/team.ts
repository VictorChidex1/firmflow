import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

import { CALLABLE_OPTIONS } from './callable-options'
import {
  type AssignableRole,
  type FirmRoleValue,
  asString,
  assertActiveMembershipSnapshots,
  auditEventDoc,
  canInviteRole,
  canManageMemberRole,
  dataOf,
  generateInvitationToken,
  getDb,
  hashInvitationToken,
  invitationExpiryDate,
  normalizeEmail,
  asRecord,
  parseInput,
  requireActiveMember,
  requireAuth,
  requireRole,
  requireVerifiedAuth,
  timestampToIso,
} from './tenancy'
import {
  ASSIGNABLE_FIRM_ROLES,
  invitationIdSchema,
  invitationTokenSchema,
  inviteMemberSchema,
  leaveFirmSchema,
  listFirmAuditEventsSchema,
  listFirmTeamSchema,
  memberUidSchema,
  transferOwnershipSchema,
  updateMemberRoleSchema,
} from './tenancy-schema'

function memberClient(doc: { id: string; data: Record<string, unknown> }) {
  return {
    uid: doc.id,
    email: asString(doc.data.email),
    displayName: asString(doc.data.displayName),
    role: asString(doc.data.role, 'staff'),
    status: asString(doc.data.status, 'active'),
    joinedAt: timestampToIso(doc.data.joinedAt),
    createdAt: timestampToIso(doc.data.createdAt),
    updatedAt: timestampToIso(doc.data.updatedAt),
  }
}

function invitationClient(doc: { id: string; data: Record<string, unknown> }) {
  return {
    id: doc.id,
    invitedEmail: asString(doc.data.invitedEmail),
    role: asString(doc.data.role),
    status: invitationStatus(doc.data),
    expiresAt: timestampToIso(doc.data.expiresAt),
    invitedAt: timestampToIso(doc.data.invitedAt),
    createdAt: timestampToIso(doc.data.createdAt),
  }
}

function invitationStatus(data: Record<string, unknown>, now = Date.now()): string {
  const status = asString(data.status, 'pending')
  if (status === 'pending') {
    const expiresAt = data.expiresAt
    if (expiresAt instanceof Timestamp && expiresAt.toMillis() <= now) return 'expired'
  }
  return status
}

/** Lists members (active + suspended) and, for owner/admin, pending invitations. */
export const listFirmTeam = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(listFirmTeamSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)

  const membersSnap = await context.firmRef.collection('members').get()
  const members = membersSnap.docs
    .map((doc) => memberClient({ id: doc.id, data: dataOf(doc) }))
    .filter((member) => member.status !== 'removed')
    .sort((a, b) => a.email.localeCompare(b.email))

  let invitations: ReturnType<typeof invitationClient>[] = []
  if (context.role === 'owner' || context.role === 'admin') {
    const invitationsSnap = await context.firmRef.collection('invitations').get()
    invitations = invitationsSnap.docs
      .map((doc) => invitationClient({ id: doc.id, data: dataOf(doc) }))
      .filter((invitation) => invitation.status === 'pending')
      .sort((a, b) => a.invitedEmail.localeCompare(b.invitedEmail))
  }

  return {
    callerRole: context.role,
    members,
    invitations,
  }
})

/** Creates a one-time, expiring invitation link. No email is sent in this phase. */
export const createFirmInvitation = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(inviteMemberSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const role = parsed.role as AssignableRole

  if (!canInviteRole(context.role, role)) {
    throw new HttpsError('permission-denied', 'Your role cannot invite that member role.')
  }
  const email = normalizeEmail(parsed.email)

  const existingMember = await context.firmRef
    .collection('members')
    .where('email', '==', email)
    .limit(1)
    .get()
  if (existingMember.docs.some((doc) => asString(dataOf(doc).status) !== 'removed')) {
    throw new HttpsError('already-exists', 'A member with this email already belongs to the firm.')
  }

  const existingInvites = await context.firmRef
    .collection('invitations')
    .where('invitedEmail', '==', email)
    .get()
  const now = Date.now()
  const hasPending = existingInvites.docs.some((doc) => {
    const data = dataOf(doc)
    return invitationStatus(data, now) === 'pending'
  })
  if (hasPending) {
    throw new HttpsError('already-exists', 'A pending invitation already exists for this email.')
  }

  const token = generateInvitationToken()
  const tokenHash = hashInvitationToken(token)
  const invitationRef = context.firmRef.collection('invitations').doc()
  const expiresAt = invitationExpiryDate(now)
  const auditRef = context.firmRef.collection('auditEvents').doc()

  await db.runTransaction(async (transaction) => {
    transaction.set(invitationRef, {
      invitedEmail: email,
      role,
      status: 'pending',
      tokenHash,
      expiresAt: Timestamp.fromDate(expiresAt),
      invitedBy: caller.uid,
      invitedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'invitation.created',
        resourceType: 'invitation',
        resourceId: invitationRef.id,
        safeMetadata: { role },
      }),
    )
  })

  return {
    invitation: {
      id: invitationRef.id,
      invitedEmail: email,
      role,
      status: 'pending',
      expiresAt: expiresAt.toISOString(),
    },
    token,
  }
})

/** Revokes a pending invitation (owner any; admin only manager/staff invitations). */
export const revokeFirmInvitation = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(invitationIdSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  requireRole(context.role, ['owner', 'admin'])

  const invitationRef = context.firmRef.collection('invitations').doc(parsed.invitationId)
  const auditRef = context.firmRef.collection('auditEvents').doc()

  await db.runTransaction(async (transaction) => {
    const invitationSnap = await transaction.get(invitationRef)
    if (!invitationSnap.exists) {
      throw new HttpsError('not-found', 'Invitation not found.')
    }
    const data = dataOf(invitationSnap)
    const role = asString(data.role) as AssignableRole
    if (!canInviteRole(context.role, role)) {
      throw new HttpsError('permission-denied', 'Your role cannot revoke that invitation.')
    }
    if (invitationStatus(data) !== 'pending') {
      throw new HttpsError('failed-precondition', 'Only pending invitations can be revoked.')
    }
    transaction.set(
      invitationRef,
      {
        status: 'revoked',
        revokedBy: caller.uid,
        revokedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'invitation.revoked',
        resourceType: 'invitation',
        resourceId: invitationRef.id,
        safeMetadata: { role },
      }),
    )
  })

  return { invitationId: parsed.invitationId, status: 'revoked' }
})

/** Signed-in holder can preview an invitation; the token itself is the bearer secret. */
export const getInvitationPreview = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAuth(request)
  const parsed = parseInput(invitationTokenSchema, request.data ?? {})
  const db = getDb()
  const tokenHash = hashInvitationToken(parsed.token)
  const snap = await db
    .collectionGroup('invitations')
    .where('tokenHash', '==', tokenHash)
    .limit(1)
    .get()
  if (snap.empty) {
    throw new HttpsError('not-found', 'Invitation not found.')
  }
  const doc = snap.docs[0]!
  const firmRef = doc.ref.parent.parent
  if (!firmRef) {
    throw new HttpsError('not-found', 'Invitation not found.')
  }
  const firmSnap = await firmRef.get()
  if (!firmSnap.exists || asString(dataOf(firmSnap).status) !== 'active') {
    throw new HttpsError('failed-precondition', 'This workspace is no longer active.')
  }
  const data = dataOf(doc)
  return {
    invitation: {
      firmId: firmRef.id,
      firmDisplayName: asString(dataOf(firmSnap).displayName),
      role: asString(data.role),
      invitedEmail: asString(data.invitedEmail),
      status: invitationStatus(data),
      expiresAt: timestampToIso(data.expiresAt),
    },
  }
})

/** Accepts a one-time invitation for the matching verified email. */
export const acceptFirmInvitation = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(invitationTokenSchema, request.data ?? {})
  const db = getDb()
  const tokenHash = hashInvitationToken(parsed.token)
  const lookup = await db
    .collectionGroup('invitations')
    .where('tokenHash', '==', tokenHash)
    .limit(1)
    .get()
  if (lookup.empty) {
    throw new HttpsError('not-found', 'Invitation not found.')
  }
  const invitationDoc = lookup.docs[0]!
  const firmRef = invitationDoc.ref.parent.parent
  if (!firmRef) {
    throw new HttpsError('not-found', 'Invitation not found.')
  }
  const invitationRef = invitationDoc.ref
  const memberRef = firmRef.collection('members').doc(caller.uid)
  const userRef = db.collection('users').doc(caller.uid)
  const auditRef = firmRef.collection('auditEvents').doc()
  const callerEmail = normalizeEmail(caller.email)

  const result = await db.runTransaction(async (transaction) => {
    const [invitationSnap, firmSnap, memberSnap, userSnap] = await transaction.getAll(
      invitationRef,
      firmRef,
      memberRef,
      userRef,
    )
    if (!invitationSnap.exists) {
      throw new HttpsError('not-found', 'Invitation not found.')
    }
    const invitation = dataOf(invitationSnap)
    const firm = dataOf(firmSnap)
    if (!firmSnap.exists || asString(firm.status) !== 'active') {
      throw new HttpsError('failed-precondition', 'This workspace is no longer active.')
    }
    const status = invitationStatus(invitation)
    if (status === 'accepted' && invitation.acceptedBy === caller.uid && memberSnap.exists) {
      const existingMember = dataOf(memberSnap)
      if (existingMember.status === 'active') {
        return {
          firmId: firmRef.id,
          firm: {
            id: firmRef.id,
            displayName: asString(firm.displayName),
            slug: asString(firm.slug),
            timezone: asString(firm.timezone, 'UTC'),
            status: 'active',
            role: asString(existingMember.role, 'staff'),
          },
          replayed: true,
        }
      }
    }
    if (status !== 'pending') {
      throw new HttpsError(
        'failed-precondition',
        status === 'expired'
          ? 'This invitation has expired.'
          : 'This invitation is no longer valid.',
      )
    }
    if (normalizeEmail(asString(invitation.invitedEmail)) !== callerEmail) {
      throw new HttpsError(
        'permission-denied',
        'This invitation was issued for a different email address.',
      )
    }
    const role = asString(invitation.role) as AssignableRole
    if (!ASSIGNABLE_FIRM_ROLES.includes(role)) {
      throw new HttpsError('failed-precondition', 'This invitation has an invalid role.')
    }
    if (memberSnap.exists) {
      const existingMember = dataOf(memberSnap)
      if (asString(existingMember.status) !== 'removed') {
        throw new HttpsError('already-exists', 'You are already a member of this firm.')
      }
    }
    const profileName = asString(dataOf(userSnap).displayName)
    const displayName = profileName || caller.displayName || caller.email.split('@')[0] || 'Member'

    transaction.set(
      memberRef,
      {
        uid: caller.uid,
        email: callerEmail,
        displayName,
        role,
        status: 'active',
        invitedBy: invitation.invitedBy ?? null,
        invitedAt: invitation.invitedAt ?? null,
        joinedAt: FieldValue.serverTimestamp(),
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      invitationRef,
      {
        status: 'accepted',
        acceptedBy: caller.uid,
        acceptedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'invitation.accepted',
        resourceType: 'invitation',
        resourceId: invitationRef.id,
        safeMetadata: { role },
      }),
    )
    return {
      firmId: firmRef.id,
      firm: {
        id: firmRef.id,
        displayName: asString(firm.displayName),
        slug: asString(firm.slug),
        timezone: asString(firm.timezone, 'UTC'),
        status: 'active',
        role,
      },
      replayed: false,
    }
  })

  return result
})

/** Updates a member's role (owner manages admin/manager/staff; admin manages manager/staff). */
export const updateMemberRole = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(updateMemberRoleSchema, request.data ?? {})
  const db = getDb()
  const firmRef = db.collection('firms').doc(parsed.firmId)
  const callerRef = firmRef.collection('members').doc(caller.uid)
  const targetRef = firmRef.collection('members').doc(parsed.memberUid)
  const auditRef = firmRef.collection('auditEvents').doc()
  const nextRole = parsed.role as AssignableRole

  await db.runTransaction(async (transaction) => {
    const [firmSnap, callerSnap, targetSnap] = await transaction.getAll(
      firmRef,
      callerRef,
      targetRef,
    )
    const access = assertActiveMembershipSnapshots(firmSnap, callerSnap, caller.uid)
    if (!targetSnap.exists) {
      throw new HttpsError('not-found', 'Member not found.')
    }
    const target = dataOf(targetSnap)
    const targetRole = asString(target.role, 'staff') as FirmRoleValue
    if (!canManageMemberRole(access.role, targetRole)) {
      throw new HttpsError('permission-denied', 'Your role cannot change that member.')
    }
    if (asString(target.status) === 'removed') {
      throw new HttpsError('failed-precondition', 'Removed members cannot have roles changed.')
    }
    if (targetRole === nextRole) return
    transaction.set(
      targetRef,
      { role: nextRole, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'member.role_updated',
        resourceType: 'member',
        resourceId: parsed.memberUid,
        safeMetadata: { previousRole: targetRole, role: nextRole },
      }),
    )
  })

  return { memberUid: parsed.memberUid, role: nextRole }
})

async function setMemberStatus(
  request: {
    auth?: {
      uid: string
      token: { email?: string; name?: string; picture?: string; email_verified?: boolean }
    }
    data?: unknown
  },
  nextStatus: 'active' | 'suspended' | 'removed',
  auditAction: string,
) {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(memberUidSchema, request.data ?? {})
  const db = getDb()
  const firmRef = db.collection('firms').doc(parsed.firmId)
  const callerRef = firmRef.collection('members').doc(caller.uid)
  const targetRef = firmRef.collection('members').doc(parsed.memberUid)
  const auditRef = firmRef.collection('auditEvents').doc()

  await db.runTransaction(async (transaction) => {
    const [firmSnap, callerSnap, targetSnap] = await transaction.getAll(
      firmRef,
      callerRef,
      targetRef,
    )
    const access = assertActiveMembershipSnapshots(firmSnap, callerSnap, caller.uid)
    if (!targetSnap.exists) {
      throw new HttpsError('not-found', 'Member not found.')
    }
    const target = dataOf(targetSnap)
    const targetRole = asString(target.role, 'staff') as FirmRoleValue
    if (!canManageMemberRole(access.role, targetRole)) {
      throw new HttpsError('permission-denied', 'Your role cannot manage that member.')
    }
    const currentStatus = asString(target.status, 'active')
    if (currentStatus === nextStatus) {
      if (nextStatus === 'removed') return
      throw new HttpsError('failed-precondition', 'That member is already in this state.')
    }
    if (nextStatus === 'active' && currentStatus !== 'suspended') {
      throw new HttpsError('failed-precondition', 'Only suspended members can be reactivated.')
    }
    if (nextStatus === 'suspended' && currentStatus !== 'active') {
      throw new HttpsError('failed-precondition', 'Only active members can be suspended.')
    }
    transaction.set(
      targetRef,
      { status: nextStatus, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: auditAction,
        resourceType: 'member',
        resourceId: parsed.memberUid,
        safeMetadata: { role: targetRole, status: nextStatus },
      }),
    )
  })

  return { memberUid: parsed.memberUid, status: nextStatus }
}

export const suspendMember = onCall(CALLABLE_OPTIONS, (request) =>
  setMemberStatus(request, 'suspended', 'member.suspended'),
)

export const reactivateMember = onCall(CALLABLE_OPTIONS, (request) =>
  setMemberStatus(request, 'active', 'member.reactivated'),
)

export const removeMember = onCall(CALLABLE_OPTIONS, (request) =>
  setMemberStatus(request, 'removed', 'member.removed'),
)

/** Owner-only ownership transfer; the previous owner becomes an admin. */
export const transferFirmOwnership = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(transferOwnershipSchema, request.data ?? {})
  if (parsed.memberUid === caller.uid) {
    throw new HttpsError('failed-precondition', 'You already own this firm.')
  }
  const db = getDb()
  const firmRef = db.collection('firms').doc(parsed.firmId)
  const callerRef = firmRef.collection('members').doc(caller.uid)
  const targetRef = firmRef.collection('members').doc(parsed.memberUid)
  const auditRef = firmRef.collection('auditEvents').doc()

  await db.runTransaction(async (transaction) => {
    const [firmSnap, callerSnap, targetSnap] = await transaction.getAll(
      firmRef,
      callerRef,
      targetRef,
    )
    const access = assertActiveMembershipSnapshots(firmSnap, callerSnap, caller.uid)
    requireRole(access.role, ['owner'], 'Only the firm owner can transfer ownership.')
    if (!targetSnap.exists) {
      throw new HttpsError('not-found', 'Member not found.')
    }
    const target = dataOf(targetSnap)
    if (asString(target.status) !== 'active') {
      throw new HttpsError(
        'failed-precondition',
        'Ownership can only transfer to an active member.',
      )
    }
    if (asString(target.role) === 'owner') {
      throw new HttpsError('failed-precondition', 'That member is already an owner.')
    }
    transaction.set(
      firmRef,
      { ownerUid: parsed.memberUid, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    transaction.set(
      targetRef,
      { role: 'owner', updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    transaction.set(
      callerRef,
      { role: 'admin', updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'ownership.transferred',
        resourceType: 'firm',
        resourceId: parsed.firmId,
        safeMetadata: { fromUid: caller.uid, toUid: parsed.memberUid },
      }),
    )
  })

  return { firmId: parsed.firmId, ownerUid: parsed.memberUid, previousOwnerRole: 'admin' }
})

/** Owner/admin-only bounded recent administrative audit trail. */
export const listFirmAuditEvents = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(listFirmAuditEventsSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  requireRole(context.role, ['owner', 'admin'])

  const limit = parsed.limit ?? 10
  const snapshot = await context.firmRef
    .collection('auditEvents')
    .orderBy('createdAt', 'desc')
    .limit(limit)
    .get()

  const actorUids = [
    ...new Set(
      snapshot.docs.map((doc) => asString(dataOf(doc).actorUid)).filter((uid) => uid.length > 0),
    ),
  ]
  const actorLabels = new Map<string, string>()
  await Promise.all(
    actorUids.map(async (uid) => {
      const memberSnap = await context.firmRef.collection('members').doc(uid).get()
      const member = dataOf(memberSnap)
      const label = asString(member.displayName) || asString(member.email) || 'Firm member'
      actorLabels.set(uid, memberSnap.exists ? label : 'Firm member')
    }),
  )

  return {
    events: snapshot.docs.map((doc) => {
      const data = dataOf(doc)
      const actorUid = asString(data.actorUid)
      return {
        id: doc.id,
        actorUid,
        actorLabel: actorLabels.get(actorUid) ?? 'Firm member',
        action: asString(data.action),
        resourceType: asString(data.resourceType),
        resourceId: asString(data.resourceId),
        result: asString(data.result, 'success'),
        safeMetadata: asRecord(data.safeMetadata),
        createdAt: timestampToIso(data.createdAt),
      }
    }),
  }
})

/** Non-owner active member voluntarily leaves the firm; owner must transfer ownership first. */
export const leaveFirm = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(leaveFirmSchema, request.data ?? {})
  const db = getDb()
  const firmRef = db.collection('firms').doc(parsed.firmId)
  const memberRef = firmRef.collection('members').doc(caller.uid)
  const auditRef = firmRef.collection('auditEvents').doc()

  await db.runTransaction(async (transaction) => {
    const [firmSnap, memberSnap] = await transaction.getAll(firmRef, memberRef)
    const access = assertActiveMembershipSnapshots(firmSnap, memberSnap, caller.uid)
    if (access.role === 'owner') {
      throw new HttpsError(
        'failed-precondition',
        'Transfer ownership on the Team page before leaving this firm.',
      )
    }
    transaction.set(
      memberRef,
      { status: 'removed', updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'member.left',
        resourceType: 'member',
        resourceId: caller.uid,
        safeMetadata: { role: access.role },
      }),
    )
  })

  return { firmId: parsed.firmId, left: true }
})
