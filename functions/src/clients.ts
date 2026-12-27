import { createHash } from 'node:crypto'

import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import type { DocumentSnapshot, Query } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

import { CALLABLE_OPTIONS } from './callable-options'
import {
  cancelOnboardingSchema,
  convertLeadSchema,
  createOnboardingTemplateSchema,
  getClientSchema,
  listClientsSchema,
  listOnboardingsSchema,
  pauseOnboardingSchema,
  resumeOnboardingSchema,
  setOnboardingStepStatusSchema,
  updateClientSchema,
  updateOnboardingStepSchema,
  updateOnboardingTemplateSchema,
} from './client-schema'
import { buildLeadSearchTokens, normalizeSearchQuery } from './lead-utils'
import { isLeadClosed, type LeadStatus } from './lead-schema'
import {
  type Caller,
  type FirmContext,
  type FirmRoleValue,
  asRecord,
  asString,
  auditEventDoc,
  dataOf,
  getDb,
  parseInput,
  requireActiveMember,
  requireVerifiedAuth,
  timestampToIso,
} from './tenancy'

const DEFAULT_PAGE = 25
const MAX_PAGE = 50
const ACTIVITY_PAGE = 25
const MANAGE_ROLES: FirmRoleValue[] = ['owner', 'admin', 'manager']
const CONVERTIBLE_LEAD_STATUSES: LeadStatus[] = ['qualified', 'proposal', 'won']

function canManage(role: FirmRoleValue): boolean {
  return MANAGE_ROLES.includes(role)
}

function requireOwnerOrAdmin(
  role: FirmRoleValue,
  message = 'Only firm owners and admins can manage onboarding templates.',
): void {
  if (role !== 'owner' && role !== 'admin') throw new HttpsError('permission-denied', message)
}

function encodeCursor(id: string): string {
  return Buffer.from(id, 'utf8').toString('base64url')
}
function decodeCursor(cursor: string): string {
  try {
    const value = Buffer.from(cursor, 'base64url').toString('utf8')
    if (!value || value.length > 128) throw new Error('invalid')
    return value
  } catch {
    throw new HttpsError('invalid-argument', 'Invalid pagination cursor.')
  }
}
function hashKey(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}
function parseTimestamp(value: string | null | undefined): Timestamp | null {
  if (!value) return null
  const millis = Date.parse(value)
  return Number.isNaN(millis) ? null : Timestamp.fromMillis(millis)
}

async function memberLabels(context: FirmContext): Promise<Map<string, string>> {
  const snap = await context.firmRef.collection('members').get()
  const map = new Map<string, string>()
  for (const doc of snap.docs) {
    const data = dataOf(doc)
    map.set(doc.id, asString(data.displayName) || asString(data.email) || 'Team member')
  }
  return map
}

async function requireActiveMemberById(
  context: FirmContext,
  uid: string,
  message: string,
): Promise<void> {
  const snap = await context.firmRef.collection('members').doc(uid).get()
  if (!snap.exists || asString(dataOf(snap).status) !== 'active') {
    throw new HttpsError('invalid-argument', message)
  }
}

function actorLabel(context: FirmContext, caller: Caller): string {
  const data = dataOf(context.memberSnap)
  return (
    asString(data.displayName) ||
    asString(data.email) ||
    caller.displayName ||
    caller.email ||
    'Team member'
  )
}

function activityData(input: {
  type: string
  actorUid: string
  actorLabel: string
  summary: string
  metadata?: Record<string, unknown>
}) {
  return {
    type: input.type,
    actorUid: input.actorUid,
    actorLabel: input.actorLabel,
    summary: input.summary,
    metadata: input.metadata ?? {},
    createdAt: FieldValue.serverTimestamp(),
  }
}

function templateClient(snap: DocumentSnapshot) {
  const data = dataOf(snap)
  const steps = Array.isArray(data.steps) ? data.steps.map((raw) => asRecord(raw)) : []
  return {
    id: snap.id,
    name: asString(data.name),
    description: asString(data.description),
    status: asString(data.status, 'active'),
    steps: steps.map((step, index) => ({
      title: asString(step.title),
      description: asString(step.description),
      isRequired: step.isRequired !== false,
      clientVisible: step.clientVisible === true,
      clientActionRequired: step.clientVisible === true && step.clientActionRequired === true,
      sortOrder: typeof step.sortOrder === 'number' ? step.sortOrder : index,
    })),
    createdBy: asString(data.createdBy),
    updatedBy: asString(data.updatedBy),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  }
}

function clientClient(snap: DocumentSnapshot, labels: Map<string, string>) {
  const data = dataOf(snap)
  const ownerUid = asString(data.relationshipOwnerUid)
  return {
    id: snap.id,
    displayName: asString(data.displayName),
    clientType: asString(data.clientType, 'business'),
    primaryContactName: asString(data.primaryContactName),
    email: asString(data.email),
    phone: asString(data.phone),
    status: asString(data.status, 'onboarding'),
    relationshipOwnerUid: ownerUid,
    relationshipOwnerLabel: ownerUid ? (labels.get(ownerUid) ?? 'Team member') : 'Unassigned',
    sourceLeadId: typeof data.sourceLeadId === 'string' ? data.sourceLeadId : null,
    onboardingId: typeof data.onboardingId === 'string' ? data.onboardingId : null,
    serviceCategories: Array.isArray(data.serviceCategories)
      ? data.serviceCategories.map((s) => asString(s))
      : [],
    startDate: timestampToIso(data.startDate),
    internalNotes: asString(data.internalNotes),
    createdBy: asString(data.createdBy),
    updatedBy: asString(data.updatedBy),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  }
}

