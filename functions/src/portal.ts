import { getAuth } from 'firebase-admin/auth'
import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import type { DocumentSnapshot } from 'firebase-admin/firestore'
import { getStorage } from 'firebase-admin/storage'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

import { CALLABLE_OPTIONS } from './callable-options'
import {
  PORTAL_ALLOWED_MIME_TYPES,
  PORTAL_MAX_UPLOAD_BYTES,
  cancelClientDocumentRequestSchema,
  clientPortalAdminStateSchema,
  clientPortalGrantSchema,
  clientPortalInviteIdSchema,
  clientPortalInviteSchema,
  createClientDocumentRequestSchema,
  getClientPortalContextSchema,
  portalTokenSchema,
  prepareClientPortalUploadSchema,
  reviewClientPortalDocumentSchema,
  submitClientPortalDocumentSchema,
  submitClientPortalStepSchema,
} from './portal-schema'
import {
  asString,
  auditEventDoc,
  dataOf,
  generateInvitationToken,
  getDb,
  hashInvitationToken,
  invitationExpiryDate,
  normalizeEmail,
  parseInput,
  requireActiveMember,
  requireAuth,
  requireVerifiedAuth,
  timestampToIso,
} from './tenancy'

const MANAGE_ROLES = ['owner', 'admin', 'manager'] as const
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

function canManage(role: string): boolean {
  return (MANAGE_ROLES as readonly string[]).includes(role)
}

function portalInvitationStatus(data: Record<string, unknown>, now = Date.now()): string {
  const status = asString(data.status, 'pending')
  if (status === 'pending' && data.expiresAt instanceof Timestamp) {
    if (data.expiresAt.toMillis() <= now) return 'expired'
  }
  return status
}

function safeFileName(fileName: string): string {
  const cleaned = fileName
    .trim()
    .replace(/[\\/]/g, '-')
    .replace(/[^A-Za-z0-9._ -]/g, '_')
    .replace(/\s+/g, ' ')
    .slice(0, 120)
  return cleaned || 'document'
}

function parseOptionalTimestamp(value: string | null | undefined): Timestamp | null {
  if (!value) return null
  const millis = Date.parse(value)
  return Number.isNaN(millis) ? null : Timestamp.fromMillis(millis)
}

async function getFirmAndClient(db: ReturnType<typeof getDb>, firmId: string, clientId: string) {
  const firmRef = db.collection('firms').doc(firmId)
  const [firmSnap, clientSnap] = await Promise.all([
    firmRef.get(),
    firmRef.collection('clients').doc(clientId).get(),
  ])
  if (!firmSnap.exists || asString(dataOf(firmSnap).status) !== 'active') {
    throw new HttpsError('failed-precondition', 'This firm is not active.')
  }
  if (!clientSnap.exists) throw new HttpsError('not-found', 'Client not found.')
  return { firmRef, firmSnap, clientRef: clientSnap.ref, clientSnap }
}

async function requirePortalGrant(
  db: ReturnType<typeof getDb>,
  uid: string,
  firmId: string,
  clientId: string,
) {
  const firmRef = db.collection('firms').doc(firmId)
  const [firmSnap, grantSnap, clientSnap] = await Promise.all([
    firmRef.get(),
    firmRef.collection('portalGrants').doc(uid).get(),
    firmRef.collection('clients').doc(clientId).get(),
  ])
  if (!firmSnap.exists || asString(dataOf(firmSnap).status) !== 'active') {
    throw new HttpsError('permission-denied', 'This firm is not active.')
  }
  if (!grantSnap.exists || asString(dataOf(grantSnap).status) !== 'active') {
    throw new HttpsError('permission-denied', 'You do not have Client Portal access.')
  }
  const grant = dataOf(grantSnap)
  if (asString(grant.clientId) !== clientId) {
    throw new HttpsError('permission-denied', 'You do not have access to this client record.')
  }
  if (!clientSnap.exists || asString(dataOf(clientSnap).status) === 'archived') {
    throw new HttpsError('permission-denied', 'This client record is not available.')
  }
  return { firmRef, grant, clientRef: clientSnap.ref, clientSnap }
}

function invitationAdminClient(snap: DocumentSnapshot) {
  const data = dataOf(snap)
  return {
    id: snap.id,
    clientId: asString(data.clientId),
    invitedEmail: asString(data.invitedEmail),
    status: portalInvitationStatus(data),
    expiresAt: timestampToIso(data.expiresAt),
    createdAt: timestampToIso(data.createdAt),
  }
}

