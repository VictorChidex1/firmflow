import { createHash, randomBytes } from 'node:crypto'

import { getApps, initializeApp } from 'firebase-admin/app'
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type DocumentReference,
  type DocumentSnapshot,
  type Firestore,
} from 'firebase-admin/firestore'
import { HttpsError } from 'firebase-functions/v2/https'
import type { ZodType } from 'zod'

import { ASSIGNABLE_FIRM_ROLES, INVITATION_TTL_DAYS } from './tenancy-schema'

export type FirmRoleValue = 'owner' | 'admin' | 'manager' | 'staff' | 'read_only'
export type AssignableRole = (typeof ASSIGNABLE_FIRM_ROLES)[number]

export interface Caller {
  uid: string
  email: string
  emailVerified: boolean
  displayName: string
  photoURL: string | null
}

interface CallableAuthLike {
  auth?: {
    uid: string
    token: {
      email?: string
      name?: string
      picture?: string
      email_verified?: boolean
    }
  }
}

export function getDb(): Firestore {
  if (getApps().length === 0) initializeApp()
  return getFirestore()
}

export function parseInput<T>(schema: ZodType<T>, data: unknown): T {
  const parsed = schema.safeParse(data)
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Please check the highlighted fields and try again.', {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.map(String).join('.'),
        message: issue.message,
      })),
    })
  }
  return parsed.data
}

export function requireAuth(request: CallableAuthLike): Caller {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to continue.')
  }
  const token = request.auth.token
  return {
    uid: request.auth.uid,
    email: typeof token.email === 'string' ? token.email : '',
    emailVerified: token.email_verified === true,
    displayName: typeof token.name === 'string' ? token.name : '',
    photoURL: typeof token.picture === 'string' ? token.picture : null,
  }
}

export function requireVerifiedAuth(request: CallableAuthLike): Caller {
  const caller = requireAuth(request)
  if (!caller.emailVerified) {
    throw new HttpsError('failed-precondition', 'Verify your email address before continuing.')
  }
  if (!caller.email) {
    throw new HttpsError('failed-precondition', 'Your account needs a verified email address.')
  }
  return caller
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

export function hashInvitationToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}

export function generateInvitationToken(): string {
  return randomBytes(32).toString('base64url')
}

export function invitationExpiryDate(now = Date.now()): Date {
  return new Date(now + INVITATION_TTL_DAYS * 24 * 60 * 60 * 1000)
}

export function slugifyFirmName(displayName: string): string {
  const base = displayName
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48)
    .replace(/-+$/g, '')
  return base || 'firm'
}

export function timestampToIso(value: unknown): string | null {
  if (value instanceof Timestamp) return value.toDate().toISOString()
  if (value instanceof Date) return value.toISOString()
  return null
}

export function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

export const EMPTY_FIRM_CONTACT = {
  email: '',
  phone: '',
  website: '',
  addressLine1: '',
  addressLine2: '',
  city: '',
  region: '',
  postalCode: '',
  country: '',
} as const

export function readFirmContact(raw: unknown): Record<keyof typeof EMPTY_FIRM_CONTACT, string> {
  const source = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {}
  return {
    email: asString(source.email),
    phone: asString(source.phone),
    website: asString(source.website),
    addressLine1: asString(source.addressLine1),
    addressLine2: asString(source.addressLine2),
    city: asString(source.city),
    region: asString(source.region),
    postalCode: asString(source.postalCode),
    country: asString(source.country),
  }
}

export function asRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null ? (value as Record<string, unknown>) : {}
}

export function dataOf(snapshot: DocumentSnapshot): Record<string, unknown> {
  return (snapshot.data() ?? {}) as Record<string, unknown>
}

export interface FirmContext {
  db: Firestore
  firmRef: DocumentReference
  firmSnap: DocumentSnapshot
  memberRef: DocumentReference
  memberSnap: DocumentSnapshot
  role: FirmRoleValue
}

export function assertActiveMembershipSnapshots(
  firmSnap: DocumentSnapshot,
  memberSnap: DocumentSnapshot,
  uid: string,
): { firmRef: DocumentReference; memberRef: DocumentReference; role: FirmRoleValue } {
  const firmRef = firmSnap.ref
  if (!firmSnap.exists) {
    throw new HttpsError('not-found', 'Firm not found.')
  }
  const firm = dataOf(firmSnap)
  if (firm.status !== 'active') {
    throw new HttpsError('failed-precondition', 'This firm is not active.')
  }
  const memberRef = firmRef.collection('members').doc(uid)
  if (!memberSnap.exists) {
    throw new HttpsError('permission-denied', 'You do not have access to this firm.')
  }
  const member = dataOf(memberSnap)
  if (member.status !== 'active') {
    throw new HttpsError('permission-denied', 'You do not have access to this firm.')
  }
  return { firmRef, memberRef, role: asString(member.role, 'staff') as FirmRoleValue }
}

/** Loads firm + caller membership and enforces active firm + active membership. */
export async function requireActiveMember(
  db: Firestore,
  firmId: string,
  uid: string,
): Promise<FirmContext> {
  const firmRef = db.collection('firms').doc(firmId)
  const memberRef = firmRef.collection('members').doc(uid)
  const [firmSnap, memberSnap] = await Promise.all([firmRef.get(), memberRef.get()])
  const access = assertActiveMembershipSnapshots(firmSnap, memberSnap, uid)
  return {
    db,
    firmRef,
    firmSnap,
    memberRef,
    memberSnap,
    role: access.role,
  }
}

export function canInviteRole(callerRole: FirmRoleValue, role: AssignableRole): boolean {
  if (callerRole === 'owner') return true
  if (callerRole === 'admin') return role === 'manager' || role === 'staff'
  return false
}

export function canManageMemberRole(callerRole: FirmRoleValue, targetRole: FirmRoleValue): boolean {
  if (targetRole === 'owner' || targetRole === 'read_only') return false
  if (callerRole === 'owner')
    return targetRole === 'admin' || targetRole === 'manager' || targetRole === 'staff'
  if (callerRole === 'admin') return targetRole === 'manager' || targetRole === 'staff'
  return false
}

export function requireRole(
  callerRole: FirmRoleValue,
  allowed: FirmRoleValue[],
  message = 'Your role does not allow this action.',
): void {
  if (!allowed.includes(callerRole)) {
    throw new HttpsError('permission-denied', message)
  }
}

export interface AuditInput {
  actorUid: string
  action: string
  resourceType: string
  resourceId: string
  safeMetadata?: Record<string, string | number | boolean | null>
}

export function auditEventDoc(input: AuditInput) {
  return {
    actorUid: input.actorUid,
    action: input.action,
    resourceType: input.resourceType,
    resourceId: input.resourceId,
    result: 'success',
    safeMetadata: input.safeMetadata ?? {},
    createdAt: FieldValue.serverTimestamp(),
  }
}

export function safeNowIso(): string {
  return new Date().toISOString()
}