function stepClient(snap: DocumentSnapshot, labels: Map<string, string>) {
  const data = dataOf(snap)
  const assignedTo = typeof data.assignedTo === 'string' ? data.assignedTo : null
  return {
    id: snap.id,
    onboardingId: asString(data.onboardingId),
    title: asString(data.title),
    description: asString(data.description),
    status: asString(data.status, 'not_started'),
    isRequired: data.isRequired !== false,
    assignedTo,
    assignedToLabel: assignedTo ? (labels.get(assignedTo) ?? 'Team member') : '',
    dueAt: timestampToIso(data.dueAt),
    completedAt: timestampToIso(data.completedAt),
    completedBy: typeof data.completedBy === 'string' ? data.completedBy : null,
    blockReason: typeof data.blockReason === 'string' ? data.blockReason : null,
    waivedAt: timestampToIso(data.waivedAt),
    waivedBy: typeof data.waivedBy === 'string' ? data.waivedBy : null,
    waiverReason: typeof data.waiverReason === 'string' ? data.waiverReason : null,
    clientVisible: data.clientVisible === true,
    clientActionRequired: data.clientVisible === true && data.clientActionRequired === true,
    clientResponse: asString(data.clientResponse),
    clientSubmittedAt: timestampToIso(data.clientSubmittedAt),
    clientSubmittedBy: typeof data.clientSubmittedBy === 'string' ? data.clientSubmittedBy : null,
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  }
}

function onboardingClient(snap: DocumentSnapshot, labels: Map<string, string>) {
  const data = dataOf(snap)
  const assignedTo = typeof data.assignedTo === 'string' ? data.assignedTo : null
  return {
    id: snap.id,
    clientId: asString(data.clientId),
    templateId: typeof data.templateId === 'string' ? data.templateId : null,
    templateName: asString(data.templateName),
    status: asString(data.status, 'not_started'),
    assignedTo,
    assignedToLabel: assignedTo ? (labels.get(assignedTo) ?? 'Team member') : '',
    startedAt: timestampToIso(data.startedAt),
    targetCompletionAt: timestampToIso(data.targetCompletionAt),
    completedAt: timestampToIso(data.completedAt),
    requiredStepCount: typeof data.requiredStepCount === 'number' ? data.requiredStepCount : 0,
    completedRequiredCount:
      typeof data.completedRequiredCount === 'number' ? data.completedRequiredCount : 0,
    totalStepCount: typeof data.totalStepCount === 'number' ? data.totalStepCount : 0,
    pauseReason: typeof data.pauseReason === 'string' ? data.pauseReason : null,
    pausedAt: timestampToIso(data.pausedAt),
    cancelReason: typeof data.cancelReason === 'string' ? data.cancelReason : null,
    cancelledAt: timestampToIso(data.cancelledAt),
    createdBy: asString(data.createdBy),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  }
}

function onboardingActivityClient(snap: DocumentSnapshot) {
  const data = dataOf(snap)
  return {
    id: snap.id,
    type: asString(data.type),
    actorUid: asString(data.actorUid),
    actorLabel: asString(data.actorLabel, 'Firm member'),
    summary: asString(data.summary),
    metadata: asRecord(data.metadata),
    createdAt: timestampToIso(data.createdAt),
  }
}

async function activityPage(
  context: FirmContext,
  clientId: string,
  limit: number,
  cursor?: string,
) {
  let query = context.firmRef
    .collection('clients')
    .doc(clientId)
    .collection('activity')
    .orderBy('createdAt', 'desc')
  if (cursor) {
    const id = decodeCursor(cursor)
    const cursorSnap = await context.firmRef
      .collection('clients')
      .doc(clientId)
      .collection('activity')
      .doc(id)
      .get()
    if (!cursorSnap.exists) throw new HttpsError('invalid-argument', 'Invalid pagination cursor.')
    query = query.startAfter(cursorSnap)
  }
  const snap = await query.limit(limit + 1).get()
  const docs = snap.docs.slice(0, limit)
  return {
    items: docs.map(onboardingActivityClient),
    nextCursor: snap.docs.length > limit ? encodeCursor(docs[docs.length - 1]!.id) : null,
  }
}

// --------------------------- Onboarding templates ---------------------------

export const createOnboardingTemplate = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(createOnboardingTemplateSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  requireOwnerOrAdmin(context.role)
  const templateRef = context.firmRef.collection('onboardingTemplates').doc()
  const auditRef = context.firmRef.collection('auditEvents').doc()
  const steps = parsed.steps.map((step, index) => ({
    title: step.title,
    description: step.description,
    isRequired: step.isRequired,
    clientVisible: step.clientVisible === true,
    clientActionRequired: step.clientVisible === true && step.clientActionRequired === true,
    sortOrder: index,
  }))
  await db.runTransaction(async (transaction) => {
    transaction.set(templateRef, {
      name: parsed.name,
      description: parsed.description,
      steps,
      status: 'active',
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'template.created',
        resourceType: 'onboardingTemplate',
        resourceId: templateRef.id,
        safeMetadata: { steps: steps.length },
      }),
    )
  })
  return { template: templateClient(await templateRef.get()) }
})

