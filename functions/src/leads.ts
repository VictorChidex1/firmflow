import { FieldValue, Timestamp } from 'firebase-admin/firestore'
import type { DocumentSnapshot, Query } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

import { CALLABLE_OPTIONS } from './callable-options'
import {
  buildLeadSearchTokens,
  firmDateKey,
  nextActionState,
  normalizeLeadEmail,
  normalizeLeadPhone,
  normalizeLeadText,
  normalizeSearchQuery,
  parseFollowUpTimestamp,
  startOfTomorrowUtc,
} from './lead-utils'
import {
  addLeadActivitySchema,
  assignLeadSchema,
  changeLeadStatusSchema,
  createLeadSchema,
  findLeadDuplicatesSchema,
  getLeadSchema,
  getLeadSummarySchema,
  isLeadClosed,
  LEAD_STATUSES,
  LEAD_STATUS_TRANSITIONS,
  listLeadActivitySchema,
  listLeadsSchema,
  type LeadStatus,
  updateLeadSchema,
} from './lead-schema'
import {
  type Caller,
  type FirmContext,
  type FirmRoleValue,
  asRecord,
  asString,
  dataOf,
  getDb,
  parseInput,
  requireActiveMember,
  requireVerifiedAuth,
  timestampToIso,
} from './tenancy'

const DEFAULT_PAGE_SIZE = 25
const MAX_PAGE_SIZE = 50
const ACTIVITY_PAGE_SIZE = 25
const STATUS_LABELS: Record<LeadStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  qualified: 'Qualified',
  proposal: 'Proposal',
  won: 'Won',
  lost: 'Lost',
  disqualified: 'Disqualified',
}

const MANAGE_ROLES: FirmRoleValue[] = ['owner', 'admin', 'manager']

function canManageLeads(role: FirmRoleValue): boolean {
  return MANAGE_ROLES.includes(role)
}

function assertCanEditLead(
  context: FirmContext,
  caller: Caller,
  lead: Record<string, unknown>,
): void {
  if (canManageLeads(context.role)) return
  if (context.role === 'staff' && lead.assignedTo === caller.uid) return
  throw new HttpsError('permission-denied', 'Staff can only update leads assigned to them.')
}