function grantAdminClient(snap: DocumentSnapshot) {
  const data = dataOf(snap)
  return {
    uid: snap.id,
    clientId: asString(data.clientId),
    email: asString(data.email),
    status: asString(data.status, 'active'),
    acceptedAt: timestampToIso(data.acceptedAt),
    createdAt: timestampToIso(data.createdAt),
  }
}

function submissionClient(snap: DocumentSnapshot) {
  const data = dataOf(snap)
  return {
    id: snap.id,
    fileName: asString(data.fileName),
    contentType: asString(data.contentType),
    size: typeof data.size === 'number' ? data.size : 0,
    storagePath: asString(data.storagePath),
    status: asString(data.status, 'submitted'),
    reviewNote: asString(data.reviewNote),
    uploadedByType: asString(data.uploadedByType, 'client'),
    createdAt: timestampToIso(data.createdAt),
    reviewedAt: timestampToIso(data.reviewedAt),
  }
}

function requestAdminClient(
  snap: DocumentSnapshot,
  submissions: Array<ReturnType<typeof submissionClient>>,
) {
  const data = dataOf(snap)
  return {
    id: snap.id,
    title: asString(data.title),
    instructions: asString(data.instructions),
    status: asString(data.status, 'requested'),
    dueAt: timestampToIso(data.dueAt),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    submissions,
  }
}

function requestClient(
  snap: DocumentSnapshot,
  submissions: Array<ReturnType<typeof submissionClient>>,
) {
  return requestAdminClient(snap, submissions)
}

async function writeClientActivity(
  clientRef: DocumentSnapshot['ref'],
  input: {
    type: string
    actorUid: string
    actorLabel: string
    summary: string
    metadata?: Record<string, unknown>
  },
) {
  await clientRef.collection('activity').add({
    type: input.type,
    actorUid: input.actorUid,
    actorLabel: input.actorLabel,
    summary: input.summary,
    metadata: input.metadata ?? {},
    createdAt: FieldValue.serverTimestamp(),
  })
}

// ---------------------------------------------------------------------------
// Firm-side Client Portal administration
// ---------------------------------------------------------------------------

export const getClientPortalAdminState = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(clientPortalAdminStateSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const { clientSnap } = await getFirmAndClient(db, parsed.firmId, parsed.clientId)
  const clientData = dataOf(clientSnap)

  const [invitesSnap, grantsSnap, requestsSnap] = await Promise.all([
    context.firmRef
      .collection('clientPortalInvites')
      .where('clientId', '==', parsed.clientId)
      .get(),
    context.firmRef.collection('portalGrants').where('clientId', '==', parsed.clientId).get(),
    clientSnap.ref.collection('documentRequests').orderBy('createdAt', 'desc').limit(50).get(),
  ])

  const documentRequests = await Promise.all(
    requestsSnap.docs.map(async (doc) => {
      const submissionsSnap = await doc.ref
        .collection('submissions')
        .orderBy('createdAt', 'desc')
        .limit(10)
        .get()
      return requestAdminClient(doc, submissionsSnap.docs.map(submissionClient))
    }),
  )

  return {
    clientEmail: asString(clientData.email),
    invitations: invitesSnap.docs
      .map(invitationAdminClient)
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')),
    grants: grantsSnap.docs
      .map(grantAdminClient)
      .sort((a, b) => (b.createdAt ?? '').localeCompare(a.createdAt ?? '')),
    documentRequests,
  }
})