export const updateOnboardingTemplate = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(updateOnboardingTemplateSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  requireOwnerOrAdmin(context.role)
  const templateRef = context.firmRef.collection('onboardingTemplates').doc(parsed.templateId)
  const auditRef = context.firmRef.collection('auditEvents').doc()
  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(templateRef)
    if (!snap.exists) throw new HttpsError('not-found', 'Onboarding template not found.')
    const changes: Record<string, unknown> = {
      updatedBy: caller.uid,
      updatedAt: FieldValue.serverTimestamp(),
    }
    const changedFields: string[] = []
    if (parsed.name !== undefined && parsed.name !== asString(dataOf(snap).name)) {
      changes.name = parsed.name
      changedFields.push('name')
    }
    if (
      parsed.description !== undefined &&
      parsed.description !== asString(dataOf(snap).description)
    ) {
      changes.description = parsed.description
      changedFields.push('description')
    }
    if (parsed.steps !== undefined) {
      changes.steps = parsed.steps.map((step, index) => ({
        title: step.title,
        description: step.description,
        isRequired: step.isRequired,
        clientVisible: step.clientVisible === true,
        clientActionRequired: step.clientVisible === true && step.clientActionRequired === true,
        sortOrder: index,
      }))
      changedFields.push('steps')
    }
    if (parsed.status !== undefined && parsed.status !== asString(dataOf(snap).status, 'active')) {
      changes.status = parsed.status
      changedFields.push('status')
    }
    transaction.set(templateRef, changes, { merge: true })
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: parsed.status === 'archived' ? 'template.archived' : 'template.updated',
        resourceType: 'onboardingTemplate',
        resourceId: parsed.templateId,
        safeMetadata: { fields: changedFields.join(',') },
      }),
    )
  })
  return { template: templateClient(await templateRef.get()) }
})

export const listOnboardingTemplates = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(
    createOnboardingTemplateSchema.pick({ firmId: true }),
    request.data ?? {},
  )
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const snap = await context.firmRef
    .collection('onboardingTemplates')
    .orderBy('updatedAt', 'desc')
    .limit(50)
    .get()
  return { templates: snap.docs.map((doc) => templateClient(doc)) }
})

// --------------------------- Lead conversion ---------------------------

export const convertLeadToClient = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(convertLeadSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role)) {
    throw new HttpsError('permission-denied', 'Your role cannot convert leads to clients.')
  }
  const timeZone = asString(dataOf(context.firmSnap).timezone, 'UTC')
  const keyHash = hashKey(parsed.idempotencyKey)
  const keyRef = context.firmRef.collection('conversionKeys').doc(keyHash)
  const leadRef = context.firmRef.collection('leads').doc(parsed.leadId)
  const templateRef = context.firmRef.collection('onboardingTemplates').doc(parsed.templateId)
  const clientRef = context.firmRef.collection('clients').doc()
  const onboardingRef = context.firmRef.collection('onboardings').doc()
  const ownerRef = context.firmRef.collection('members').doc(parsed.client.relationshipOwnerUid)
  const leadActivityRef = leadRef.collection('activity').doc()
  const clientActivityRef = clientRef.collection('activity').doc()
  const onboardingActivityRef = clientRef.collection('activity').doc()
  const auditRef = context.firmRef.collection('auditEvents').doc()
  const labels = await memberLabels(context)
  if (!labels.has(parsed.client.relationshipOwnerUid)) {
    throw new HttpsError(
      'invalid-argument',
      'Relationship owner must be an active member of this firm.',
    )
  }
  const actor = actorLabel(context, caller)

  const result = await db.runTransaction(async (transaction) => {
    const [keySnap, leadSnap, templateSnap, ownerSnap] = await transaction.getAll(
      keyRef,
      leadRef,
      templateRef,
      ownerRef,
    )
    if (keySnap.exists) {
      const existing = dataOf(keySnap)
      if (existing.leadId !== parsed.leadId) {
        throw new HttpsError(
          'failed-precondition',
          'This idempotency key was already used for another lead.',
        )
      }
      return {
        clientId: asString(existing.clientId),
        onboardingId: asString(existing.onboardingId),
        leadId: parsed.leadId,
        replayed: true,
      }
    }
    if (!leadSnap.exists) throw new HttpsError('not-found', 'Lead not found.')
    const lead = dataOf(leadSnap)
    if (typeof lead.convertedClientId === 'string' && lead.convertedClientId) {
      throw new HttpsError('failed-precondition', 'Lead has already been converted to a client.')
    }
    const leadStatus = asString(lead.status, 'new') as LeadStatus
    if (
      !CONVERTIBLE_LEAD_STATUSES.includes(leadStatus) ||
      (isLeadClosed(leadStatus) && leadStatus !== 'won')
    ) {
      throw new HttpsError(
        'failed-precondition',
        'Only qualified, proposal, or won leads can be converted to clients.',
      )
    }
    if (!templateSnap.exists || asString(dataOf(templateSnap).status, 'active') !== 'active') {
      throw new HttpsError('failed-precondition', 'Select an active onboarding template.')
    }
    if (!ownerSnap.exists || asString(dataOf(ownerSnap).status) !== 'active') {
      throw new HttpsError(
        'invalid-argument',
        'Relationship owner must be an active member of this firm.',
      )
    }
    const template = dataOf(templateSnap)
    const templateSteps = Array.isArray(template.steps)
      ? template.steps.map((s) => asRecord(s))
      : []
    if (templateSteps.length < 1 || templateSteps.length > 20) {
      throw new HttpsError('failed-precondition', 'The selected onboarding template is invalid.')
    }
    const stepIds: string[] = []
    const stepRefs = templateSteps.map((step, index) => {
      const ref = context.firmRef.collection('onboardingSteps').doc()
      stepIds.push(ref.id)
      return { ref, step, index }
    })
    const requiredStepCount = stepRefs.filter(({ step }) => step.isRequired !== false).length
    const startDate = parseTimestamp(parsed.client.startDate)
    const targetCompletionAt = parseTimestamp(parsed.client.targetCompletionAt)
    const searchTokens = buildLeadSearchTokens({
      displayName: `${parsed.client.displayName} ${parsed.client.primaryContactName}`.trim(),
      companyName: '',
      email: parsed.client.email,
      phone: parsed.client.phone,
    })

    transaction.set(clientRef, {
      displayName: parsed.client.displayName,
      clientType: parsed.client.clientType,
      primaryContactName: parsed.client.primaryContactName,
      email: parsed.client.email,
      phone: parsed.client.phone,
      status: 'onboarding',
      relationshipOwnerUid: parsed.client.relationshipOwnerUid,
      sourceLeadId: parsed.leadId,
      onboardingId: onboardingRef.id,
      serviceCategories: parsed.client.serviceCategories,
      startDate,
      internalNotes: parsed.client.internalNotes,
      searchTokens,
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(onboardingRef, {
      clientId: clientRef.id,
      templateId: parsed.templateId,
      templateName: asString(template.name),
      status: 'not_started',
      assignedTo: parsed.client.relationshipOwnerUid,
      startedAt: null,
      targetCompletionAt,
      completedAt: null,
      stepIds,
      requiredStepCount,
      completedRequiredCount: 0,
      totalStepCount: stepRefs.length,
      pauseReason: null,
      pausedAt: null,
      pausedBy: null,
      cancelReason: null,
      cancelledAt: null,
      cancelledBy: null,
      createdBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    for (const { ref, step, index } of stepRefs) {
      transaction.set(ref, {
        onboardingId: onboardingRef.id,
        title: asString(step.title),
        description: asString(step.description),
        status: 'not_started',
        isRequired: step.isRequired !== false,
        assignedTo: null,
        dueAt: null,
        completedAt: null,
        completedBy: null,
        blockReason: null,
        waivedAt: null,
        waivedBy: null,
        waiverReason: null,
        clientVisible: step.clientVisible === true,
        clientActionRequired: step.clientVisible === true && step.clientActionRequired === true,
        clientResponse: '',
        clientSubmittedAt: null,
        clientSubmittedBy: null,
        sortOrder: index,
        createdAt: FieldValue.serverTimestamp(),
        updatedAt: FieldValue.serverTimestamp(),
      })
    }
    transaction.set(keyRef, {
      leadId: parsed.leadId,
      clientId: clientRef.id,
      onboardingId: onboardingRef.id,
      createdBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
    })
    transaction.set(
      leadRef,
      {
        status: 'won',
        isOpen: false,
        closedReason: null,
        closedAt: FieldValue.serverTimestamp(),
        nextFollowUpAt: null,
        hasNextAction: false,
        nextFollowUpDate: '',
        convertedClientId: clientRef.id,
        onboardingId: onboardingRef.id,
        updatedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      leadActivityRef,
      activityData({
        type: 'lead_converted',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: `Converted to client: ${parsed.client.displayName}`,
        metadata: { clientId: clientRef.id, onboardingId: onboardingRef.id, timeZone },
      }),
    )
    transaction.set(
      clientActivityRef,
      activityData({
        type: 'client_created',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: 'Client created from lead conversion',
        metadata: { sourceLeadId: parsed.leadId },
      }),
    )
    transaction.set(
      onboardingActivityRef,
      activityData({
        type: 'onboarding_created',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: `Onboarding started from template: ${asString(template.name)}`,
        metadata: { templateId: parsed.templateId },
      }),
    )
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'lead.converted',
        resourceType: 'client',
        resourceId: clientRef.id,
        safeMetadata: { leadId: parsed.leadId, onboardingId: onboardingRef.id },
      }),
    )
    return {
      clientId: clientRef.id,
      onboardingId: onboardingRef.id,
      leadId: parsed.leadId,
      replayed: false,
    }
  })
  return {
    ...result,
    client: {
      id: result.clientId,
      displayName: parsed.client.displayName,
      clientType: parsed.client.clientType,
      status: 'onboarding',
      onboardingId: result.onboardingId,
    },
  }
})

