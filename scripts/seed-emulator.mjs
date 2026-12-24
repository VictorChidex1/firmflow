#!/usr/bin/env node
/**
 * Seeds the LOCAL Firebase Emulator Suite only — never production.
 *
 * Creates synthetic Auth users, a platformAdmins allowlist doc, and a few
 * fictional contactMessages so the protected /app/enquiries inbox can be tested.
 * Refuses to run unless both emulators respond on localhost.
 *
 * Start emulators first:  npm run emulators
 * Then in another terminal: npm run seed:emulator
 */

const AUTH_HOST = 'http://127.0.0.1:9099'
const FIRESTORE_HOST = 'http://127.0.0.1:8080'
const PROJECT_ID = 'firmflow-c21a0'
const API_KEY = 'demo-key'

const ADMIN_EMAIL = 'admin@firmflow.test'
const MEMBER_EMAIL = 'member@firmflow.test'
const PASSWORD = 'FirmFlow-Demo-2026!'

const DOCS_BASE = `${FIRESTORE_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents`

async function reachable(url) {
  try {
    const response = await fetch(url)
    return response.status < 500
  } catch {
    return false
  }
}

async function ensureUser(email) {
  const signUp = await fetch(
    `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }),
    },
  )
  const signUpBody = await signUp.json()
  if (signUp.ok && signUpBody.localId) return signUpBody.localId

  const signIn = await fetch(
    `${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password: PASSWORD, returnSecureToken: true }),
    },
  )
  const signInBody = await signIn.json()
  if (signIn.ok && signInBody.localId) return signInBody.localId
  throw new Error(
    `Could not create or sign in emulator user ${email}: ${JSON.stringify(signInBody)}`,
  )
}

async function patchDoc(collection, id, fields) {
  const response = await fetch(`${DOCS_BASE}/${collection}/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' },
    body: JSON.stringify({ fields }),
  })
  if (!response.ok) {
    throw new Error(`Firestore seed failed for ${collection}/${id}: ${await response.text()}`)
  }
}

const str = (value) => ({ stringValue: value })
const ts = (date) => ({ timestampValue: date.toISOString() })

async function main() {
  const authUp = await reachable(AUTH_HOST)
  const firestoreUp = await reachable(FIRESTORE_HOST)
  if (!authUp || !firestoreUp) {
    console.error(
      'Emulators are not running on 127.0.0.1:9099 / 8080. Start them first with `npm run emulators`.',
    )
    process.exit(1)
  }

  const adminUid = await ensureUser(ADMIN_EMAIL)
  const memberUid = await ensureUser(MEMBER_EMAIL)

  // Platform-admin allowlist (server-only collection; client rules deny all reads).
  await patchDoc('platformAdmins', adminUid, {
    role: str('platform_admin'),
    email: str(ADMIN_EMAIL),
    createdAt: ts(new Date()),
  })

  const now = Date.now()
  const seededMessages = [
    {
      id: 'seed-enquiry-001',
      name: 'Avery Synthetic',
      workEmail: 'avery@example.invalid',
      firmName: 'Northwind Demo Accounting',
      enquiryType: 'product',
      message:
        'Synthetic sample enquiry: we are evaluating FirmFlow for lead management and client onboarding across a five-person team.',
      status: 'new',
      minutesAgo: 14,
    },
    {
      id: 'seed-enquiry-002',
      name: 'Jordan Sample',
      workEmail: 'jordan@example.invalid',
      firmName: 'Harbor Demo Bookkeeping',
      enquiryType: 'general',
      message:
        'Synthetic sample enquiry: how does the Client Portal work for clients who need to submit document requests?',
      status: 'new',
      minutesAgo: 135,
    },
    {
      id: 'seed-enquiry-003',
      name: 'Casey Placeholder',
      workEmail: 'casey@example.invalid',
      firmName: 'Placeholder Tax Partners',
      enquiryType: 'custom-requirements',
      message:
        'Synthetic sample enquiry: we would like to discuss multi-office setup and custom onboarding templates.',
      status: 'new',
      minutesAgo: 1490,
    },
  ]

  for (const message of seededMessages) {
    await patchDoc('contactMessages', message.id, {
      name: str(message.name),
      workEmail: str(message.workEmail),
      firmName: str(message.firmName),
      enquiryType: str(message.enquiryType),
      message: str(message.message),
      websiteUrl: str(''),
      status: str(message.status),
      source: str('seed_synthetic'),
      createdAt: ts(new Date(now - message.minutesAgo * 60_000)),
    })
  }

  console.log('Emulator seed complete (synthetic data only).')
  console.log('  Platform admin :', ADMIN_EMAIL, '/', PASSWORD)
  console.log('  Non-admin user :', MEMBER_EMAIL, '/', PASSWORD)
  console.log('  Seeded contactMessages:', seededMessages.length)
  console.log('  Admin UID:', adminUid, '| member UID:', memberUid)
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