export const createClientPortalInvitation = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(clientPortalInviteSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role)) {
    throw new HttpsError('permission-denied', 'Your role cannot manage Client Portal access.')
  }
  const { clientSnap } = await getFirmAndClient(db, parsed.firmId, parsed.clientId)
  const email = normalizeEmail(asString(dataOf(clientSnap).email))
  if (!email || !EMAIL_PATTERN.test(email)) {
    throw new HttpsError(
      'failed-precondition',
      'Add a valid email address to this client before inviting them to the Client Portal.',
    )
  }

  const [grantsSnap, invitesSnap] = await Promise.all([
    context.firmRef.collection('portalGrants').where('clientId', '==', parsed.clientId).get(),
    context.firmRef
      .collection('clientPortalInvites')
      .where('clientId', '==', parsed.clientId)
      .get(),
  ])
  if (grantsSnap.docs.some((doc) => asString(dataOf(doc).status) === 'active')) {
    throw new HttpsError('already-exists', 'This client already has active Client Portal access.')
  }
  const now = Date.now()
  if (
    invitesSnap.docs.some(
      (doc) =>
        normalizeEmail(asString(dataOf(doc).invitedEmail)) === email &&
        portalInvitationStatus(dataOf(doc), now) === 'pending',
    )
  ) {
    throw new HttpsError(
      'already-exists',
      'A pending Client Portal invitation already exists for this email.',
    )
  }

  const token = generateInvitationToken()
  const tokenHash = hashInvitationToken(token)
  const expiresAt = invitationExpiryDate(now)
  const invitationRef = context.firmRef.collection('clientPortalInvites').doc()
  await db.runTransaction(async (transaction) => {
    transaction.set(invitationRef, {
      clientId: parsed.clientId,
      invitedEmail: email,
      status: 'pending',
      tokenHash,
      expiresAt: Timestamp.fromDate(expiresAt),
      invitedBy: caller.uid,
      invitedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(
      context.firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'portal.invitation_created',
        resourceType: 'clientPortalInvite',
        resourceId: invitationRef.id,
        safeMetadata: { clientId: parsed.clientId },
      }),
    )
  })

  return {
    invitation: {
      id: invitationRef.id,
      clientId: parsed.clientId,
      invitedEmail: email,
      status: 'pending',
      expiresAt: expiresAt.toISOString(),
    },
    token,
  }
})

export const revokeClientPortalInvitation = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(clientPortalInviteIdSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role)) {
    throw new HttpsError('permission-denied', 'Your role cannot manage Client Portal access.')
  }
  const invitationRef = context.firmRef.collection('clientPortalInvites').doc(parsed.invitationId)
  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(invitationRef)
    if (!snap.exists) throw new HttpsError('not-found', 'Client Portal invitation not found.')
    if (portalInvitationStatus(dataOf(snap)) !== 'pending') {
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
      context.firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'portal.invitation_revoked',
        resourceType: 'clientPortalInvite',
        resourceId: invitationRef.id,
        safeMetadata: { clientId: asString(dataOf(snap).clientId) },
      }),
    )
  })
  return { revoked: true }
})

export const revokeClientPortalGrant = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(clientPortalGrantSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role)) {
    throw new HttpsError('permission-denied', 'Your role cannot manage Client Portal access.')
  }
  const grantRef = context.firmRef.collection('portalGrants').doc(parsed.uid)
  const grantSnap = await grantRef.get()
  if (!grantSnap.exists) throw new HttpsError('not-found', 'Client Portal access grant not found.')
  const clientId = asString(dataOf(grantSnap).clientId)
  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(grantRef)
    if (!snap.exists) throw new HttpsError('not-found', 'Client Portal access grant not found.')
    if (asString(dataOf(snap).status) !== 'active') {
      throw new HttpsError('failed-precondition', 'Client Portal access is already inactive.')
    }
    transaction.set(
      grantRef,
      {
        status: 'revoked',
        revokedBy: caller.uid,
        revokedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      context.firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'portal.access_revoked',
        resourceType: 'portalGrant',
        resourceId: parsed.uid,
        safeMetadata: { clientId },
      }),
    )
  })
  try {
    const activeGrants = await db
      .collectionGroup('portalGrants')
      .where('uid', '==', parsed.uid)
      .get()
    const stillActive = activeGrants.docs.some(
      (doc) => doc.id !== parsed.uid && asString(dataOf(doc).status) === 'active',
    )
    const auth = getAuth()
    const user = await auth.getUser(parsed.uid)
    if (!stillActive && user.customClaims?.portalClient) {
      await auth.setCustomUserClaims(parsed.uid, { ...user.customClaims, portalClient: false })
    }
  } catch {
    // Claim cleanup is best-effort; server-side grant checks remain authoritative.
  }
  return { revoked: true }
})