function encodeCursor(docId: string): string {
  return Buffer.from(docId, 'utf8').toString('base64url')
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

async function memberLabels(context: FirmContext): Promise<Map<string, string>> {
  const snap = await context.firmRef.collection('members').get()
  const labels = new Map<string, string>()
  for (const doc of snap.docs) {
    const data = dataOf(doc)
    labels.set(doc.id, asString(data.displayName) || asString(data.email) || 'Team member')
  }
  return labels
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

function leadClient(
  snap: DocumentSnapshot,
  firmTimeZone: string,
  now: Date,
  labels: Map<string, string>,
) {
  const data = dataOf(snap)
  const status = asString(data.status, 'new') as LeadStatus
  const open = !isLeadClosed(status)
  const nextFollowUp = data.nextFollowUpAt instanceof Timestamp ? data.nextFollowUpAt : null
  const assignedTo = typeof data.assignedTo === 'string' ? data.assignedTo : null
  return {
    id: snap.id,
    displayName: asString(data.displayName),
    companyName: asString(data.companyName),
    email: asString(data.email),
    phone: asString(data.phone),
    source: asString(data.source, 'other'),
    sourceDetail: asString(data.sourceDetail),
    serviceInterest: asString(data.serviceInterest),
    notes: asString(data.notes),
    status,
    assignedTo,
    assignedToLabel: assignedTo ? (labels.get(assignedTo) ?? 'Team member') : '',
    lastContactedAt: timestampToIso(data.lastContactedAt),
    nextFollowUpAt: timestampToIso(nextFollowUp),
    closedReason: typeof data.closedReason === 'string' ? data.closedReason : null,
    closedAt: timestampToIso(data.closedAt),
    convertedClientId: typeof data.convertedClientId === 'string' ? data.convertedClientId : null,
    onboardingId: typeof data.onboardingId === 'string' ? data.onboardingId : null,
    createdBy: asString(data.createdBy),
    updatedBy: asString(data.updatedBy),
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
    isOpen: open,
    nextActionState: nextActionState({
      open,
      nextFollowUpAt: nextFollowUp,
      now,
      timeZone: firmTimeZone,
    }),
  }
}

function activityClient(snap: DocumentSnapshot) {
  const data = dataOf(snap)
  return {
    id: snap.id,
    type: asString(data.type),
    actorUid: asString(data.actorUid),
    actorLabel: asString(data.actorLabel, 'Firm member'),
    summary: asString(data.summary),
    note: asString(data.note),
    metadata: asRecord(data.metadata),
    createdAt: timestampToIso(data.createdAt),
  }
}

function activityDoc(input: {
  type: string
  actorUid: string
  actorLabel: string
  summary: string
  note?: string
  metadata?: Record<string, unknown>
}) {
  return {
    type: input.type,
    actorUid: input.actorUid,
    actorLabel: input.actorLabel,
    summary: input.summary,
    note: input.note ?? '',
    metadata: input.metadata ?? {},
    createdAt: FieldValue.serverTimestamp(),
  }
}

async function loadLead(context: FirmContext, leadId: string): Promise<DocumentSnapshot> {
  const snap = await context.firmRef.collection('leads').doc(leadId).get()
  if (!snap.exists) throw new HttpsError('not-found', 'Lead not found.')
  return snap
}

async function assertActiveAssignee(context: FirmContext, uid: string): Promise<void> {
  const snap = await context.firmRef.collection('members').doc(uid).get()
  if (!snap.exists || asString(dataOf(snap).status) !== 'active') {
    throw new HttpsError(
      'invalid-argument',
      'Assigned owner must be an active member of this firm.',
    )
  }
}

interface DuplicateCandidate {
  id: string
  displayName: string
  companyName: string
  email: string
  phone: string
  status: string
  reasons: string[]
}

async function findDuplicateCandidates(
  context: FirmContext,
  input: {
    displayName: string
    companyName: string
    email: string
    phone: string
    excludeLeadId?: string
  },
): Promise<DuplicateCandidate[]> {
  const email = normalizeLeadEmail(input.email)
  const phoneNorm = normalizeLeadPhone(input.phone)
  const nameNorm = normalizeLeadText(input.displayName)
  const companyNorm = normalizeLeadText(input.companyName)
  const matches = new Map<string, { snap: DocumentSnapshot; reasons: Set<string> }>()

  const collect = (docs: DocumentSnapshot[], reason: string) => {
    for (const doc of docs) {
      if (doc.id === input.excludeLeadId) continue
      const existing = matches.get(doc.id) ?? { snap: doc, reasons: new Set<string>() }
      existing.reasons.add(reason)
      matches.set(doc.id, existing)
    }
  }

  const leads = context.firmRef.collection('leads')
  if (email) {
    const snap = await leads.where('email', '==', email).limit(5).get()
    collect(snap.docs, 'email')
  }
  if (phoneNorm.length >= 7) {
    const snap = await leads.where('phoneNormalized', '==', phoneNorm).limit(5).get()
    collect(snap.docs, 'phone')
  }
  if (nameNorm && companyNorm) {
    const snap = await leads
      .where('displayNameNormalized', '==', nameNorm)
      .where('companyNameNormalized', '==', companyNorm)
      .limit(5)
      .get()
    collect(snap.docs, 'name_company')
  }

  return [...matches.values()]
    .sort((a, b) => {
      const priority = (reasons: Set<string>) =>
        reasons.has('email') ? 0 : reasons.has('phone') ? 1 : 2
      return priority(a.reasons) - priority(b.reasons)
    })
    .slice(0, 5)
    .map(({ snap, reasons }) => {
      const data = dataOf(snap)
      return {
        id: snap.id,
        displayName: asString(data.displayName),
        companyName: asString(data.companyName),
        email: asString(data.email),
        phone: asString(data.phone),
        status: asString(data.status, 'new'),
        reasons: [...reasons],
      }
    })
}

function assertDuplicatesAcknowledged(
  candidates: DuplicateCandidate[],
  acknowledged: string[] | undefined,
): void {
  if (candidates.length === 0) return
  const acknowledgedSet = new Set(acknowledged ?? [])
  const unacknowledged = candidates.filter((candidate) => !acknowledgedSet.has(candidate.id))
  if (unacknowledged.length > 0) {
    throw new HttpsError(
      'failed-precondition',
      'Possible duplicate lead found. Review the existing lead before continuing.',
      { candidates: candidates.map((candidate) => candidate.id) },
    )
  }
}

function followUpFields(nextFollowUpAt: Timestamp | null, timeZone: string) {
  return {
    nextFollowUpAt,
    hasNextAction: nextFollowUpAt !== null,
    nextFollowUpDate: nextFollowUpAt ? firmDateKey(nextFollowUpAt.toDate(), timeZone) : '',
  }
}

/** Creates a lead after duplicate review acknowledgement. Staff leads auto-assign to self. */
export const createLead = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(createLeadSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const timeZone = asString(dataOf(context.firmSnap).timezone, 'UTC')

  let assignedTo: string | null = parsed.assignedTo ?? null
  if (context.role === 'staff') {
    if (parsed.assignedTo && parsed.assignedTo !== caller.uid) {
      throw new HttpsError('permission-denied', 'Staff-created leads are assigned to you.')
    }
    assignedTo = caller.uid
  } else if (assignedTo) {
    await assertActiveAssignee(context, assignedTo)
  }

  const candidates = await findDuplicateCandidates(context, {
    displayName: parsed.displayName,
    companyName: parsed.companyName,
    email: parsed.email,
    phone: parsed.phone,
  })
  assertDuplicatesAcknowledged(candidates, parsed.acknowledgedDuplicateIds)

  const nextFollowUpAt = parseFollowUpTimestamp(parsed.nextFollowUpAt)
  const leadRef = context.firmRef.collection('leads').doc()
  const activityRef = leadRef.collection('activity').doc()
  const now = new Date()
  const labels = await memberLabels(context)
  const actor = actorLabel(context, caller)

  await db.runTransaction(async (transaction) => {
    transaction.set(leadRef, {
      displayName: parsed.displayName,
      displayNameNormalized: normalizeLeadText(parsed.displayName),
      companyName: parsed.companyName,
      companyNameNormalized: normalizeLeadText(parsed.companyName),
      email: parsed.email,
      phone: parsed.phone,
      phoneNormalized: normalizeLeadPhone(parsed.phone),
      source: parsed.source,
      sourceDetail: parsed.sourceDetail,
      serviceInterest: parsed.serviceInterest,
      notes: parsed.notes,
      status: 'new',
      assignedTo,
      lastContactedAt: null,
      ...followUpFields(nextFollowUpAt, timeZone),
      closedReason: null,
      closedAt: null,
      convertedClientId: null,
      isOpen: true,
      searchTokens: buildLeadSearchTokens(parsed),
      createdBy: caller.uid,
      updatedBy: caller.uid,
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(
      activityRef,
      activityDoc({
        type: 'lead_created',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: 'Lead created',
      }),
    )
  })

  const saved = await leadRef.get()
  return {
    lead: leadClient(saved, timeZone, now, labels),
    duplicateReviewPassed: candidates.length > 0,
  }
})

/** Partial edit of lead fields (status and assignment have dedicated callables). */
export const updateLead = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(updateLeadSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const leadSnap = await loadLead(context, parsed.leadId)
  const current = dataOf(leadSnap)
  assertCanEditLead(context, caller, current)
  const timeZone = asString(dataOf(context.firmSnap).timezone, 'UTC')

  const next = {
    displayName: parsed.displayName ?? asString(current.displayName),
    companyName: parsed.companyName ?? asString(current.companyName),
    email: parsed.email ?? asString(current.email),
    phone: parsed.phone ?? asString(current.phone),
    source: parsed.source ?? asString(current.source, 'other'),
    sourceDetail: parsed.sourceDetail ?? asString(current.sourceDetail),
    serviceInterest: parsed.serviceInterest ?? asString(current.serviceInterest),
    notes: parsed.notes ?? asString(current.notes),
  }
  if (!next.email && !next.phone) {
    throw new HttpsError('invalid-argument', 'A lead needs an email address or phone number.')
  }

  const identityChanged =
    next.displayName !== asString(current.displayName) ||
    next.companyName !== asString(current.companyName) ||
    next.email !== asString(current.email) ||
    next.phone !== asString(current.phone)

  if (identityChanged) {
    const candidates = await findDuplicateCandidates(context, {
      ...next,
      excludeLeadId: parsed.leadId,
    })
    assertDuplicatesAcknowledged(candidates, parsed.acknowledgedDuplicateIds)
  }

  const nextFollowUpProvided = parsed.nextFollowUpAt !== undefined
  const nextFollowUpAt = nextFollowUpProvided
    ? parseFollowUpTimestamp(parsed.nextFollowUpAt ?? null)
    : current.nextFollowUpAt instanceof Timestamp
      ? current.nextFollowUpAt
      : null
  if (
    isLeadClosed(asString(current.status, 'new') as LeadStatus) &&
    nextFollowUpProvided &&
    nextFollowUpAt !== null
  ) {
    throw new HttpsError('failed-precondition', 'Closed leads cannot have a next action.')
  }

  const changes: Record<string, unknown> = {}
  const changedFields: string[] = []
  const setChange = (field: string, value: unknown, existing: unknown) => {
    if (value !== existing) {
      changes[field] = value
      changedFields.push(field)
    }
  }

  setChange('displayName', next.displayName, asString(current.displayName))
  setChange(
    'displayNameNormalized',
    normalizeLeadText(next.displayName),
    current.displayNameNormalized ?? '',
  )
  setChange('companyName', next.companyName, asString(current.companyName))
  setChange(
    'companyNameNormalized',
    normalizeLeadText(next.companyName),
    current.companyNameNormalized ?? '',
  )
  setChange('email', next.email, asString(current.email))
  setChange('phone', next.phone, asString(current.phone))
  setChange('phoneNormalized', normalizeLeadPhone(next.phone), current.phoneNormalized ?? '')
  setChange('source', next.source, asString(current.source, 'other'))
  setChange('sourceDetail', next.sourceDetail, asString(current.sourceDetail))
  setChange('serviceInterest', next.serviceInterest, asString(current.serviceInterest))
  setChange('notes', next.notes, asString(current.notes))

  const existingFollowUpMillis =
    current.nextFollowUpAt instanceof Timestamp ? current.nextFollowUpAt.toMillis() : null
  const newFollowUpMillis = nextFollowUpAt ? nextFollowUpAt.toMillis() : null
  const followUpChanged = nextFollowUpProvided && existingFollowUpMillis !== newFollowUpMillis
  if (followUpChanged) {
    Object.assign(changes, followUpFields(nextFollowUpAt, timeZone))
  }
  if (identityChanged) {
    changes.searchTokens = buildLeadSearchTokens(next)
  }

  const contentChanged = changedFields.length > 0
  if (!contentChanged && !followUpChanged) {
    const labels = await memberLabels(context)
    return {
      lead: leadClient(leadSnap, timeZone, new Date(), labels),
      duplicateReviewPassed: identityChanged,
    }
  }

  const leadRef = context.firmRef.collection('leads').doc(parsed.leadId)
  const labels = await memberLabels(context)
  const actor = actorLabel(context, caller)
  const updateRef = leadRef.collection('activity').doc()
  const followUpRef = leadRef.collection('activity').doc()

  await db.runTransaction(async (transaction) => {
    const fresh = await transaction.get(leadRef)
    if (!fresh.exists) throw new HttpsError('not-found', 'Lead not found.')
    transaction.set(
      leadRef,
      {
        ...changes,
        updatedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    if (contentChanged) {
      transaction.set(
        updateRef,
        activityDoc({
          type: 'lead_updated',
          actorUid: caller.uid,
          actorLabel: actor,
          summary: 'Lead details updated',
          metadata: { fields: changedFields.join(',') },
        }),
      )
    }
    if (followUpChanged) {
      transaction.set(
        followUpRef,
        activityDoc({
          type: 'next_action_updated',
          actorUid: caller.uid,
          actorLabel: actor,
          summary: nextFollowUpAt ? 'Next action updated' : 'Next action cleared',
          metadata: { hasNextAction: nextFollowUpAt !== null },
        }),
      )
    }
  })

  const saved = await leadRef.get()
  return {
    lead: leadClient(saved, timeZone, new Date(), labels),
    duplicateReviewPassed: identityChanged,
  }
})

/** Assigns or unassigns a lead (owner/admin/manager only). */
export const assignLead = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(assignLeadSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  if (!canManageLeads(context.role)) {
    throw new HttpsError('permission-denied', 'Your role cannot assign leads.')
  }
  const leadSnap = await loadLead(context, parsed.leadId)
  const current = dataOf(leadSnap)
  if (parsed.assignedTo) await assertActiveAssignee(context, parsed.assignedTo)
  const timeZone = asString(dataOf(context.firmSnap).timezone, 'UTC')
  const labels = await memberLabels(context)
  if ((current.assignedTo ?? null) === parsed.assignedTo) {
    return { lead: leadClient(leadSnap, timeZone, new Date(), labels) }
  }
  const leadRef = context.firmRef.collection('leads').doc(parsed.leadId)
  const activityRef = leadRef.collection('activity').doc()
  const actor = actorLabel(context, caller)
  await db.runTransaction(async (transaction) => {
    transaction.set(
      leadRef,
      {
        assignedTo: parsed.assignedTo,
        updatedBy: caller.uid,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      activityRef,
      activityDoc({
        type: parsed.assignedTo ? 'lead_assigned' : 'lead_unassigned',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: parsed.assignedTo
          ? `Assigned to ${labels.get(parsed.assignedTo) ?? 'Team member'}`
          : 'Lead unassigned',
        metadata: { assignedTo: parsed.assignedTo },
      }),
    )
  })
  const saved = await leadRef.get()
  return { lead: leadClient(saved, timeZone, new Date(), labels) }
})

/** Validated lead status transition; lost/disqualified require a closed reason. */
export const changeLeadStatus = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(changeLeadStatusSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const leadSnap = await loadLead(context, parsed.leadId)
  const current = dataOf(leadSnap)
  assertCanEditLead(context, caller, current)
  const currentStatus = asString(current.status, 'new') as LeadStatus
  if (currentStatus === parsed.status) {
    throw new HttpsError('failed-precondition', 'Lead is already in that status.')
  }
  if (!LEAD_STATUS_TRANSITIONS[currentStatus].includes(parsed.status)) {
    throw new HttpsError(
      'failed-precondition',
      `A ${STATUS_LABELS[currentStatus].toLowerCase()} lead cannot move to ${STATUS_LABELS[parsed.status].toLowerCase()}.`,
    )
  }
  const closed = isLeadClosed(parsed.status)
  const closedReason = closed ? parsed.closedReason.trim() : ''
  const timeZone = asString(dataOf(context.firmSnap).timezone, 'UTC')
  const labels = await memberLabels(context)
  const actor = actorLabel(context, caller)
  const leadRef = context.firmRef.collection('leads').doc(parsed.leadId)
  const activityRef = leadRef.collection('activity').doc()

  const changes: Record<string, unknown> = {
    status: parsed.status,
    isOpen: !closed,
    updatedBy: caller.uid,
    updatedAt: FieldValue.serverTimestamp(),
  }
  if (closed) {
    changes.closedReason = closedReason || null
    changes.closedAt = FieldValue.serverTimestamp()
    Object.assign(changes, followUpFields(null, timeZone))
  }
  if (parsed.status === 'contacted') {
    changes.lastContactedAt = FieldValue.serverTimestamp()
  }

  await db.runTransaction(async (transaction) => {
    transaction.set(leadRef, changes, { merge: true })
    transaction.set(
      activityRef,
      activityDoc({
        type: 'status_changed',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: `Status changed from ${STATUS_LABELS[currentStatus]} to ${STATUS_LABELS[parsed.status]}`,
        metadata: {
          fromStatus: currentStatus,
          toStatus: parsed.status,
          ...(closedReason ? { closedReason } : {}),
        },
      }),
    )
  })
  const saved = await leadRef.get()
  return { lead: leadClient(saved, timeZone, new Date(), labels) }
})

/** Adds a manual note activity to a lead. */
export const addLeadActivity = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(addLeadActivitySchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const leadSnap = await loadLead(context, parsed.leadId)
  assertCanEditLead(context, caller, dataOf(leadSnap))
  const labels = await memberLabels(context)
  const actor = actorLabel(context, caller)
  const leadRef = context.firmRef.collection('leads').doc(parsed.leadId)
  const activityRef = leadRef.collection('activity').doc()
  await db.runTransaction(async (transaction) => {
    transaction.set(
      leadRef,
      { updatedBy: caller.uid, updatedAt: FieldValue.serverTimestamp() },
      { merge: true },
    )
    transaction.set(
      activityRef,
      activityDoc({
        type: 'note_added',
        actorUid: caller.uid,
        actorLabel: actor,
        summary: 'Note added',
        note: parsed.note,
      }),
    )
  })
  const savedActivity = await activityRef.get()
  return { activity: activityClient(savedActivity), actorLabel: labels.get(caller.uid) ?? actor }
})

/** Firm-scoped duplicate candidate lookup (never merges records automatically). */
export const findLeadDuplicateCandidates = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(findLeadDuplicatesSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const candidates = await findDuplicateCandidates(context, parsed)
  return { candidates }
})

/** Bounded lead list/search/filter with cursor pagination. */
export const listLeads = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(listLeadsSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const timeZone = asString(dataOf(context.firmSnap).timezone, 'UTC')
  const now = new Date()
  const limit = Math.min(parsed.limit ?? DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE)
  let query: Query = context.firmRef.collection('leads')

  if (parsed.nextAction) {
    const todayKey = firmDateKey(now, timeZone)
    query = query.where('isOpen', '==', true)
    if (parsed.nextAction === 'overdue') {
      query = query
        .where('nextFollowUpAt', '<', Timestamp.fromDate(now))
        .orderBy('nextFollowUpAt', 'asc')
    } else if (parsed.nextAction === 'upcoming') {
      query = query
        .where('nextFollowUpAt', '>=', Timestamp.fromDate(startOfTomorrowUtc(now, timeZone)))
        .orderBy('nextFollowUpAt', 'asc')
    } else if (parsed.nextAction === 'today') {
      query = query.where('nextFollowUpDate', '==', todayKey).orderBy('updatedAt', 'desc')
    } else {
      query = query.where('hasNextAction', '==', false).orderBy('updatedAt', 'desc')
    }
  } else {
    if (parsed.status) query = query.where('status', '==', parsed.status)
    if (parsed.assignedTo) {
      query = query.where(
        'assignedTo',
        '==',
        parsed.assignedTo === 'unassigned' ? null : parsed.assignedTo,
      )
    }
    if (parsed.source) query = query.where('source', '==', parsed.source)
    if (parsed.search) {
      const searchToken = normalizeSearchQuery(parsed.search)
      if (!searchToken) throw new HttpsError('invalid-argument', 'Enter a valid search term.')
      query = query.where('searchTokens', 'array-contains', searchToken)
    }
    query = query.orderBy('updatedAt', 'desc')
  }

  if (parsed.cursor) {
    const cursorId = decodeCursor(parsed.cursor)
    const cursorSnap = await context.firmRef.collection('leads').doc(cursorId).get()
    if (!cursorSnap.exists) throw new HttpsError('invalid-argument', 'Invalid pagination cursor.')
    query = query.startAfter(cursorSnap)
  }

  const snapshot = await query.limit(limit + 1).get()
  const pageDocs = snapshot.docs.slice(0, limit)
  const labels = await memberLabels(context)
  return {
    items: pageDocs.map((doc) => leadClient(doc, timeZone, now, labels)),
    nextCursor:
      snapshot.docs.length > limit ? encodeCursor(pageDocs[pageDocs.length - 1]!.id) : null,
  }
})