// --------------------------- Clients ---------------------------

export const listClients = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(listClientsSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const limit = Math.min(parsed.limit ?? DEFAULT_PAGE, MAX_PAGE)
  let query: Query = context.firmRef.collection('clients')
  if (parsed.status) query = query.where('status', '==', parsed.status)
  if (parsed.assignedTo) {
    query = query.where(
      'relationshipOwnerUid',
      '==',
      parsed.assignedTo === 'unassigned' ? null : parsed.assignedTo,
    )
  }
  if (parsed.search) {
    const token = normalizeSearchQuery(parsed.search)
    if (!token) throw new HttpsError('invalid-argument', 'Enter a valid search term.')
    query = query.where('searchTokens', 'array-contains', token)
  }
  query = query.orderBy('updatedAt', 'desc')
  if (parsed.cursor) {
    const id = decodeCursor(parsed.cursor)
    const cursorSnap = await context.firmRef.collection('clients').doc(id).get()
    if (!cursorSnap.exists) throw new HttpsError('invalid-argument', 'Invalid pagination cursor.')
    query = query.startAfter(cursorSnap)
  }
  const snap = await query.limit(limit + 1).get()
  const docs = snap.docs.slice(0, limit)
  const labels = await memberLabels(context)
  const onboardingIds = docs
    .map((doc) => dataOf(doc).onboardingId)
    .filter((id): id is string => typeof id === 'string' && id.length > 0)
  const uniqueRefs = [...new Set(onboardingIds)].map((id) =>
    context.firmRef.collection('onboardings').doc(id),
  )
  const onboardingSnaps = uniqueRefs.length > 0 ? await db.getAll(...uniqueRefs) : []
  const onboardingMap = new Map(
    onboardingSnaps.filter((s) => s.exists).map((s) => [s.id, onboardingClient(s, labels)]),
  )
  return {
    items: docs.map((doc) => {
      const base = clientClient(doc, labels)
      const onboarding = base.onboardingId ? onboardingMap.get(base.onboardingId) : null
      return {
        ...base,
        onboarding: onboarding
          ? {
              id: onboarding.id,
              status: onboarding.status,
              requiredStepCount: onboarding.requiredStepCount,
              completedRequiredCount: onboarding.completedRequiredCount,
            }
          : null,
      }
    }),
    nextCursor: snap.docs.length > limit ? encodeCursor(docs[docs.length - 1]!.id) : null,
  }
})