export const createClientDocumentRequest = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(createClientDocumentRequestSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role)) {
    throw new HttpsError('permission-denied', 'Your role cannot create document requests.')
  }
  const { clientRef } = await getFirmAndClient(db, parsed.firmId, parsed.clientId)
  const requestRef = clientRef.collection('documentRequests').doc()
  const dueAt = parseOptionalTimestamp(parsed.dueAt)
  await db.runTransaction(async (transaction) => {
    transaction.set(requestRef, {
      clientId: parsed.clientId,
      title: parsed.title,
      instructions: parsed.instructions,
      status: 'requested',
      dueAt,
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(
      context.firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'portal.document_requested',
        resourceType: 'clientDocumentRequest',
        resourceId: requestRef.id,
        safeMetadata: { clientId: parsed.clientId },
      }),
    )
  })
  const saved = await requestRef.get()
  await writeClientActivity(clientRef, {
    type: 'portal_document_requested',
    actorUid: caller.uid,
    actorLabel: caller.email || 'Firm member',
    summary: `Document requested: ${parsed.title}`,
    metadata: { requestId: requestRef.id },
  })
  return { request: requestAdminClient(saved, []) }
})

export const cancelClientDocumentRequest = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(cancelClientDocumentRequestSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role)) {
    throw new HttpsError('permission-denied', 'Your role cannot cancel document requests.')
  }
  const { clientRef, clientSnap } = await getFirmAndClient(db, parsed.firmId, parsed.clientId)
  const requestRef = clientRef.collection('documentRequests').doc(parsed.requestId)
  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(requestRef)
    if (!snap.exists) throw new HttpsError('not-found', 'Document request not found.')
    const status = asString(dataOf(snap).status, 'requested')
    if (status === 'accepted' || status === 'cancelled') {
      throw new HttpsError('failed-precondition', 'This document request cannot be cancelled.')
    }
    transaction.set(
      requestRef,
      {
        status: 'cancelled',
        cancelledBy: caller.uid,
        cancelledAt: FieldValue.serverTimestamp(),
        updatedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      context.firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'portal.document_request_cancelled',
        resourceType: 'clientDocumentRequest',
        resourceId: parsed.requestId,
        safeMetadata: { clientId: parsed.clientId },
      }),
    )
  })
  const saved = await requestRef.get()
  await writeClientActivity(clientRef, {
    type: 'portal_document_request_cancelled',
    actorUid: caller.uid,
    actorLabel: asString(dataOf(clientSnap).displayName) || 'Firm member',
    summary: `Document request cancelled: ${asString(dataOf(saved).title)}`,
    metadata: { requestId: parsed.requestId },
  })
  return { request: requestAdminClient(saved, []) }
})

export const reviewClientPortalDocument = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(reviewClientPortalDocumentSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role)) {
    throw new HttpsError('permission-denied', 'Your role cannot review client documents.')
  }
  const { clientRef } = await getFirmAndClient(db, parsed.firmId, parsed.clientId)
  const requestRef = clientRef.collection('documentRequests').doc(parsed.requestId)
  const submissionRef = requestRef.collection('submissions').doc(parsed.submissionId)
  await db.runTransaction(async (transaction) => {
    const [submissionSnap, requestSnap] = await transaction.getAll(submissionRef, requestRef)
    if (!submissionSnap.exists) throw new HttpsError('not-found', 'Document submission not found.')
    if (!requestSnap.exists) throw new HttpsError('not-found', 'Document request not found.')
    transaction.set(
      submissionRef,
      {
        status: parsed.decision,
        reviewNote: parsed.decision === 'needs_attention' ? parsed.note : parsed.note || 'Accepted',
        reviewedBy: caller.uid,
        reviewedAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      requestRef,
      {
        status: parsed.decision === 'accepted' ? 'accepted' : 'needs_attention',
        updatedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      context.firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'portal.document_reviewed',
        resourceType: 'clientDocumentSubmission',
        resourceId: parsed.submissionId,
        safeMetadata: { clientId: parsed.clientId, decision: parsed.decision },
      }),
    )
  })
  const freshSubmissions = await requestRef
    .collection('submissions')
    .orderBy('createdAt', 'desc')
    .limit(10)
    .get()
  const freshRequest = await requestRef.get()
  await writeClientActivity(clientRef, {
    type: 'portal_document_reviewed',
    actorUid: caller.uid,
    actorLabel: caller.email || 'Firm member',
    summary:
      parsed.decision === 'accepted'
        ? `Document accepted: ${asString(dataOf(freshRequest).title)}`
        : `Client document needs attention: ${asString(dataOf(freshRequest).title)}`,
    metadata: { requestId: parsed.requestId, submissionId: parsed.submissionId },
  })
  return {
    request: requestAdminClient(freshRequest, freshSubmissions.docs.map(submissionClient)),
  }
})

