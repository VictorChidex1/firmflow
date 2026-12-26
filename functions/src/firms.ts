import { FieldValue } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

import { CALLABLE_OPTIONS } from './callable-options'
import {
  asString,
  auditEventDoc,
  dataOf,
  getDb,
  normalizeEmail,
  parseInput,
  requireActiveMember,
  EMPTY_FIRM_CONTACT,
  readFirmContact,
  requireRole,
  requireVerifiedAuth,
  slugifyFirmName,
  asRecord,
  type FirmRoleValue,
} from './tenancy'
import { createFirmSchema, updateFirmSettingsSchema } from './tenancy-schema'

/** Creates a firm and its initial owner membership atomically. */
export const createFirm = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(createFirmSchema, request.data ?? {})
  const db = getDb()
  const firmRef = db.collection('firms').doc()
  const memberRef = firmRef.collection('members').doc(caller.uid)
  const auditRef = firmRef.collection('auditEvents').doc()
  const profileSnap = await db.collection('users').doc(caller.uid).get()
  const profileName = asString(dataOf(profileSnap).displayName)
  const displayName = profileName || caller.displayName || caller.email.split('@')[0] || 'Owner'
  const email = normalizeEmail(caller.email)

  const baseSlug = slugifyFirmName(parsed.displayName)
  let slug = ''

  await db.runTransaction(async (transaction) => {
    for (let attempt = 1; attempt <= 25; attempt += 1) {
      const candidate = attempt === 1 ? baseSlug : `${baseSlug}-${attempt}`
      const slugRef = db.collection('firmSlugs').doc(candidate)
      const slugSnap = await transaction.get(slugRef)
      if (!slugSnap.exists) {
        slug = candidate
        transaction.set(slugRef, {
          firmId: firmRef.id,
          createdAt: FieldValue.serverTimestamp(),
        })
        break
      }
    }
    if (!slug) {
      throw new HttpsError(
        'already-exists',
        'A workspace with that name already exists. Try a more specific firm name.',
      )
    }

    transaction.set(firmRef, {
      displayName: parsed.displayName,
      slug,
      ownerUid: caller.uid,
      status: 'active',
      timezone: parsed.timezone,
      locale: parsed.locale,
      contact: { ...EMPTY_FIRM_CONTACT },
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(memberRef, {
      uid: caller.uid,
      email,
      displayName,
      role: 'owner',
      status: 'active',
      invitedBy: null,
      invitedAt: null,
      joinedAt: FieldValue.serverTimestamp(),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    transaction.set(
      auditRef,
      auditEventDoc({
        actorUid: caller.uid,
        action: 'firm.created',
        resourceType: 'firm',
        resourceId: firmRef.id,
        safeMetadata: { slug, timezone: parsed.timezone },
      }),
    )
  })

  return {
    firm: {
      id: firmRef.id,
      displayName: parsed.displayName,
      slug,
      timezone: parsed.timezone,
      locale: parsed.locale,
      contact: { ...EMPTY_FIRM_CONTACT },
      status: 'active',
      role: 'owner',
    },
    membership: { role: 'owner', status: 'active' },
  }
})

/** Updates approved firm settings (owner/admin only). */
export const updateFirmSettings = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireVerifiedAuth(request)
  const parsed = parseInput(updateFirmSettingsSchema, request.data ?? {})
  const db = getDb()
  const context = await requireActiveMember(db, parsed.firmId, caller.uid)
  const allowed: FirmRoleValue[] = ['owner', 'admin']
  requireRole(context.role, allowed)

  let updated: {
    displayName?: string
    timezone?: string
    locale?: string
    contact?: Record<string, string>
  } = {}

  await db.runTransaction(async (transaction) => {
    const freshFirm = await transaction.get(context.firmRef)
    if (!freshFirm.exists || dataOf(freshFirm).status !== 'active') {
      throw new HttpsError('failed-precondition', 'This firm is not active.')
    }
    const current = dataOf(freshFirm)
    const changes: Record<string, unknown> = {}
    const changedFields: string[] = []

    if (parsed.displayName !== undefined && parsed.displayName !== current.displayName) {
      changes.displayName = parsed.displayName
      changedFields.push('displayName')
    }
    if (parsed.timezone !== undefined && parsed.timezone !== current.timezone) {
      changes.timezone = parsed.timezone
      changedFields.push('timezone')
    }
    if (parsed.locale !== undefined && parsed.locale !== current.locale) {
      changes.locale = parsed.locale
      changedFields.push('locale')
    }
    if (parsed.contact !== undefined) {
      const nextContact = readFirmContact(parsed.contact)
      const currentContact = readFirmContact(current.contact)
      if (JSON.stringify(nextContact) !== JSON.stringify(currentContact)) {
        changes.contact = nextContact
        changedFields.push('contact')
      }
    }

    if (changedFields.length > 0) {
      transaction.set(
        context.firmRef,
        { ...changes, updatedAt: FieldValue.serverTimestamp() },
        { merge: true },
      )
      transaction.set(
        context.firmRef.collection('auditEvents').doc(),
        auditEventDoc({
          actorUid: caller.uid,
          action: 'firm.settings_updated',
          resourceType: 'firm',
          resourceId: parsed.firmId,
          safeMetadata: { fields: changedFields.join(',') },
        }),
      )
    }

    updated = {
      ...(changes.displayName !== undefined ? { displayName: String(changes.displayName) } : {}),
      ...(changes.timezone !== undefined ? { timezone: String(changes.timezone) } : {}),
      ...(changes.locale !== undefined ? { locale: String(changes.locale) } : {}),
      ...(changes.contact !== undefined
        ? { contact: changes.contact as Record<string, string> }
        : {}),
    }
  })

  const fresh = await context.firmRef.get()
  const data = asRecord(fresh.data())
  return {
    firm: {
      id: parsed.firmId,
      displayName: asString(data.displayName),
      timezone: asString(data.timezone, 'UTC'),
      locale: asString(data.locale, 'en-US'),
      contact: readFirmContact(data.contact),
      ...updated,
    },
  }
})