export const getClient = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(getClientSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const clientSnap = await context.firmRef.collection('clients').doc(parsed.clientId).get()
  if (!clientSnap.exists) throw new HttpsError('not-found', 'Client not found.')
  const labels = await memberLabels(context)
  const client = clientClient(clientSnap, labels)
  let onboarding = null
  if (client.onboardingId) {
    const onboardingSnap = await context.firmRef
      .collection('onboardings')
      .doc(client.onboardingId)
      .get()
    if (onboardingSnap.exists) {
      const onboardingData = onboardingClient(onboardingSnap, labels)
      const stepIds = Array.isArray(dataOf(onboardingSnap).stepIds)
        ? (dataOf(onboardingSnap).stepIds as unknown[]).map((s) => asString(s)).filter(Boolean)
        : []
      const stepSnaps = await Promise.all(
        stepIds.map((id) => context.firmRef.collection('onboardingSteps').doc(id).get()),
      )
      onboarding = {
        ...onboardingData,
        steps: stepSnaps
          .filter((s) => s.exists)
          .map((s) => stepClient(s, labels))
          .sort((a, b) => a.sortOrder - b.sortOrder),
      }
    }
  }
  let sourceLead = null
  if (client.sourceLeadId) {
    const leadSnap = await context.firmRef.collection('leads').doc(client.sourceLeadId).get()
    if (leadSnap.exists) {
      const data = dataOf(leadSnap)
      sourceLead = {
        id: leadSnap.id,
        displayName: asString(data.displayName),
        companyName: asString(data.companyName),
        status: asString(data.status, 'won'),
      }
    }
  }
  const [tasksSnap, followUpsSnap] = await Promise.all([
    context.firmRef.collection('tasks').where('clientId', '==', parsed.clientId).limit(25).get(),
    context.firmRef
      .collection('followUps')
      .where('clientId', '==', parsed.clientId)
      .limit(25)
      .get(),
  ])
  const linkItem = (doc: DocumentSnapshot) => {
    const data = dataOf(doc)
    return {
      id: doc.id,
      title: asString(data.title),
      status: asString(data.status, 'open'),
      dueAt: timestampToIso(data.dueAt),
      assignedTo: nodeSafeString(data.assignedTo),
    }
  }
  function nodeSafeString(value: unknown): string | null {
    return typeof value === 'string' ? value : null
  }
  return {
    client,
    onboarding,
    sourceLead,
    tasks: tasksSnap.docs.map(linkItem),
    followUps: followUpsSnap.docs.map(linkItem),
    activity: await activityPage(context, parsed.clientId, ACTIVITY_PAGE),
  }
})

export const updateClient = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(updateClientSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role))
    throw new HttpsError('permission-denied', 'Your role cannot edit client records.')
  const clientRef = context.firmRef.collection('clients').doc(parsed.clientId)
  const labels = await memberLabels(context)
  if (parsed.relationshipOwnerUid) {
    await requireActiveMemberById(
      context,
      parsed.relationshipOwnerUid,
      'Relationship owner must be an active member of this firm.',
    )
  }
  const actor = actorLabel(context, caller)
  await db.runTransaction(async (transaction) => {
    const snap = await transaction.get(clientRef)
    if (!snap.exists) throw new HttpsError('not-found', 'Client not found.')
    const current = dataOf(snap)
    const next = {
      displayName: parsed.displayName ?? asString(current.displayName),
      clientType: parsed.clientType ?? asString(current.clientType, 'business'),
      primaryContactName: parsed.primaryContactName ?? asString(current.primaryContactName),
      email: parsed.email ?? asString(current.email),
      phone: parsed.phone ?? asString(current.phone),
      internalNotes: parsed.internalNotes ?? asString(current.internalNotes),
    }
    if (!next.email && !next.phone) {
      throw new HttpsError('invalid-argument', 'A client needs an email address or phone number.')
    }
    const searchTokens = buildLeadSearchTokens({
      displayName: `${next.displayName} ${next.primaryContactName}`.trim(),
      companyName: '',
      email: next.email,
      phone: next.phone,
    })
    transaction.set(
      clientRef,
      {
        ...next,
        ...(parsed.relationshipOwnerUid !== undefined
          ? { relationshipOwnerUid: parsed.relationshipOwnerUid }
          : {}),
        ...(parsed.serviceCategories !== undefined
          ? { serviceCategories: parsed.serviceCategories }
          : {}),
        ...(parsed.startDate !== undefined ? { startDate: parseTimestamp(parsed.startDate) } : {}),
        searchTokens,
        updatedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      clientRef.collection('activity').doc(),
      activityData({
        type: 'client_updated',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: 'Client details updated',
      }),
    )
  })
  return { client: clientClient(await clientRef.get(), labels) }
})

// --------------------------- Onboarding workflow ---------------------------