// ---------------------------------------------------------------------------
// Client-facing portal access + data
// ---------------------------------------------------------------------------

export const getClientPortalInvitationPreview = onCall(CALLABLE_OPTIONS, async (request) => {
  requireAuth(request)
  const parsed = parseInput(portalTokenSchema, request.data ?? {})
  const db = getDb()
  const tokenHash = hashInvitationToken(parsed.token)
  const lookup = await db
    .collectionGroup('clientPortalInvites')
    .where('tokenHash', '==', tokenHash)
    .limit(1)
    .get()
  if (lookup.empty) throw new HttpsError('not-found', 'Client Portal invitation not found.')
  const invitationDoc = lookup.docs[0]!
  const firmRef = invitationDoc.ref.parent.parent
  if (!firmRef) throw new HttpsError('not-found', 'Client Portal invitation not found.')
  const data = dataOf(invitationDoc)
  const [firmSnap, clientSnap] = await Promise.all([
    firmRef.get(),
    firmRef.collection('clients').doc(asString(data.clientId)).get(),
  ])
  if (!firmSnap.exists || asString(dataOf(firmSnap).status) !== 'active') {
    throw new HttpsError('failed-precondition', 'This firm is no longer active.')
  }
  return {
    invitation: {
      firmId: firmRef.id,
      firmDisplayName: asString(dataOf(firmSnap).displayName),
      clientId: asString(data.clientId),
      clientDisplayName: clientSnap.exists ? asString(dataOf(clientSnap).displayName) : 'Client',
      invitedEmail: asString(data.invitedEmail),
      status: portalInvitationStatus(data),
      expiresAt: timestampToIso(data.expiresAt),
    },
  }
})

export const acceptClientPortalInvitation = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(portalTokenSchema, request.data ?? {})
  const db = getDb()
  const tokenHash = hashInvitationToken(parsed.token)
  const lookup = await db
    .collectionGroup('clientPortalInvites')
    .where('tokenHash', '==', tokenHash)
    .limit(1)
    .get()
  if (lookup.empty) throw new HttpsError('not-found', 'Client Portal invitation not found.')
  const invitationDoc = lookup.docs[0]!
  const firmRef = invitationDoc.ref.parent.parent
  if (!firmRef) throw new HttpsError('not-found', 'Client Portal invitation not found.')
  const callerEmail = normalizeEmail(caller.email)
  const invitationRef = invitationDoc.ref
  const grantRef = firmRef.collection('portalGrants').doc(caller.uid)
  const auditRef = firmRef.collection('auditEvents').doc()

  const result = await db.runTransaction(async (transaction) => {
    const [inviteSnap, firmSnap, grantSnap] = await transaction.getAll(
      invitationRef,
      firmRef,
      grantRef,
    )
    if (!inviteSnap.exists) throw new HttpsError('not-found', 'Client Portal invitation not found.')
    const invitation = dataOf(inviteSnap)
    const firm = dataOf(firmSnap)
    if (!firmSnap.exists || asString(firm.status) !== 'active') {
      throw new HttpsError('failed-precondition', 'This firm is no longer active.')
    }
    const clientId = asString(invitation.clientId)
    const clientRef = firmRef.collection('clients').doc(clientId)
    const clientSnap = await transaction.get(clientRef)
    if (!clientSnap.exists) throw new HttpsError('not-found', 'Client record not found.')
    const status = portalInvitationStatus(invitation)
    if (status === 'accepted' && invitation.acceptedBy === caller.uid && grantSnap.exists) {
      return {
        firmId: firmRef.id,
        clientId,
        firmDisplayName: asString(firm.displayName),
        clientDisplayName: asString(dataOf(clientSnap).displayName),
        replayed: true,
      }
    }
    if (status !== 'pending') {
      throw new HttpsError(
        'failed-precondition',
        status === 'expired'
          ? 'This Client Portal invitation has expired.'
          : 'This Client Portal invitation is no longer valid.',
      )
    }
    if (normalizeEmail(asString(invitation.invitedEmail)) !== callerEmail) {
      throw new HttpsError(
        'permission-denied',
        'This invitation was issued for a different email address.',
      )
    }
    transaction.set(
      grantRef,
      {
        uid: caller.uid,
        email: callerEmail,
        clientId,
        status: 'active',
        acceptedAt: FieldValue.serverTimestamp(),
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
        action: 'portal.invitation_accepted',
        resourceType: 'portalGrant',
        resourceId: caller.uid,
        safeMetadata: { clientId },
      }),
    )
    return {
      firmId: firmRef.id,
      clientId,
      firmDisplayName: asString(firm.displayName),
      clientDisplayName: asString(dataOf(clientSnap).displayName),
      replayed: false,
    }
  })

  try {
    const firmMemberships = await db.collectionGroup('members').where('uid', '==', caller.uid).get()
    const isFirmMember = firmMemberships.docs.some(
      (doc) => asString(dataOf(doc).status) === 'active',
    )
    const auth = getAuth()
    const user = await auth.getUser(caller.uid)
    await auth.setCustomUserClaims(caller.uid, {
      ...(user.customClaims ?? {}),
      portalClient: !isFirmMember,
    })
  } catch {
    // Claim is only used for public navigation hints; portal authorization is server-side.
  }
  return result
})