async function listActivityPage(
  context: FirmContext,
  leadId: string,
  limit: number,
  cursor?: string,
) {
  let query = context.firmRef
    .collection('leads')
    .doc(leadId)
    .collection('activity')
    .orderBy('createdAt', 'desc')
  if (cursor) {
    const cursorId = decodeCursor(cursor)
    const cursorSnap = await context.firmRef
      .collection('leads')
      .doc(leadId)
      .collection('activity')
      .doc(cursorId)
      .get()
    if (!cursorSnap.exists) throw new HttpsError('invalid-argument', 'Invalid pagination cursor.')
    query = query.startAfter(cursorSnap)
  }
  const snap = await query.limit(limit + 1).get()
  const docs = snap.docs.slice(0, limit)
  return {
    items: docs.map((doc) => activityClient(doc)),
    nextCursor: snap.docs.length > limit ? encodeCursor(docs[docs.length - 1]!.id) : null,
  }
}

/** Lead detail plus the first bounded activity page. */
export const getLead = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(getLeadSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const timeZone = asString(dataOf(context.firmSnap).timezone, 'UTC')
  const leadSnap = await loadLead(context, parsed.leadId)
  const labels = await memberLabels(context)
  const activity = await listActivityPage(context, parsed.leadId, ACTIVITY_PAGE_SIZE)
  return { lead: leadClient(leadSnap, timeZone, new Date(), labels), activity }
})