export const listOnboardings = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(listOnboardingsSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const limit = Math.min(parsed.limit ?? DEFAULT_PAGE, MAX_PAGE)
  let query: Query = context.firmRef.collection('onboardings')
  if (parsed.status) query = query.where('status', '==', parsed.status)
  query = query.orderBy('updatedAt', 'desc')
  if (parsed.cursor) {
    const id = decodeCursor(parsed.cursor)
    const cursorSnap = await context.firmRef.collection('onboardings').doc(id).get()
    if (!cursorSnap.exists) throw new HttpsError('invalid-argument', 'Invalid pagination cursor.')
    query = query.startAfter(cursorSnap)
  }
  const snap = await query.limit(limit + 1).get()
  const docs = snap.docs.slice(0, limit)
  const labels = await memberLabels(context)
  const clientIds = [...new Set(docs.map((doc) => asString(dataOf(doc).clientId)).filter(Boolean))]
  const clientRefs = clientIds.map((id) => context.firmRef.collection('clients').doc(id))
  const clientSnaps = clientRefs.length > 0 ? await db.getAll(...clientRefs) : []
  const clientNames = new Map(
    clientSnaps.filter((s) => s.exists).map((s) => [s.id, asString(dataOf(s).displayName)]),
  )
  return {
    items: docs.map((doc) => ({
      ...onboardingClient(doc, labels),
      clientName: clientNames.get(asString(dataOf(doc).clientId)) ?? 'Client',
    })),
    nextCursor: snap.docs.length > limit ? encodeCursor(docs[docs.length - 1]!.id) : null,
  }
})

const STEP_TRANSITIONS: Record<string, string[]> = {
  not_started: ['in_progress', 'blocked', 'completed', 'waived'],
  in_progress: ['not_started', 'blocked', 'completed', 'waived'],
  blocked: ['in_progress', 'not_started', 'waived'],
  completed: ['in_progress'],
  waived: ['in_progress'],
}

export const updateOnboardingStep = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(updateOnboardingStepSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role))
    throw new HttpsError(
      'permission-denied',
      'Your role cannot update step assignment or due dates.',
    )
  if (parsed.assignedTo) {
    await requireActiveMemberById(
      context,
      parsed.assignedTo,
      'Assignee must be an active member of this firm.',
    )
  }
  const onboardingRef = context.firmRef.collection('onboardings').doc(parsed.onboardingId)
  const stepRef = context.firmRef.collection('onboardingSteps').doc(parsed.stepId)
  const actor = actorLabel(context, caller)
  await db.runTransaction(async (transaction) => {
    const [onboardingSnap, stepSnap] = await transaction.getAll(onboardingRef, stepRef)
    if (!onboardingSnap.exists) throw new HttpsError('not-found', 'Onboarding not found.')
    const onboarding = dataOf(onboardingSnap)
    if (['paused', 'completed', 'cancelled'].includes(asString(onboarding.status))) {
      throw new HttpsError(
        'failed-precondition',
        'This onboarding cannot be edited in its current state.',
      )
    }
    if (!stepSnap.exists || dataOf(stepSnap).onboardingId !== parsed.onboardingId) {
      throw new HttpsError('not-found', 'Onboarding step not found.')
    }
    const stepRefFromOnboarding = Array.isArray(onboarding.stepIds)
      ? (onboarding.stepIds as unknown[]).map((s) => asString(s))
      : []
    if (!stepRefFromOnboarding.includes(parsed.stepId)) {
      throw new HttpsError('not-found', 'Onboarding step not found.')
    }
    const changes: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }
    const summaries: string[] = []
    if (parsed.assignedTo !== undefined) {
      changes.assignedTo = parsed.assignedTo
      summaries.push(parsed.assignedTo ? 'Step assignee updated' : 'Step unassigned')
    }
    if (parsed.dueAt !== undefined) {
      changes.dueAt = parseTimestamp(parsed.dueAt)
      summaries.push(parsed.dueAt ? 'Step due date updated' : 'Step due date cleared')
    }
    if (parsed.clientVisible !== undefined) {
      changes.clientVisible = parsed.clientVisible
      if (!parsed.clientVisible) changes.clientActionRequired = false
      summaries.push(
        parsed.clientVisible ? 'Step shared with client portal' : 'Step hidden from client portal',
      )
    }
    if (parsed.clientActionRequired !== undefined) {
      const visible =
        parsed.clientVisible !== undefined
          ? parsed.clientVisible
          : dataOf(stepSnap).clientVisible === true
      changes.clientActionRequired = visible && parsed.clientActionRequired
      summaries.push(
        changes.clientActionRequired
          ? 'Client action required for step'
          : 'Client action no longer required',
      )
    }
    transaction.set(stepRef, changes, { merge: true })
    transaction.set(onboardingRef, { updatedAt: FieldValue.serverTimestamp() }, { merge: true })
    transaction.set(
      context.firmRef
        .collection('clients')
        .doc(asString(onboarding.clientId))
        .collection('activity')
        .doc(),
      activityData({
        type: 'onboarding_step_updated',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: summaries.join('; ') || 'Onboarding step updated',
        metadata: { onboardingId: parsed.onboardingId, stepId: parsed.stepId },
      }),
    )
  })
  return { step: stepClient(await stepRef.get(), await memberLabels(context)) }
})