export const getClientPortalContext = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  parseInput(getClientPortalContextSchema, request.data ?? {})
  const db = getDb()
  const grantsSnap = await db.collectionGroup('portalGrants').where('uid', '==', caller.uid).get()
  const activeGrants = grantsSnap.docs.filter((doc) => asString(dataOf(doc).status) === 'active')
  let selected: {
    firmId: string
    clientId: string
  } | null = null
  for (const grant of activeGrants) {
    const firmRef = grant.ref.parent.parent
    if (!firmRef) continue
    const [firmSnap, clientSnap] = await Promise.all([
      firmRef.get(),
      firmRef
        .collection('clients')
        .doc(asString(dataOf(grant).clientId))
        .get(),
    ])
    if (
      firmSnap.exists &&
      asString(dataOf(firmSnap).status) === 'active' &&
      clientSnap.exists &&
      asString(dataOf(clientSnap).status) !== 'archived'
    ) {
      selected = { firmId: firmRef.id, clientId: clientSnap.id }
      break
    }
  }
  if (!selected) {
    throw new HttpsError(
      'permission-denied',
      'No active Client Portal access was found for this account.',
    )
  }
  const { firmRef, firmSnap, clientRef, clientSnap } = await getFirmAndClient(
    db,
    selected.firmId,
    selected.clientId,
  )
  const clientData = dataOf(clientSnap)
  const onboardingId = typeof clientData.onboardingId === 'string' ? clientData.onboardingId : ''
  let onboarding: {
    templateName: string
    status: string
    requiredStepCount: number
    completedRequiredCount: number
    totalStepCount: number
    steps: Array<Record<string, unknown>>
  } | null = null
  if (onboardingId) {
    const onboardingSnap = await firmRef.collection('onboardings').doc(onboardingId).get()
    if (onboardingSnap.exists) {
      const onboardingData = dataOf(onboardingSnap)
      const stepIds = Array.isArray(onboardingData.stepIds)
        ? (onboardingData.stepIds as unknown[]).map((entry) => asString(entry)).filter(Boolean)
        : []
      const stepSnaps = await Promise.all(
        stepIds.map((stepId) => firmRef.collection('onboardingSteps').doc(stepId).get()),
      )
      const visibleSteps = stepSnaps
        .filter((snap) => snap.exists && dataOf(snap).clientVisible === true)
        .map((snap) => {
          const step = dataOf(snap)
          const internalStatus = asString(step.status, 'not_started')
          const clientSubmittedAt = timestampToIso(step.clientSubmittedAt)
          const clientActionRequired = step.clientActionRequired === true
          const clientStatus =
            internalStatus === 'completed' || internalStatus === 'waived'
              ? 'completed'
              : clientSubmittedAt
                ? 'submitted'
                : clientActionRequired
                  ? 'action_needed'
                  : internalStatus === 'in_progress'
                    ? 'in_progress'
                    : 'not_started'
          return {
            id: snap.id,
            title: asString(step.title),
            description: asString(step.description),
            isRequired: step.isRequired !== false,
            clientActionRequired,
            status: clientStatus,
            dueAt: timestampToIso(step.dueAt),
            clientResponse: asString(step.clientResponse),
            clientSubmittedAt,
            sortOrder: typeof step.sortOrder === 'number' ? step.sortOrder : 0,
          }
        })
        .sort((a, b) => a.sortOrder - b.sortOrder)
      const required = visibleSteps.filter((step) => step.isRequired)
      onboarding = {
        templateName: asString(onboardingData.templateName),
        status: asString(onboardingData.status, 'not_started'),
        requiredStepCount: required.length,
        completedRequiredCount: required.filter((step) => step.status === 'completed').length,
        totalStepCount: visibleSteps.length,
        steps: visibleSteps,
      }
    }
  }

  const requestsSnap = await clientRef
    .collection('documentRequests')
    .orderBy('createdAt', 'desc')
    .limit(50)
    .get()
  const requests = await Promise.all(
    requestsSnap.docs
      .filter((doc) => asString(dataOf(doc).status) !== 'cancelled')
      .map(async (doc) => {
        const submissionsSnap = await doc.ref
          .collection('submissions')
          .orderBy('createdAt', 'desc')
          .limit(10)
          .get()
        return requestClient(doc, submissionsSnap.docs.map(submissionClient))
      }),
  )

  return {
    firm: {
      id: firmRef.id,
      displayName: asString(dataOf(firmSnap).displayName),
      timezone: asString(dataOf(firmSnap).timezone, 'UTC'),
    },
    client: {
      id: clientSnap.id,
      displayName: asString(clientData.displayName),
      primaryContactName: asString(clientData.primaryContactName),
      email: asString(clientData.email),
    },
    onboarding,
    requests,
  }
})

