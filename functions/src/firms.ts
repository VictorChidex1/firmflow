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
  requireRole,
  requireVerifiedAuth,
  slugifyFirmName,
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

  await db.runTransaction(async (transaction) => {
    const freshFirm = await transaction.get(context.firmRef)
    if (!freshFirm.exists || dataOf(freshFirm).status !== 'active') {
      throw new HttpsError('failed-precondition', 'This firm is not active.')
    }
    transaction.set(
      context.firmRef,
      {
        displayName: parsed.displayName,
        timezone: parsed.timezone,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
    transaction.set(
      context.firmRef.collection('auditEvents').doc(),
      auditEventDoc({
        actorUid: caller.uid,
        action: 'firm.settings_updated',
        resourceType: 'firm',
        resourceId: parsed.firmId,
        safeMetadata: { timezone: parsed.timezone },
      }),
    )
  })

  return {
    firm: {
      id: parsed.firmId,
      displayName: parsed.displayName,
      timezone: parsed.timezone,
    },
  }
})