export const setOnboardingStepStatus = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(setOnboardingStepStatusSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const onboardingRef = context.firmRef.collection('onboardings').doc(parsed.onboardingId)
  const labels = await memberLabels(context)
  const actor = actorLabel(context, caller)

  await db.runTransaction(async (transaction) => {
    const onboardingSnap = await transaction.get(onboardingRef)
    if (!onboardingSnap.exists) throw new HttpsError('not-found', 'Onboarding not found.')
    const onboarding = dataOf(onboardingSnap)
    const status = asString(onboarding.status, 'not_started')
    if (['paused', 'completed', 'cancelled'].includes(status)) {
      throw new HttpsError(
        'failed-precondition',
        'Resume or reopen onboarding before updating steps.',
      )
    }
    const stepIds = Array.isArray(onboarding.stepIds)
      ? (onboarding.stepIds as unknown[]).map((s) => asString(s)).filter(Boolean)
      : []
    if (!stepIds.includes(parsed.stepId))
      throw new HttpsError('not-found', 'Onboarding step not found.')
    const clientRef = context.firmRef.collection('clients').doc(asString(onboarding.clientId))
    const stepRefs = stepIds.map((id) => context.firmRef.collection('onboardingSteps').doc(id))
    const [clientSnap, ...stepSnaps] = await transaction.getAll(clientRef, ...stepRefs)
    const targetIndex = stepIds.indexOf(parsed.stepId)
    const targetSnap = stepSnaps[targetIndex]
    if (!targetSnap.exists) throw new HttpsError('not-found', 'Onboarding step not found.')
    const target = dataOf(targetSnap)
    const currentStatus = asString(target.status, 'not_started')
    if (currentStatus === parsed.status) {
      throw new HttpsError('failed-precondition', 'Step is already in that status.')
    }
    const targetAssignedTo = typeof target.assignedTo === 'string' ? target.assignedTo : null
    if (!canManage(context.role)) {
      if (context.role !== 'staff' || targetAssignedTo !== caller.uid) {
        throw new HttpsError(
          'permission-denied',
          'Staff can only update onboarding steps assigned to them.',
        )
      }
      if (parsed.status === 'waived') {
        throw new HttpsError(
          'permission-denied',
          'Only owners, admins, or managers can waive steps.',
        )
      }
      if (!['in_progress', 'blocked', 'completed', 'not_started'].includes(parsed.status)) {
        throw new HttpsError(
          'permission-denied',
          'That step transition is not allowed for your role.',
        )
      }
    }
    if (!STEP_TRANSITIONS[currentStatus]?.includes(parsed.status)) {
      throw new HttpsError(
        'failed-precondition',
        `A ${currentStatus.replace('_', ' ')} step cannot move to ${parsed.status.replace('_', ' ')}.`,
      )
    }
    if (
      ['completed', 'waived'].includes(currentStatus) &&
      parsed.status === 'in_progress' &&
      !canManage(context.role)
    ) {
      throw new HttpsError(
        'permission-denied',
        'Only owners, admins, or managers can reopen a completed step.',
      )
    }

    const stepChanges: Record<string, unknown> = {
      status: parsed.status,
      updatedAt: FieldValue.serverTimestamp(),
      blockReason: null,
      completedAt: null,
      completedBy: null,
      waivedAt: null,
      waivedBy: null,
      waiverReason: null,
    }
    if (parsed.status === 'blocked') stepChanges.blockReason = parsed.reason.trim()
    if (parsed.status === 'completed') {
      stepChanges.completedAt = FieldValue.serverTimestamp()
      stepChanges.completedBy = caller.uid
    }
    if (parsed.status === 'waived') {
      stepChanges.waivedAt = FieldValue.serverTimestamp()
      stepChanges.waivedBy = caller.uid
      stepChanges.waiverReason = parsed.reason.trim()
    }
    transaction.set(stepRefs[targetIndex]!, stepChanges, { merge: true })

    const updatedSteps = stepSnaps.map((snap, index) => {
      const data = dataOf(snap)
      if (index !== targetIndex) return data
      return { ...data, status: parsed.status }
    })
    const requiredSteps = updatedSteps.filter((step) => step.isRequired !== false)
    const completedRequiredCount = requiredSteps.filter(
      (step) => step.status === 'completed' || step.status === 'waived',
    ).length
    const allRequiredDone =
      requiredSteps.length > 0 && completedRequiredCount === requiredSteps.length
    const anyBlocked = updatedSteps.some((step) => step.status === 'blocked')
    const anyStarted = updatedSteps.some((step) => step.status !== 'not_started')
    const nextOnboardingStatus = allRequiredDone
      ? 'completed'
      : anyBlocked
        ? 'blocked'
        : anyStarted
          ? 'in_progress'
          : 'not_started'

    const onboardingChanges: Record<string, unknown> = {
      status: nextOnboardingStatus,
      completedRequiredCount,
      requiredStepCount: requiredSteps.length,
      totalStepCount: updatedSteps.length,
      updatedAt: FieldValue.serverTimestamp(),
    }
    if (nextOnboardingStatus !== 'not_started' && !onboarding.startedAt) {
      onboardingChanges.startedAt = FieldValue.serverTimestamp()
    }
    if (nextOnboardingStatus === 'completed') {
      onboardingChanges.completedAt = FieldValue.serverTimestamp()
    }
    transaction.set(onboardingRef, onboardingChanges, { merge: true })

    const activityRef = clientRef.collection('activity').doc()
    transaction.set(
      activityRef,
      activityData({
        type: 'onboarding_step_status_changed',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: `Step "${asString(target.title)}" marked ${parsed.status.replace('_', ' ')}`,
        metadata: {
          onboardingId: parsed.onboardingId,
          stepId: parsed.stepId,
          fromStatus: currentStatus,
          toStatus: parsed.status,
          ...(parsed.reason.trim() ? { reason: parsed.reason.trim() } : {}),
        },
      }),
    )
    if (nextOnboardingStatus === 'completed') {
      transaction.set(
        clientRef,
        { status: 'active', updatedBy: caller.uid, updatedAt: FieldValue.serverTimestamp() },
        { merge: true },
      )
      transaction.set(
        clientRef.collection('activity').doc(),
        activityData({
          type: 'onboarding_completed',
          actorUid: caller.uid,
          actorLabel: actor,
          summary: 'Onboarding completed — client activated',
          metadata: { onboardingId: parsed.onboardingId },
        }),
      )
    } else if (clientSnap.exists && nextOnboardingStatus === 'blocked') {
      transaction.set(
        clientRef.collection('activity').doc(),
        activityData({
          type: 'onboarding_blocked',
          actorUid: caller.uid,
          actorLabel: actor,
          summary: 'Onboarding is blocked by a step',
          metadata: { onboardingId: parsed.onboardingId, stepId: parsed.stepId },
        }),
      )
    }
  })
  const onboardingSnap = await onboardingRef.get()
  return { onboarding: onboardingClient(onboardingSnap, labels) }
})