export const submitClientPortalStep = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(submitClientPortalStepSchema, request.data ?? {})
  const db = getDb()
  const { firmRef, clientRef, clientSnap } = await requirePortalGrant(
    db,
    caller.uid,
    parsed.firmId,
    parsed.clientId,
  )
  const onboardingId = asString(dataOf(clientSnap).onboardingId)
  if (!onboardingId) throw new HttpsError('failed-precondition', 'No onboarding is assigned.')
  const onboardingRef = firmRef.collection('onboardings').doc(onboardingId)
  const stepRef = firmRef.collection('onboardingSteps').doc(parsed.stepId)
  await db.runTransaction(async (transaction) => {
    const [stepSnap, onboardingSnap] = await transaction.getAll(stepRef, onboardingRef)
    if (!onboardingSnap.exists || !stepSnap.exists) {
      throw new HttpsError('not-found', 'Onboarding step not found.')
    }
    const step = dataOf(stepSnap)
    if (asString(step.onboardingId) !== onboardingId) {
      throw new HttpsError('not-found', 'Onboarding step not found.')
    }
    if (step.clientVisible !== true || step.clientActionRequired !== true) {
      throw new HttpsError('failed-precondition', 'This step is not open for client submissions.')
    }
    if (asString(step.status) === 'completed' || asString(step.status) === 'waived') {
      throw new HttpsError('failed-precondition', 'This step is already complete.')
    }
    transaction.set(
      stepRef,
      {
        clientResponse: parsed.response,
        clientSubmittedAt: FieldValue.serverTimestamp(),
        clientSubmittedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'portal.step_submitted',
        resourceType: 'onboardingStep',
        resourceId: parsed.stepId,
        safeMetadata: { clientId: parsed.clientId },
      }),
    )
  })
  await writeClientActivity(clientRef, {
    type: 'portal_step_submitted',
    actorUid: caller.uid,
    actorLabel: normalizeEmail(caller.email) || 'Client',
    summary: `Client submitted response for onboarding step: ${asString(dataOf(await stepRef.get()).title)}`,
    metadata: { onboardingId, stepId: parsed.stepId },
  })
  return { submitted: true }
})

export const prepareClientPortalUpload = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(prepareClientPortalUploadSchema, request.data ?? {})
  const db = getDb()
  const { clientRef } = await requirePortalGrant(db, caller.uid, parsed.firmId, parsed.clientId)
  const requestSnap = await clientRef.collection('documentRequests').doc(parsed.requestId).get()
  if (!requestSnap.exists) throw new HttpsError('not-found', 'Document request not found.')
  const status = asString(dataOf(requestSnap).status, 'requested')
  if (!['requested', 'needs_attention'].includes(status)) {
    throw new HttpsError(
      'failed-precondition',
      'This document request is not currently accepting uploads.',
    )
  }
  const submissionId = db.collection('firms').doc().id
  const name = safeFileName(parsed.fileName)
  const storagePath = `firms/${parsed.firmId}/clients/${parsed.clientId}/documents/${parsed.requestId}/${submissionId}/${name}`
  return { submissionId, storagePath, maxBytes: PORTAL_MAX_UPLOAD_BYTES }
})

