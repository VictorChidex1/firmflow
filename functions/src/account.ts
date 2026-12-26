import { getAuth } from 'firebase-admin/auth'
import { FieldValue } from 'firebase-admin/firestore'
import { onCall } from 'firebase-functions/v2/https'

import { CALLABLE_OPTIONS } from './callable-options'
import {
  type Caller,
  asString,
  dataOf,
  getDb,
  normalizeEmail,
  parseInput,
  readFirmContact,
  requireAuth,
  timestampToIso,
} from './tenancy'
import { ensureUserProfileSchema } from './tenancy-schema'

interface ProfileDocument {
  uid: string
  displayName: string
  email: string
  photoURL: string | null
  createdAt: string | null
  updatedAt: string | null
}

function fallbackDisplayName(caller: Caller): string {
  if (caller.displayName.trim()) return caller.displayName.trim()
  if (caller.email) return caller.email.split('@')[0] ?? 'User'
  return 'User'
}

async function ensureProfileRecord(
  caller: Caller,
  displayNameInput?: string,
): Promise<ProfileDocument> {
  const db = getDb()
  const ref = db.collection('users').doc(caller.uid)
  const snap = await ref.get()
  const existing = dataOf(snap)
  const existingName = asString(existing.displayName)
  const displayName = displayNameInput ?? (existingName || fallbackDisplayName(caller))
  const email = normalizeEmail(caller.email)
  const photoURL = caller.photoURL

  if (!snap.exists) {
    await ref.set({
      displayName,
      email,
      photoURL,
      status: 'active',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
  } else if (
    existingName !== displayName ||
    existing.email !== email ||
    (existing.photoURL ?? null) !== photoURL
  ) {
    await ref.set(
      {
        displayName,
        email,
        photoURL,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true },
    )
  }

  const saved = await ref.get()
  const data = dataOf(saved)
  return {
    uid: caller.uid,
    displayName: asString(data.displayName, displayName),
    email: asString(data.email, email),
    photoURL: typeof data.photoURL === 'string' ? data.photoURL : null,
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  }
}

/** Creates or updates the caller's minimal profile. Only Auth-verified identity fields are trusted. */
export const ensureUserProfile = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireAuth(request)
  const parsed = parseInput(ensureUserProfileSchema, request.data ?? {})
  const profile = await ensureProfileRecord(caller, parsed.displayName)
  return { profile }
})

/**
 * Returns profile + active firm memberships for the signed-in user.
 * Removed/suspended memberships and non-active firms are never returned.
 */
export const listMyFirms = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireAuth(request)
  const db = getDb()
  const profile = await ensureProfileRecord(caller)

  const memberDocs = await db.collectionGroup('members').where('uid', '==', caller.uid).get()
  const activeMemberships = memberDocs.docs
    .map((doc) => ({ doc, data: dataOf(doc) }))
    .filter(({ data }) => data.status === 'active')
    .map(({ doc, data }) => ({
      firmRef: doc.ref.parent.parent,
      role: asString(data.role, 'staff'),
    }))
    .filter(
      (entry): entry is { firmRef: NonNullable<typeof entry.firmRef>; role: string } =>
        entry.firmRef !== null,
    )

  const uniqueFirmRefs = [
    ...new Map(activeMemberships.map((m) => [m.firmRef.id, m.firmRef])).values(),
  ]
  const firmSnaps = uniqueFirmRefs.length > 0 ? await db.getAll(...uniqueFirmRefs) : []
  const firms = firmSnaps
    .filter((snap) => snap.exists && asString(dataOf(snap).status) === 'active')
    .map((snap) => {
      const data = dataOf(snap)
      const membership = activeMemberships.find((m) => m.firmRef.id === snap.id)
      return {
        id: snap.id,
        displayName: asString(data.displayName),
        slug: asString(data.slug),
        timezone: asString(data.timezone, 'UTC'),
        locale: asString(data.locale, 'en-US'),
        contact: readFirmContact(data.contact),
        status: asString(data.status, 'active'),
        role: membership?.role ?? 'staff',
        createdAt: timestampToIso(data.createdAt),
      }
    })
    .sort((a, b) => a.displayName.localeCompare(b.displayName))

  return { profile, firms }
})

/** Revokes all refresh tokens for the signed-in account (sign out of all sessions). */
export const revokeMySessions = onCall(CALLABLE_OPTIONS, async (request) => {
  const caller = requireAuth(request)
  getDb()
  await getAuth().revokeRefreshTokens(caller.uid)
  return { revoked: true }
})