async function pauseResumeCancel(
  request: {
    auth?: {
      uid: string
      token: { email?: string; name?: string; picture?: string; email_verified?: boolean }
    }
    data?: unknown
  },
  action: 'pause' | 'resume' | 'cancel',
) {
  const caller = requireVerifiedAuth(request)
  const schema =
    action === 'pause'
      ? pauseOnboardingSchema
      : action === 'resume'
        ? resumeOnboardingSchema
        : cancelOnboardingSchema
  const parsed = parseInput(schema, request.data ?? {}) as {
    firmId: string
    onboardingId: string
    reason: string
  }
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManage(context.role))
    throw new HttpsError('permission-denied', 'Your role cannot manage onboarding status.')
  const onboardingRef = context.firmRef.collection('onboardings').doc(parsed.onboardingId)
  const labels = await memberLabels(context)
  const actor = actorLabel(context, caller)
  let clientId = ''

  await db.runTransaction(async (transaction) => {
    const onboardingSnap = await transaction.get(onboardingRef)
    if (!onboardingSnap.exists) throw new HttpsError('not-found', 'Onboarding not found.')
    const onboarding = dataOf(onboardingSnap)
    const status = asString(onboarding.status, 'not_started')
    clientId = asString(onboarding.clientId)
    const clientRef = context.firmRef.collection('clients').doc(clientId)
    let nextStatus = status
    const changes: Record<string, unknown> = { updatedAt: FieldValue.serverTimestamp() }

    if (action === 'pause') {
      if (['paused', 'completed', 'cancelled'].includes(status)) {
        throw new HttpsError('failed-precondition', 'This onboarding cannot be paused.')
      }
      nextStatus = 'paused'
      changes.status = 'paused'
      changes.pauseReason = parsed.reason.trim()
      changes.pausedAt = FieldValue.serverTimestamp()
      changes.pausedBy = caller.uid
    } else if (action === 'resume') {
      if (status !== 'paused')
        throw new HttpsError('failed-precondition', 'Onboarding is not paused.')
      const stepIds = Array.isArray(onboarding.stepIds)
        ? (onboarding.stepIds as unknown[]).map((s) => asString(s)).filter(Boolean)
        : []
      const stepRefs = stepIds.map((id) => context.firmRef.collection('onboardingSteps').doc(id))
      const stepSnaps = stepRefs.length > 0 ? await transaction.getAll(...stepRefs) : []
      const steps = stepSnaps.filter((s) => s.exists).map((s) => dataOf(s))
      const required = steps.filter((step) => step.isRequired !== false)
      const doneRequired = required.filter(
        (step) => step.status === 'completed' || step.status === 'waived',
      ).length
      const allRequiredDone = required.length > 0 && doneRequired === required.length
      const anyBlocked = steps.some((step) => step.status === 'blocked')
      const anyStarted = steps.some((step) => step.status !== 'not_started')
      nextStatus = allRequiredDone
        ? 'completed'
        : anyBlocked
          ? 'blocked'
          : anyStarted
            ? 'in_progress'
            : 'not_started'
      changes.status = nextStatus
      changes.pauseReason = null
      changes.pausedAt = null
      changes.pausedBy = null
      changes.completedRequiredCount = doneRequired
      if (nextStatus === 'completed') {
        changes.completedAt = FieldValue.serverTimestamp()
        transaction.set(
          clientRef,
          { status: 'active', updatedBy: caller.uid, updatedAt: FieldValue.serverTimestamp() },
          { merge: true },
        )
      }
    } else {
      if (['completed', 'cancelled'].includes(status)) {
        throw new HttpsError('failed-precondition', 'This onboarding cannot be cancelled.')
      }
      nextStatus = 'cancelled'
      changes.status = 'cancelled'
      changes.cancelReason = parsed.reason.trim()
      changes.cancelledAt = FieldValue.serverTimestamp()
      changes.cancelledBy = caller.uid
      changes.pauseReason = null
      changes.pausedAt = null
      changes.pausedBy = null
    }
    transaction.set(onboardingRef, changes, { merge: true })
    transaction.set(
      clientRef.collection('activity').doc(),
      activityData({
        type: `onboarding_${action === 'pause' ? 'paused' : action === 'resume' ? 'resumed' : 'cancelled'}`,
        actorUid: caller.uid,
        actorLabel: actor,
        summary: `Onboarding ${action === 'pause' ? 'paused' : action === 'resume' ? 'resumed' : 'cancelled'}${parsed.reason.trim() ? `: ${parsed.reason.trim()}` : ''}`,
        metadata: { onboardingId: parsed.onboardingId, fromStatus: status, toStatus: nextStatus },
      }),
    )
  })
  return { onboarding: onboardingClient(await onboardingRef.get(), labels), clientId }
}

export const pauseOnboarding = onCall(CALLABLE_OPTIONS, (request) =>
  pauseResumeCancel(request, 'pause'),
)
export const resumeOnboarding = onCall(CALLABLE_OPTIONS, (request) =>
  pauseResumeCancel(request, 'resume'),
)
export const cancelOnboarding = onCall(CALLABLE_OPTIONS, (request) =>
  pauseResumeCancel(request, 'cancel'),
)