export const submitClientPortalDocument = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(submitClientPortalDocumentSchema, request.data ?? {})
  const db = getDb()
  const { firmRef, clientRef } = await requirePortalGrant(
    db,
    caller.uid,
    parsed.firmId,
    parsed.clientId,
  )
  const requestRef = clientRef.collection('documentRequests').doc(parsed.requestId)
  const requestSnap = await requestRef.get()
  if (!requestSnap.exists) throw new HttpsError('not-found', 'Document request not found.')
  const requestData = dataOf(requestSnap)
  if (!['requested', 'needs_attention'].includes(asString(requestData.status, 'requested'))) {
    throw new HttpsError(
      'failed-precondition',
      'This document request is not currently accepting uploads.',
    )
  }
  const submissionRef = requestRef.collection('submissions').doc(parsed.submissionId)
  const existingSubmission = await submissionRef.get()
  if (existingSubmission.exists) {
    if (asString(dataOf(existingSubmission).uploadedBy) === caller.uid) {
      return { submission: submissionClient(existingSubmission), replayed: true }
    }
    throw new HttpsError('already-exists', 'A submission with that identifier already exists.')
  }
  const name = safeFileName(parsed.fileName)
  const storagePath = `firms/${parsed.firmId}/clients/${parsed.clientId}/documents/${parsed.requestId}/${parsed.submissionId}/${name}`
  const bucket = getStorage().bucket()
  const file = bucket.file(storagePath)
  let metadata: Record<string, unknown>
  try {
    const [exists] = await file.exists()
    if (!exists) {
      throw new HttpsError('failed-precondition', 'Uploaded file was not found. Please try again.')
    }
    const [fileMetadata] = await file.getMetadata()
    metadata = fileMetadata as Record<string, unknown>
  } catch (error) {
    if (error instanceof HttpsError) throw error
    throw new HttpsError(
      'failed-precondition',
      'Could not verify the uploaded file. Please try again.',
    )
  }
  const size = Number(metadata.size ?? 0)
  const contentType = asString(metadata.contentType, parsed.contentType)
  if (size <= 0 || size > PORTAL_MAX_UPLOAD_BYTES) {
    throw new HttpsError('invalid-argument', 'The uploaded file size is not allowed.')
  }
  if (!(PORTAL_ALLOWED_MIME_TYPES as readonly string[]).includes(contentType)) {
    throw new HttpsError('invalid-argument', 'The uploaded file type is not allowed.')
  }
  const result = await db.runTransaction(async (transaction) => {
    const [freshRequest, submissionSnap] = await transaction.getAll(requestRef, submissionRef)
    if (!freshRequest.exists) throw new HttpsError('not-found', 'Document request not found.')
    if (submissionSnap.exists) {
      return { replayed: asString(dataOf(submissionSnap).uploadedBy) === caller.uid }
    }
    transaction.set(submissionRef, {
      clientId: parsed.clientId,
      requestId: parsed.requestId,
      fileName: name,
      contentType,
      size,
      storagePath,
      status: 'submitted',
      reviewNote: '',
      uploadedBy: caller.uid,
      uploadedByEmail: normalizeEmail(caller.email),
      uploadedByType: 'client',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(
      requestRef,
      {
        status: 'submitted',
        latestSubmissionId: parsed.submissionId,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'portal.document_submitted',
        resourceType: 'clientDocumentSubmission',
        resourceId: parsed.submissionId,
        safeMetadata: { clientId: parsed.clientId, requestId: parsed.requestId },
      }),
    )
    return { replayed: false }
  })
  const savedSnap = await submissionRef.get()
  if (!result.replayed) {
    await writeClientActivity(clientRef, {
      type: 'portal_document_submitted',
      actorUid: caller.uid,
      actorLabel: normalizeEmail(caller.email) || 'Client',
      summary: `Client submitted file: ${name}`,
      metadata: { requestId: parsed.requestId, submissionId: parsed.submissionId },
    })
  }
  return { submission: submissionClient(savedSnap), replayed: result.replayed }
})