/** Cursor-paginated lead activity history. */
export const listLeadActivity = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(listLeadActivitySchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  await loadLead(context, parsed.leadId)
  const limit = Math.min(parsed.limit ?? ACTIVITY_PAGE_SIZE, MAX_PAGE_SIZE)
  return listActivityPage(context, parsed.leadId, limit, parsed.cursor)
})

/** Pipeline stage counts + follow-up summary using bounded Firestore aggregations. */
export const getLeadSummary = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(getLeadSummarySchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const timeZone = asString(dataOf(context.firmSnap).timezone, 'UTC')
  const now = new Date()
  const leads = context.firmRef.collection('leads')
  const todayKey = firmDateKey(now, timeZone)

  const stageEntries = await Promise.all(
    LEAD_STATUSES.map(async (status) => {
      const snapshot = await leads.where('status', '==', status).count().get()
      return [status, snapshot.data().count] as const
    }),
  )
  const [overdueSnap, dueTodaySnap, noNextSnap] = await Promise.all([
    leads
      .where('isOpen', '==', true)
      .where('nextFollowUpAt', '<', Timestamp.fromDate(now))
      .count()
      .get(),
    leads.where('isOpen', '==', true).where('nextFollowUpDate', '==', todayKey).count().get(),
    leads.where('isOpen', '==', true).where('hasNextAction', '==', false).count().get(),
  ])
  return {
    stageCounts: Object.fromEntries(stageEntries) as Record<LeadStatus, number>,
    followUps: {
      overdue: overdueSnap.data().count,
      dueToday: dueTodaySnap.data().count,
      noNextAction: noNextSnap.data().count,
    },
  }
})
