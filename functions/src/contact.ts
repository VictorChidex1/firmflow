import { createHash } from 'node:crypto'

import { getApps, initializeApp } from 'firebase-admin/app'
import {
  FieldValue,
  Timestamp,
  getFirestore,
  type DocumentSnapshot,
  type Transaction,
} from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'
import { z } from 'zod'

import { contactEnquirySchema } from './contact-schema'

if (getApps().length === 0) {
  initializeApp()
}

const REGION = 'us-central1'
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000
const RATE_LIMIT_MAX = 5
const PAGE_DEFAULT = 25
const PAGE_MAX = 50

const SHARED_OPTIONS = {
  region: REGION,
  minInstances: 0,
  maxInstances: 5,
  timeoutSeconds: 30,
  memory: '256MiB' as const,
  // App Check enforcement is added in the security-readiness phase.
  enforceAppCheck: false,
}

function hashIp(ip: string): string {
  return createHash('sha256').update(ip).digest('hex').slice(0, 32)
}

function safeError(message: string): HttpsError {
  return new HttpsError('internal', message)
}

/**
 * Public contact form submission. Validates input, enforces a honeypot and a
 * basic per-IP rate limit, then stores the message in the server-only
 * `contactMessages` collection. No email is sent — success means the enquiry
 * was received and stored.
 */
export const submitContactEnquiry = onCall(SHARED_OPTIONS, async (request) => {
  const parsed = contactEnquirySchema.safeParse(request.data)
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Please check the highlighted fields and try again.', {
      issues: parsed.error.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    })
  }

  const data = parsed.data

  if (data.hp !== '') {
    // Honeypot filled — reject silently without writing anything.
    throw new HttpsError('invalid-argument', 'Your message could not be submitted.')
  }

  const db = getFirestore()
  const ip = request.rawRequest?.ip ?? 'unknown'
  const rateRef = db.collection('contactRateLimits').doc(hashIp(ip))
  const messageRef = db.collection('contactMessages').doc()
  const now = Date.now()

  try {
    await db.runTransaction(async (transaction: Transaction) => {
      const rateSnap = await transaction.get(rateRef)
      const current = rateSnap.data() as { count?: number; resetAt?: Timestamp } | undefined
      const resetAt = current?.resetAt?.toMillis() ?? 0
      const count = resetAt > now ? (current?.count ?? 0) : 0

      if (count >= RATE_LIMIT_MAX) {
        throw new HttpsError(
          'resource-exhausted',
          'Too many messages were sent recently. Please try again later.',
        )
      }

      transaction.set(
        rateRef,
        {
          count: count + 1,
          resetAt: Timestamp.fromMillis(resetAt > now ? resetAt : now + RATE_LIMIT_WINDOW_MS),
          updatedAt: FieldValue.serverTimestamp(),
        },
        { merge: true },
      )

      transaction.set(messageRef, {
        name: data.name,
        workEmail: data.workEmail,
        firmName: data.firmName,
        enquiryType: data.enquiryType,
        message: data.message,
        websiteUrl: data.websiteUrl,
        status: 'new',
        source: 'public_contact_form',
        createdAt: FieldValue.serverTimestamp(),
      })
    })
  } catch (error) {
    if (error instanceof HttpsError) throw error
    // Never log the message body or contact details.
    console.error(
      '[contact] failed to store enquiry:',
      error instanceof Error ? error.name : 'unknown error',
    )
    throw safeError('We could not receive your message right now. Please try again shortly.')
  }

  return { ok: true, id: messageRef.id }
})

const listInputSchema = z.object({
  limit: z.number().int().min(1).max(PAGE_MAX).optional(),
  cursor: z.string().min(1).max(200).optional(),
})

/**
 * Platform-admin inbox. Requires an authenticated caller whose UID has a
 * `platformAdmins/{uid}` document. Returns bounded, newest-first pages with
 * only client-safe fields (never internal metadata or rate-limit keys).
 */
export const listContactEnquiries = onCall(SHARED_OPTIONS, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to view contact enquiries.')
  }

  const db = getFirestore()
  const adminSnap = await db.collection('platformAdmins').doc(request.auth.uid).get()
  if (!adminSnap.exists) {
    throw new HttpsError('permission-denied', "You don't have access to contact enquiries.")
  }

  const parsed = listInputSchema.safeParse(request.data ?? {})
  if (!parsed.success) {
    throw new HttpsError('invalid-argument', 'Invalid request.')
  }

  const limit = parsed.data.limit ?? PAGE_DEFAULT
  let query = db
    .collection('contactMessages')
    .orderBy('createdAt', 'desc')
    .limit(limit + 1)

  if (parsed.data.cursor) {
    const cursorSnap = await db.collection('contactMessages').doc(parsed.data.cursor).get()
    if (!cursorSnap.exists) {
      throw new HttpsError('invalid-argument', 'Invalid pagination cursor.')
    }
    query = query.startAfter(cursorSnap)
  }

  const snapshot = await query.get()
  const docs = snapshot.docs.slice(0, limit)
  const items = docs.map((doc: DocumentSnapshot) => {
    const data = doc.data() as Record<string, unknown>
    const createdValue = data.createdAt as Timestamp | undefined
    const createdAt = createdValue instanceof Timestamp ? createdValue.toDate().toISOString() : null
    return {
      id: doc.id,
      name: typeof data.name === 'string' ? data.name : '',
      workEmail: typeof data.workEmail === 'string' ? data.workEmail : '',
      firmName: typeof data.firmName === 'string' ? data.firmName : '',
      enquiryType: typeof data.enquiryType === 'string' ? data.enquiryType : 'general',
      message: typeof data.message === 'string' ? data.message : '',
      websiteUrl: typeof data.websiteUrl === 'string' ? data.websiteUrl : '',
      status: typeof data.status === 'string' ? data.status : 'new',
      createdAt,
    }
  })

  return {
    items,
    nextCursor: snapshot.docs.length > limit ? docs[docs.length - 1].id : null,
  }
})
