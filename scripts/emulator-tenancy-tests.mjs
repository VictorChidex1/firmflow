#!/usr/bin/env node
/**
 * Isolated emulator tests for Phase 3:
 * - Firestore Security Rules for users/firms/members
 * - Callable authorization, roles, invitations, suspension/removal, audit
 * Run via `npm run test:emulator` (the runner starts a throwaway demo emulator).
 */
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const scriptDir = path.dirname(fileURLToPath(import.meta.url))
const repoRoot = path.resolve(scriptDir, '..')
const require = createRequire(path.join(repoRoot, 'functions', 'package.json'))

const { initializeApp } = require('firebase-admin/app')
const { getAuth } = require('firebase-admin/auth')
const { getFirestore, Timestamp } = require('firebase-admin/firestore')

const PROJECT_ID = process.env.EMU_PROJECT ?? 'demo-firmflow-phase3'
const FUNCTIONS_PORT = process.env.EMU_FUNCTIONS_PORT ?? '5101'
const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST
const FIRESTORE_HOST = process.env.FIRESTORE_EMULATOR_HOST

if (!AUTH_HOST || !FIRESTORE_HOST) {
  console.error('Emulator environment variables are missing. Run through `npm run test:emulator`.')
  process.exit(1)
}
if (
  !/^(127\.0\.0\.1|localhost):/.test(AUTH_HOST) ||
  !/^(127\.0\.0\.1|localhost):/.test(FIRESTORE_HOST)
) {
  console.error('Refusing to run: emulator hosts must be localhost.')
  process.exit(1)
}

initializeApp({ projectId: PROJECT_ID })
const auth = getAuth()
const db = getFirestore()
const FIRESTORE_REST = `http://${FIRESTORE_HOST}/v1/projects/${PROJECT_ID}/databases/(default)/documents`
const FUNCTIONS_BASE = `http://127.0.0.1:${FUNCTIONS_PORT}/${PROJECT_ID}/us-central1`

const results = []
function check(name, pass, detail = '') {
  results.push({ name, pass })
  console.log(`${pass ? 'PASS' : 'FAIL'} | ${name}${detail ? ` | ${detail}` : ''}`)
}

async function exchangeCustomToken(uid) {
  const token = await auth.createCustomToken(uid)
  const response = await fetch(
    `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithCustomToken?key=demo-key`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, returnSecureToken: true }),
    },
  )
  const body = await response.json()
  if (!response.ok || !body.idToken) {
    throw new Error(`token exchange failed for ${uid}: ${JSON.stringify(body)}`)
  }
  return body.idToken
}

async function createUser(prefix, emailVerified = true) {
  const uid = `${prefix}-${Math.random().toString(36).slice(2, 8)}`
  const email = `${prefix}@phase3.invalid`
  await auth.createUser({
    uid,
    email,
    emailVerified,
    displayName: prefix.replace(/-/g, ' '),
    password: 'Synthetic-Test-Pass-1!',
  })
  return { uid, email, token: await exchangeCustomToken(uid) }
}

async function call(name, data, idToken) {
  const headers = { 'Content-Type': 'application/json' }
  if (idToken) headers.Authorization = `Bearer ${idToken}`
  const response = await fetch(`${FUNCTIONS_BASE}/${name}`, {
    method: 'POST',
    headers,
    body: JSON.stringify({ data }),
  })
  const text = await response.text()
  let body
  try {
    body = JSON.parse(text)
  } catch {
    body = text
  }
  return { status: response.status, body }
}

const resultOf = (response) => response.body?.result
const errorStatus = (response) => response.body?.error?.status ?? ''

async function rulesRequest(method, pathSuffix, idToken, body) {
  const headers = { 'Content-Type': 'application/json' }
  if (idToken) headers.Authorization = `Bearer ${idToken}`
  const response = await fetch(`${FIRESTORE_REST}/${pathSuffix}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  })
  return response.status
}

async function main() {
  // Synthetic accounts.
  const ownerA = await createUser('owner-a')
  const adminA = await createUser('admin-a')
  const managerA = await createUser('manager-a')
  const staffA = await createUser('staff-a')
  const extraA = await createUser('extra-a')
  const ownerB = await createUser('owner-b')
  const outsider = await createUser('outsider')
  const unverified = await createUser('unverified', false)

  // 1. Authentication requirements.
  check(
    'ensureUserProfile rejects unauthenticated callers',
    (await call('ensureUserProfile', {}, null)).status === 401,
  )
  check(
    'listMyFirms rejects unauthenticated callers',
    (await call('listMyFirms', {}, null)).status === 401,
  )
  check(
    'createFirm rejects unauthenticated callers',
    (await call('createFirm', { displayName: 'No Auth', timezone: 'UTC' }, null)).status === 401,
  )
  check(
    'listFirmTeam rejects unauthenticated callers',
    (await call('listFirmTeam', { firmId: 'x' }, null)).status === 401,
  )

  // 2. Minimal profile via callable; client rules allow own read, deny writes.
  const profileResult = await call('ensureUserProfile', { displayName: 'Owner A' }, ownerA.token)
  check(
    'ensureUserProfile creates minimal profile',
    profileResult.status === 200 && resultOf(profileResult)?.profile?.email === ownerA.email,
    JSON.stringify(resultOf(profileResult)?.profile),
  )
  const ownUserRead = await rulesRequest('GET', `users/${ownerA.uid}`, ownerA.token)
  const otherUserRead = await rulesRequest('GET', `users/${ownerA.uid}`, outsider.token)
  const ownUserWrite = await rulesRequest(
    'PATCH',
    `users/${ownerA.uid}?updateMask.fieldPaths=displayName`,
    ownerA.token,
    {
      fields: { displayName: { stringValue: 'Tampered' } },
    },
  )
  check('users rule: owner can read own profile', ownUserRead === 200, `status=${ownUserRead}`)
  check(
    'users rule: another user cannot read profile',
    otherUserRead >= 400,
    `status=${otherUserRead}`,
  )
  check('users rule: client writes are denied', ownUserWrite >= 400, `status=${ownUserWrite}`)

  // 3. Verification gate + firm creation with initial owner membership.
  const unverifiedFirm = await call(
    'createFirm',
    { displayName: 'Unverified Firm', timezone: 'UTC' },
    unverified.token,
  )
  check(
    'unverified email cannot create a firm',
    unverifiedFirm.status >= 400 && errorStatus(unverifiedFirm) === 'FAILED_PRECONDITION',
    JSON.stringify(unverifiedFirm.body),
  )

  const firmAResult = await call(
    'createFirm',
    { displayName: 'Northwind Phase3', timezone: 'UTC' },
    ownerA.token,
  )
  const firmA = resultOf(firmAResult)?.firm
  const firmBResult = await call(
    'createFirm',
    { displayName: 'Harbor Phase3', timezone: 'UTC' },
    ownerB.token,
  )
  const firmB = resultOf(firmBResult)?.firm
  check(
    'owner A creates firm with initial owner membership',
    firmAResult.status === 200 && firmA?.role === 'owner',
    JSON.stringify(firmA),
  )
  check(
    'owner B creates a second isolated firm',
    firmBResult.status === 200 && firmB?.id !== firmA?.id && firmB?.role === 'owner',
    JSON.stringify(firmB),
  )

  const firmADoc = await db.collection('firms').doc(firmA.id).get()
  const ownerAMember = await db
    .collection('firms')
    .doc(firmA.id)
    .collection('members')
    .doc(ownerA.uid)
    .get()
  const createdAudit = await db
    .collection('firms')
    .doc(firmA.id)
    .collection('auditEvents')
    .where('action', '==', 'firm.created')
    .get()
  check(
    'firm + owner member document + firm.created audit are written',
    firmADoc.exists &&
      firmADoc.get('ownerUid') === ownerA.uid &&
      firmADoc.get('status') === 'active' &&
      ownerAMember.get('role') === 'owner' &&
      ownerAMember.get('status') === 'active' &&
      createdAudit.size === 1,
  )
  check(
    'new firm defaults to en-US locale and empty contact details',
    firmADoc.get('locale') === 'en-US' &&
      typeof firmADoc.get('contact') === 'object' &&
      firmADoc.get('contact').email === '' &&
      firmADoc.get('contact').country === '',
  )

  const listA = resultOf(await call('listMyFirms', {}, ownerA.token))
  const listB = resultOf(await call('listMyFirms', {}, ownerB.token))
  check(
    'listMyFirms returns only the caller memberships',
    listA?.firms?.length === 1 &&
      listA.firms[0].id === firmA.id &&
      listB?.firms?.length === 1 &&
      listB.firms[0].id === firmB.id,
  )

  // 4. Rules: own firm/member reads allowed; cross-firm and writes denied.
  check(
    'rules: active member reads own firm',
    (await rulesRequest('GET', `firms/${firmA.id}`, ownerA.token)) === 200,
  )
  check(
    'rules: active member reads own firm members',
    (await rulesRequest('GET', `firms/${firmA.id}/members/${ownerA.uid}`, ownerA.token)) === 200,
  )
  const crossFirmA = await rulesRequest('GET', `firms/${firmB.id}`, ownerA.token)
  const crossMemberA = await rulesRequest(
    'GET',
    `firms/${firmB.id}/members/${ownerB.uid}`,
    ownerA.token,
  )
  const outsiderFirm = await rulesRequest('GET', `firms/${firmA.id}`, outsider.token)
  const unauthFirm = await rulesRequest('GET', `firms/${firmA.id}`, null)
  const writeFirm = await rulesRequest(
    'PATCH',
    `firms/${firmA.id}?updateMask.fieldPaths=displayName`,
    ownerA.token,
    {
      fields: { displayName: { stringValue: 'Forged' } },
    },
  )
  const writeMember = await rulesRequest(
    'PATCH',
    `firms/${firmA.id}/members/${ownerA.uid}?updateMask.fieldPaths=role`,
    ownerA.token,
    {
      fields: { role: { stringValue: 'owner' } },
    },
  )
  const forgeMember = await rulesRequest(
    'PATCH',
    `firms/${firmA.id}/members/${outsider.uid}`,
    outsider.token,
    {
      fields: {
        uid: { stringValue: outsider.uid },
        role: { stringValue: 'owner' },
        status: { stringValue: 'active' },
      },
    },
  )
  check('rules: member of A cannot read firm B', crossFirmA >= 400, `status=${crossFirmA}`)
  check(
    'rules: member of A cannot read firm B members',
    crossMemberA >= 400,
    `status=${crossMemberA}`,
  )
  check('rules: outsider cannot read firm A', outsiderFirm >= 400, `status=${outsiderFirm}`)
  check('rules: unauthenticated reads denied', unauthFirm >= 400, `status=${unauthFirm}`)
  check('rules: client cannot write firm', writeFirm >= 400, `status=${writeFirm}`)
  check('rules: client cannot write member role', writeMember >= 400, `status=${writeMember}`)
  check(
    'rules: client cannot forge an owner membership',
    forgeMember >= 400,
    `status=${forgeMember}`,
  )

  // 5. Invitations: token flow, role validation, email match, replay idempotency.
  const inviteAdmin = await call(
    'createFirmInvitation',
    { firmId: firmA.id, email: adminA.email, role: 'admin' },
    ownerA.token,
  )
  const adminInvite = resultOf(inviteAdmin)
  check(
    'owner can invite an admin with a one-time token',
    inviteAdmin.status === 200 &&
      typeof adminInvite?.token === 'string' &&
      adminInvite.token.length >= 32,
    `status=${inviteAdmin.status}`,
  )
  const storedInvite = await db
    .collection('firms')
    .doc(firmA.id)
    .collection('invitations')
    .doc(adminInvite.invitation.id)
    .get()
  check(
    'raw invitation token is never stored',
    storedInvite.exists &&
      storedInvite.get('tokenHash') !== adminInvite.token &&
      !JSON.stringify(storedInvite.data()).includes(adminInvite.token),
  )

  const preview = resultOf(
    await call('getInvitationPreview', { token: adminInvite.token }, adminA.token),
  )
  check(
    'invitee can preview invitation',
    preview?.invitation?.firmDisplayName === 'Northwind Phase3' &&
      preview.invitation.role === 'admin' &&
      preview.invitation.status === 'pending',
    JSON.stringify(preview),
  )

  const wrongEmailAccept = await call(
    'acceptFirmInvitation',
    { token: adminInvite.token },
    outsider.token,
  )
  check(
    'invitation cannot be accepted by a different email',
    wrongEmailAccept.status >= 400 && errorStatus(wrongEmailAccept) === 'PERMISSION_DENIED',
    JSON.stringify(wrongEmailAccept.body),
  )

  const acceptAdmin = await call('acceptFirmInvitation', { token: adminInvite.token }, adminA.token)
  check(
    'matching verified invitee accepts invitation',
    acceptAdmin.status === 200 &&
      resultOf(acceptAdmin)?.firm?.role === 'admin' &&
      resultOf(acceptAdmin)?.replayed === false,
    JSON.stringify(resultOf(acceptAdmin)),
  )
  const replayAdmin = await call('acceptFirmInvitation', { token: adminInvite.token }, adminA.token)
  check(
    'accept invitation retry is idempotent for the same user',
    replayAdmin.status === 200 && resultOf(replayAdmin)?.replayed === true,
    JSON.stringify(resultOf(replayAdmin)),
  )
  const adminAReadFirm = await rulesRequest('GET', `firms/${firmA.id}`, adminA.token)
  check(
    'rules: accepted member immediately reads firm data',
    adminAReadFirm === 200,
    `status=${adminAReadFirm}`,
  )

  const inviteManager = resultOf(
    await call(
      'createFirmInvitation',
      { firmId: firmA.id, email: managerA.email, role: 'manager' },
      ownerA.token,
    ),
  )
  const acceptManager = await call(
    'acceptFirmInvitation',
    { token: inviteManager.token },
    managerA.token,
  )
  check(
    'manager invitation accepted with server-assigned role',
    acceptManager.status === 200 && resultOf(acceptManager)?.firm?.role === 'manager',
  )
  const inviteStaff = resultOf(
    await call(
      'createFirmInvitation',
      { firmId: firmA.id, email: staffA.email, role: 'staff' },
      ownerA.token,
    ),
  )
  const acceptStaff = await call('acceptFirmInvitation', { token: inviteStaff.token }, staffA.token)
  check(
    'staff invitation accepted with server-assigned role',
    acceptStaff.status === 200 && resultOf(acceptStaff)?.firm?.role === 'staff',
  )

  const inviteInvalidRole = await call(
    'createFirmInvitation',
    { firmId: firmA.id, email: extraA.email, role: 'owner' },
    ownerA.token,
  )
  check(
    'inviting an owner role is rejected by schema',
    inviteInvalidRole.status === 400 && errorStatus(inviteInvalidRole) === 'INVALID_ARGUMENT',
    JSON.stringify(inviteInvalidRole.body),
  )
  const duplicateInvite = await call(
    'createFirmInvitation',
    { firmId: firmA.id, email: staffA.email, role: 'staff' },
    ownerA.token,
  )
  check(
    'duplicate invitation for existing member rejected',
    duplicateInvite.status >= 400 && errorStatus(duplicateInvite) === 'ALREADY_EXISTS',
  )

  // 6. Role matrix enforcement + cross-firm callable attempts.
  const adminInviteAdmin = await call(
    'createFirmInvitation',
    { firmId: firmA.id, email: extraA.email, role: 'admin' },
    adminA.token,
  )
  check(
    'admin cannot invite another admin',
    adminInviteAdmin.status >= 400 && errorStatus(adminInviteAdmin) === 'PERMISSION_DENIED',
  )
  const ownerInviteAdmin = await call(
    'createFirmInvitation',
    { firmId: firmA.id, email: extraA.email, role: 'admin' },
    ownerA.token,
  )
  check('owner can invite an admin role', ownerInviteAdmin.status === 200)

  const managerInvite = await call(
    'createFirmInvitation',
    { firmId: firmA.id, email: 'nobody@phase3.invalid', role: 'staff' },
    managerA.token,
  )
  const staffSettings = await call(
    'updateFirmSettings',
    { firmId: firmA.id, displayName: 'Hacked', timezone: 'UTC' },
    staffA.token,
  )
  check(
    'manager cannot invite members',
    managerInvite.status >= 400 && errorStatus(managerInvite) === 'PERMISSION_DENIED',
  )
  check(
    'staff cannot update firm settings',
    staffSettings.status >= 400 && errorStatus(staffSettings) === 'PERMISSION_DENIED',
  )

  const adminSettings = await call(
    'updateFirmSettings',
    {
      firmId: firmA.id,
      displayName: 'Northwind Phase3 Updated',
      timezone: 'America/New_York',
      locale: 'en-GB',
      contact: {
        email: 'office@northwind.invalid',
        phone: '+1 555 010 1000',
        website: 'https://northwind.invalid',
        addressLine1: '1 Market Street',
        addressLine2: 'Suite 200',
        city: 'New York',
        region: 'NY',
        postalCode: '10001',
        country: 'United States',
      },
    },
    adminA.token,
  )
  check(
    'admin can update firm profile, locale, and contact details',
    adminSettings.status === 200 &&
      resultOf(adminSettings)?.firm?.locale === 'en-GB' &&
      resultOf(adminSettings)?.firm?.contact?.email === 'office@northwind.invalid',
    JSON.stringify(adminSettings.body),
  )
  const listedAfterSettings = resultOf(await call('listMyFirms', {}, ownerA.token))
  check(
    'listMyFirms returns persisted locale and contact details',
    listedAfterSettings?.firms?.[0]?.locale === 'en-GB' &&
      listedAfterSettings?.firms?.[0]?.contact?.city === 'New York',
  )
  const invalidContact = await call(
    'updateFirmSettings',
    { firmId: firmA.id, contact: { email: 'not-an-email' } },
    adminA.token,
  )
  check(
    'invalid contact email is rejected server-side',
    invalidContact.status === 400 && errorStatus(invalidContact) === 'INVALID_ARGUMENT',
  )

  const adminManageAdmin = await call(
    'updateMemberRole',
    { firmId: firmA.id, memberUid: adminA.uid, role: 'manager' },
    adminA.token,
  )
  check(
    'admin cannot change an admin role',
    adminManageAdmin.status >= 400 && errorStatus(adminManageAdmin) === 'PERMISSION_DENIED',
  )
  const ownerDemoteAdmin = await call(
    'updateMemberRole',
    { firmId: firmA.id, memberUid: adminA.uid, role: 'manager' },
    ownerA.token,
  )
  const ownerRestoreAdmin = await call(
    'updateMemberRole',
    { firmId: firmA.id, memberUid: adminA.uid, role: 'admin' },
    ownerA.token,
  )
  check(
    'owner can change admin/manager roles',
    ownerDemoteAdmin.status === 200 && ownerRestoreAdmin.status === 200,
  )

  const ownerRoleChange = await call(
    'updateMemberRole',
    { firmId: firmA.id, memberUid: ownerA.uid, role: 'admin' },
    ownerA.token,
  )
  const ownerSuspendSelf = await call(
    'suspendMember',
    { firmId: firmA.id, memberUid: ownerA.uid },
    ownerA.token,
  )
  const ownerRemoveSelf = await call(
    'removeMember',
    { firmId: firmA.id, memberUid: ownerA.uid },
    ownerA.token,
  )
  check(
    'last owner cannot be demoted, suspended, or removed',
    ownerRoleChange.status >= 400 &&
      ownerSuspendSelf.status >= 400 &&
      ownerRemoveSelf.status >= 400,
  )

  const crossSettings = await call(
    'updateFirmSettings',
    { firmId: firmB.id, displayName: 'Cross Tenant', timezone: 'UTC' },
    ownerA.token,
  )
  const crossTeam = await call('listFirmTeam', { firmId: firmA.id }, ownerB.token)
  const crossInvite = await call(
    'createFirmInvitation',
    { firmId: firmA.id, email: 'x@phase3.invalid', role: 'staff' },
    ownerB.token,
  )
  check(
    'callable cross-firm access is denied (settings/team/invite)',
    crossSettings.status >= 400 && crossTeam.status >= 400 && crossInvite.status >= 400,
  )

  const teamList = resultOf(await call('listFirmTeam', { firmId: firmA.id }, managerA.token))
  check(
    'manager can view the team directory read-only',
    teamList?.members?.length === 4 && teamList?.invitations?.length === 0,
    JSON.stringify({
      members: teamList?.members?.length,
      invitations: teamList?.invitations?.length,
    }),
  )

  const auditOwner = await call('listFirmAuditEvents', { firmId: firmA.id, limit: 5 }, ownerA.token)
  const auditStaff = await call('listFirmAuditEvents', { firmId: firmA.id }, staffA.token)
  const auditOutsider = await call('listFirmAuditEvents', { firmId: firmA.id }, outsider.token)
  check(
    'owner can read bounded recent audit activity with actor labels',
    auditOwner.status === 200 &&
      Array.isArray(resultOf(auditOwner)?.events) &&
      resultOf(auditOwner).events.length > 0 &&
      resultOf(auditOwner).events.every(
        (event) => typeof event.actorLabel === 'string' && event.actorLabel.length > 0,
      ),
  )
  check(
    'staff and outsiders cannot read firm audit activity',
    auditStaff.status >= 400 && auditOutsider.status >= 400,
  )

  // 7. Suspend / reactivate / remove revoke access immediately.
  const suspendStaff = await call(
    'suspendMember',
    { firmId: firmA.id, memberUid: staffA.uid },
    ownerA.token,
  )
  const suspendedTeam = await call('listFirmTeam', { firmId: firmA.id }, staffA.token)
  const suspendedRule = await rulesRequest('GET', `firms/${firmA.id}`, staffA.token)
  check(
    'suspended member immediately loses callable access',
    suspendStaff.status === 200 && suspendedTeam.status >= 400,
    `rule=${suspendedRule}`,
  )
  check(
    'suspended member immediately loses rules read access',
    suspendedRule >= 400,
    `status=${suspendedRule}`,
  )
  const reactivateStaff = await call(
    'reactivateMember',
    { firmId: firmA.id, memberUid: staffA.uid },
    ownerA.token,
  )
  const reactivatedRule = await rulesRequest('GET', `firms/${firmA.id}`, staffA.token)
  check(
    'reactivated member regains access',
    reactivateStaff.status === 200 && reactivatedRule === 200,
    `status=${reactivatedRule}`,
  )

  const removeManager = await call(
    'removeMember',
    { firmId: firmA.id, memberUid: managerA.uid },
    ownerA.token,
  )
  const removedCallable = await call('listFirmTeam', { firmId: firmA.id }, managerA.token)
  const removedRule = await rulesRequest('GET', `firms/${firmA.id}`, managerA.token)
  const removedList = resultOf(await call('listMyFirms', {}, managerA.token))
  check(
    'removed member loses callable, rules, and membership listing access',
    removeManager.status === 200 &&
      removedCallable.status >= 400 &&
      removedRule >= 400 &&
      removedList?.firms?.length === 0,
    `rule=${removedRule} firms=${removedList?.firms?.length}`,
  )

  // 8. Expired / revoked invitations.
  const expiredUser = await createUser('expired-user')
  const expiredInvite = resultOf(
    await call(
      'createFirmInvitation',
      { firmId: firmA.id, email: expiredUser.email, role: 'staff' },
      ownerA.token,
    ),
  )
  await db
    .collection('firms')
    .doc(firmA.id)
    .collection('invitations')
    .doc(expiredInvite.invitation.id)
    .update({
      expiresAt: Timestamp.fromMillis(Date.now() - 60_000),
    })
  const expiredPreview = resultOf(
    await call('getInvitationPreview', { token: expiredInvite.token }, expiredUser.token),
  )
  const expiredAccept = await call(
    'acceptFirmInvitation',
    { token: expiredInvite.token },
    expiredUser.token,
  )
  check(
    'expired invitation shows expired and cannot be accepted',
    expiredPreview?.invitation?.status === 'expired' &&
      expiredAccept.status >= 400 &&
      errorStatus(expiredAccept) === 'FAILED_PRECONDITION',
  )

  const revokedUser = await createUser('revoked-user')
  const revokedInvite = resultOf(
    await call(
      'createFirmInvitation',
      { firmId: firmA.id, email: revokedUser.email, role: 'staff' },
      ownerA.token,
    ),
  )
  const revokeResult = await call(
    'revokeFirmInvitation',
    { firmId: firmA.id, invitationId: revokedInvite.invitation.id },
    ownerA.token,
  )
  const revokedPreview = resultOf(
    await call('getInvitationPreview', { token: revokedInvite.token }, revokedUser.token),
  )
  const revokedAccept = await call(
    'acceptFirmInvitation',
    { token: revokedInvite.token },
    revokedUser.token,
  )
  check(
    'revoked invitation cannot be accepted',
    revokeResult.status === 200 &&
      revokedPreview?.invitation?.status === 'revoked' &&
      revokedAccept.status >= 400,
  )

  const randomToken = 'A'.repeat(43)
  check(
    'unknown invitation token is rejected',
    (await call('acceptFirmInvitation', { token: randomToken }, outsider.token)).status >= 400,
  )

  // 9. Ownership transfer (owner -> admin; previous owner becomes admin).
  const transfer = await call(
    'transferFirmOwnership',
    { firmId: firmA.id, memberUid: adminA.uid },
    ownerA.token,
  )
  const transferredFirm = await db.collection('firms').doc(firmA.id).get()
  const newOwnerRole = await db
    .collection('firms')
    .doc(firmA.id)
    .collection('members')
    .doc(adminA.uid)
    .get()
  const previousOwnerRole = await db
    .collection('firms')
    .doc(firmA.id)
    .collection('members')
    .doc(ownerA.uid)
    .get()
  check(
    'owner transfer updates firm ownerUid and roles atomically',
    transfer.status === 200 &&
      transferredFirm.get('ownerUid') === adminA.uid &&
      newOwnerRole.get('role') === 'owner' &&
      previousOwnerRole.get('role') === 'admin',
  )
  const previousOwnerTransfer = await call(
    'transferFirmOwnership',
    { firmId: firmA.id, memberUid: staffA.uid },
    ownerA.token,
  )
  check(
    'previous owner (now admin) cannot transfer ownership again',
    previousOwnerTransfer.status >= 400 &&
      errorStatus(previousOwnerTransfer) === 'PERMISSION_DENIED',
  )

  const ownerLeaveAttempt = await call('leaveFirm', { firmId: firmA.id }, adminA.token)
  check(
    'owner cannot leave the firm without transferring ownership',
    ownerLeaveAttempt.status >= 400 && errorStatus(ownerLeaveAttempt) === 'FAILED_PRECONDITION',
  )
  const staffLeave = await call('leaveFirm', { firmId: firmA.id }, staffA.token)
  const leftMember = await db
    .collection('firms')
    .doc(firmA.id)
    .collection('members')
    .doc(staffA.uid)
    .get()
  const leftRules = await rulesRequest('GET', `firms/${firmA.id}`, staffA.token)
  const leftList = resultOf(await call('listMyFirms', {}, staffA.token))
  check(
    'non-owner can leave the firm and loses access immediately',
    staffLeave.status === 200 &&
      leftMember.get('status') === 'removed' &&
      leftRules >= 400 &&
      leftList?.firms?.length === 0,
    `rule=${leftRules} firms=${leftList?.firms?.length}`,
  )

  const unauthRevoke = await call('revokeMySessions', {}, null)
  const revokeSessions = await call('revokeMySessions', {}, outsider.token)
  check(
    'revokeMySessions requires auth and revokes the caller sessions',
    unauthRevoke.status === 401 &&
      revokeSessions.status === 200 &&
      resultOf(revokeSessions)?.revoked === true,
  )

  // 10. Audit trail for membership/role/invite/settings changes.
  const auditActions = (
    await db.collection('firms').doc(firmA.id).collection('auditEvents').get()
  ).docs.map((doc) => doc.get('action'))
  const requiredAudits = [
    'firm.created',
    'firm.settings_updated',
    'invitation.created',
    'invitation.accepted',
    'invitation.revoked',
    'member.role_updated',
    'member.suspended',
    'member.reactivated',
    'member.removed',
    'ownership.transferred',
    'member.left',
  ]
  check(
    'audit events recorded for privileged firm/member actions',
    requiredAudits.every((action) => auditActions.includes(action)),
    JSON.stringify([...new Set(auditActions)]),
  )

  // ---------------------------------------------------------------------------
  // Phase 4 — Lead management foundation
  // ---------------------------------------------------------------------------
  const leadOwner = await createUser('lead-owner')
  const leadAdmin = await createUser('lead-admin')
  const leadManager = await createUser('lead-manager')
  const leadStaff = await createUser('lead-staff')
  const leadOutsider = await createUser('lead-outsider')
  const otherLeadOwner = await createUser('other-lead-owner')

  const leadFirmResult = await call(
    'createFirm',
    { displayName: 'Lead Test Firm', timezone: 'America/New_York' },
    leadOwner.token,
  )
  const leadFirmId = resultOf(leadFirmResult)?.firm?.id
  const otherLeadFirmResult = await call(
    'createFirm',
    { displayName: 'Other Lead Firm', timezone: 'UTC' },
    otherLeadOwner.token,
  )
  const otherLeadFirmId = resultOf(otherLeadFirmResult)?.firm?.id

  async function inviteAndAccept(inviter, firmId, email, role, invitee) {
    const invite = resultOf(
      await call('createFirmInvitation', { firmId, email, role }, inviter.token),
    )
    return call('acceptFirmInvitation', { token: invite.token }, invitee.token)
  }
  await inviteAndAccept(leadOwner, leadFirmId, leadAdmin.email, 'admin', leadAdmin)
  await inviteAndAccept(leadOwner, leadFirmId, leadManager.email, 'manager', leadManager)
  await inviteAndAccept(leadOwner, leadFirmId, leadStaff.email, 'staff', leadStaff)

  const iso = (offsetMs) => new Date(Date.now() + offsetMs).toISOString()
  const lead1Result = await call(
    'createLead',
    {
      firmId: leadFirmId,
      displayName: 'Avery Synthetic',
      companyName: 'Northwind Demo LLC',
      email: 'Avery@Example.com',
      phone: '+1 (555) 010-1000',
      source: 'referral',
      serviceInterest: 'Bookkeeping',
      notes: 'Interested in monthly bookkeeping.',
      nextFollowUpAt: iso(2 * 24 * 60 * 60 * 1000),
      assignedTo: leadStaff.uid,
    },
    leadManager.token,
  )
  const lead1 = resultOf(lead1Result)?.lead
  check(
    'manager creates a normalized lead assigned to active staff',
    lead1Result.status === 200 &&
      lead1?.email === 'avery@example.com' &&
      lead1?.assignedTo === leadStaff.uid &&
      lead1?.status === 'new' &&
      lead1?.nextActionState === 'upcoming',
    JSON.stringify({ status: lead1Result.status, id: lead1?.id }),
  )
  const lead1Doc = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('leads')
    .doc(lead1.id)
    .get()
  const lead1CreatedActivity = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('leads')
    .doc(lead1.id)
    .collection('activity')
    .get()
  check(
    'lead document is firm-scoped with creator metadata and creation activity',
    lead1Doc.exists &&
      lead1Doc.get('createdBy') === leadManager.uid &&
      lead1Doc.get('isOpen') === true &&
      lead1CreatedActivity.docs.some((doc) => doc.get('type') === 'lead_created'),
  )

  // Validation + duplicate review gate.
  const missingContact = await call(
    'createLead',
    { firmId: leadFirmId, displayName: 'No Contact', source: 'other' },
    leadOwner.token,
  )
  check('lead requires at least one contact method', missingContact.status === 400)

  const duplicateAttempt = await call(
    'createLead',
    {
      firmId: leadFirmId,
      displayName: 'Different Name',
      email: 'AVERY@example.com',
      source: 'website',
    },
    leadOwner.token,
  )
  check(
    'unacknowledged probable duplicate is blocked server-side',
    duplicateAttempt.status >= 400 && errorStatus(duplicateAttempt) === 'FAILED_PRECONDITION',
  )
  const duplicateLookup = await call(
    'findLeadDuplicateCandidates',
    {
      firmId: leadFirmId,
      displayName: 'Avery Synthetic',
      companyName: ' northwind demo llc ',
      email: 'avery@example.com',
      phone: '+1 555-010-1000',
    },
    leadManager.token,
  )
  const candidates = resultOf(duplicateLookup)?.candidates ?? []
  check(
    'duplicate candidates match normalized email, phone, and name+company',
    candidates.length === 1 &&
      candidates[0].id === lead1.id &&
      candidates[0].reasons.includes('email') &&
      candidates[0].reasons.includes('phone') &&
      candidates[0].reasons.includes('name_company'),
    JSON.stringify(candidates[0]?.reasons),
  )
  const crossFirmLookup = resultOf(
    await call(
      'findLeadDuplicateCandidates',
      { firmId: otherLeadFirmId, email: 'avery@example.com', phone: '+1 555 010 1000' },
      otherLeadOwner.token,
    ),
  )
  check(
    'duplicate lookup is firm-scoped (no cross-firm candidates)',
    crossFirmLookup?.candidates?.length === 0,
  )
  const duplicateCreated = await call(
    'createLead',
    {
      firmId: leadFirmId,
      displayName: 'Avery Duplicate Synthetic',
      email: 'avery@example.com',
      source: 'website',
      acknowledgedDuplicateIds: [lead1.id],
    },
    leadOwner.token,
  )
  check(
    'duplicate creation succeeds only after explicit acknowledgement',
    duplicateCreated.status === 200 && resultOf(duplicateCreated)?.duplicateReviewPassed === true,
  )
  const leadDuplicateId = resultOf(duplicateCreated)?.lead?.id

  // Staff edit/assignment rules.
  const staffDeniedAssign = await call(
    'assignLead',
    { firmId: leadFirmId, leadId: lead1.id, assignedTo: leadManager.uid },
    leadStaff.token,
  )
  const staffForcedAssign = await call(
    'createLead',
    { firmId: leadFirmId, displayName: 'Staff Lead', phone: '+1 555 010 2000', source: 'phone' },
    leadStaff.token,
  )
  check(
    'staff cannot reassign leads and staff-created leads auto-assign to self',
    staffDeniedAssign.status >= 400 &&
      staffForcedAssign.status === 200 &&
      resultOf(staffForcedAssign)?.lead?.assignedTo === leadStaff.uid,
  )
  const staffLeadId = resultOf(staffForcedAssign)?.lead?.id
  const managerLeadResult = await call(
    'createLead',
    {
      firmId: leadFirmId,
      displayName: 'Manager Lead',
      companyName: 'Harbor Demo',
      email: 'harbor@example.invalid',
      source: 'website',
      assignedTo: leadManager.uid,
    },
    leadManager.token,
  )
  const managerLeadId = resultOf(managerLeadResult)?.lead?.id
  const staffEditOther = await call(
    'updateLead',
    { firmId: leadFirmId, leadId: managerLeadId, notes: 'Should fail' },
    leadStaff.token,
  )
  const staffEditAssigned = await call(
    'updateLead',
    { firmId: leadFirmId, leadId: lead1.id, notes: 'Updated by assigned staff' },
    leadStaff.token,
  )
  check(
    'staff can edit only assigned leads',
    staffEditOther.status >= 400 && staffEditAssigned.status === 200,
  )
  const staffReadOther = await call(
    'getLead',
    { firmId: leadFirmId, leadId: managerLeadId },
    leadStaff.token,
  )
  check('staff can view firm leads read-only', staffReadOther.status === 200)
  const outsiderRead = await call(
    'getLead',
    { firmId: leadFirmId, leadId: lead1.id },
    leadOutsider.token,
  )
  const otherFirmRead = await call('listLeads', { firmId: leadFirmId }, otherLeadOwner.token)
  check(
    'non-members and other firms cannot read leads',
    outsiderRead.status >= 400 && otherFirmRead.status >= 400,
  )
  const outsiderReadList = await call('listLeads', { firmId: leadFirmId }, leadOutsider.token)
  check('unaffiliated user cannot list firm leads', outsiderReadList.status >= 400)

  // Assignment + activity.
  const assigned = await call(
    'assignLead',
    { firmId: leadFirmId, leadId: managerLeadId, assignedTo: leadStaff.uid },
    leadManager.token,
  )
  check(
    'manager can assign an active firm member',
    assigned.status === 200 && resultOf(assigned)?.lead?.assignedTo === leadStaff.uid,
  )
  const assignedInactive = await call(
    'assignLead',
    { firmId: leadFirmId, leadId: managerLeadId, assignedTo: 'not-a-member' },
    leadManager.token,
  )
  check('assignment rejects non-members', assignedInactive.status >= 400)

  // Status transitions + activity.
  const skipTransition = await call(
    'changeLeadStatus',
    { firmId: leadFirmId, leadId: lead1.id, status: 'won' },
    leadManager.token,
  )
  check(
    'invalid status transition is rejected server-side',
    skipTransition.status >= 400 && errorStatus(skipTransition) === 'FAILED_PRECONDITION',
  )
  const contacted = await call(
    'changeLeadStatus',
    { firmId: leadFirmId, leadId: lead1.id, status: 'contacted' },
    leadStaff.token,
  )
  check(
    'assigned staff can move a lead to contacted and lastContactedAt is set',
    contacted.status === 200 &&
      resultOf(contacted)?.lead?.status === 'contacted' &&
      Boolean(resultOf(contacted)?.lead?.lastContactedAt),
  )
  const qualified = await call(
    'changeLeadStatus',
    { firmId: leadFirmId, leadId: lead1.id, status: 'qualified' },
    leadManager.token,
  )
  const backward = await call(
    'changeLeadStatus',
    { firmId: leadFirmId, leadId: lead1.id, status: 'contacted' },
    leadManager.token,
  )
  check(
    'qualified transition allowed and backwards transition blocked',
    qualified.status === 200 && backward.status >= 400,
  )
  const lostWithoutReason = await call(
    'changeLeadStatus',
    { firmId: leadFirmId, leadId: managerLeadId, status: 'lost', closedReason: '' },
    leadManager.token,
  )
  const lostWithReason = await call(
    'changeLeadStatus',
    {
      firmId: leadFirmId,
      leadId: managerLeadId,
      status: 'lost',
      closedReason: 'Chose another provider.',
    },
    leadManager.token,
  )
  const lost = resultOf(lostWithReason)?.lead
  const reopenLost = await call(
    'changeLeadStatus',
    { firmId: leadFirmId, leadId: managerLeadId, status: 'contacted' },
    leadManager.token,
  )
  check(
    'lost requires a reason, clears next action, and is terminal',
    lostWithoutReason.status === 400 &&
      lostWithReason.status === 200 &&
      lost?.status === 'lost' &&
      lost?.isOpen === false &&
      lost?.closedReason === 'Chose another provider.' &&
      lost?.nextFollowUpAt === null &&
      reopenLost.status >= 400,
  )
  const wonWalk = await call(
    'createLead',
    {
      firmId: leadFirmId,
      displayName: 'Won Walk Lead',
      email: 'won@example.invalid',
      source: 'event',
    },
    leadManager.token,
  )
  const wonId = resultOf(wonWalk)?.lead?.id
  for (const status of ['contacted', 'qualified', 'proposal', 'won']) {
    await call('changeLeadStatus', { firmId: leadFirmId, leadId: wonId, status }, leadManager.token)
  }
  const wonLead = resultOf(
    await call('getLead', { firmId: leadFirmId, leadId: wonId }, leadOwner.token),
  )?.lead
  check(
    'lead can walk through full pipeline to won',
    wonLead?.status === 'won' && wonLead?.isOpen === false,
  )

  const noteResult = await call(
    'addLeadActivity',
    { firmId: leadFirmId, leadId: staffLeadId, note: 'Called prospect; emailed service list.' },
    leadStaff.token,
  )
  check('assigned staff can add a note activity', noteResult.status === 200)

  // Follow-up filter fixtures and update activity.
  const overdueLead = await call(
    'createLead',
    {
      firmId: leadFirmId,
      displayName: 'Overdue Lead',
      email: 'overdue@example.invalid',
      source: 'social',
      nextFollowUpAt: iso(-2 * 24 * 60 * 60 * 1000),
    },
    leadOwner.token,
  )
  const todayLead = await call(
    'createLead',
    {
      firmId: leadFirmId,
      displayName: 'Today Lead',
      email: 'today@example.invalid',
      source: 'social',
      nextFollowUpAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    },
    leadOwner.token,
  )
  const noNextLead = await call(
    'createLead',
    {
      firmId: leadFirmId,
      displayName: 'No Next Lead',
      email: 'nonext@example.invalid',
      source: 'networking',
    },
    leadOwner.token,
  )
  const nextActionUpdate = await call(
    'updateLead',
    {
      firmId: leadFirmId,
      leadId: leadStaff.uid === '' ? staffLeadId : staffLeadId,
      nextFollowUpAt: iso(3 * 24 * 60 * 60 * 1000),
    },
    leadOwner.token,
  )
  check(
    'lead detail update + separate next action filter fixtures created',
    overdueLead.status === 200 &&
      todayLead.status === 200 &&
      noNextLead.status === 200 &&
      nextActionUpdate.status === 200 &&
      resultOf(nextActionUpdate)?.lead?.hasOwnProperty('nextActionState'),
  )

  // Search/filter/cursor pagination and index verification.
  const page1 = resultOf(await call('listLeads', { firmId: leadFirmId, limit: 2 }, leadOwner.token))
  const page2 = resultOf(
    await call(
      'listLeads',
      { firmId: leadFirmId, limit: 2, cursor: page1?.nextCursor },
      leadOwner.token,
    ),
  )
  const pageIds = new Set([...(page1?.items ?? []), ...(page2?.items ?? [])].map((item) => item.id))
  check(
    'lead list is bounded with cursor pagination and no duplicate rows',
    page1?.items?.length === 2 &&
      Boolean(page1?.nextCursor) &&
      page2?.items?.length === 2 &&
      pageIds.size === 4,
  )
  const overLimit = await call('listLeads', { firmId: leadFirmId, limit: 51 }, leadOwner.token)
  check('lead list rejects limit above 50', overLimit.status === 400)

  const byStatus = resultOf(
    await call('listLeads', { firmId: leadFirmId, status: 'qualified' }, leadOwner.token),
  )
  check(
    'status filter returns only matching leads',
    byStatus?.items?.length >= 1 && byStatus.items.every((i) => i.status === 'qualified'),
  )
  const byOwner = resultOf(
    await call('listLeads', { firmId: leadFirmId, assignedTo: leadStaff.uid }, leadOwner.token),
  )
  check(
    'owner filter returns only leads assigned to that member',
    byOwner?.items?.length >= 1 && byOwner.items.every((i) => i.assignedTo === leadStaff.uid),
  )
  const unassigned = resultOf(
    await call('listLeads', { firmId: leadFirmId, assignedTo: 'unassigned' }, leadOwner.token),
  )
  check(
    'unassigned filter returns unassigned leads',
    unassigned?.items?.length >= 1 && unassigned.items.every((i) => i.assignedTo === null),
  )
  const bySource = resultOf(
    await call('listLeads', { firmId: leadFirmId, source: 'social' }, leadOwner.token),
  )
  check(
    'source filter returns only matching leads',
    bySource?.items?.length >= 2 && bySource.items.every((i) => i.source === 'social'),
  )
  const combinedFilter = await call(
    'listLeads',
    { firmId: leadFirmId, status: 'qualified', assignedTo: leadStaff.uid },
    leadOwner.token,
  )
  check(
    'combined status + owner filter runs with the configured index',
    combinedFilter.status === 200 &&
      resultOf(combinedFilter)?.items?.every(
        (i) => i.status === 'qualified' && i.assignedTo === leadStaff.uid,
      ),
  )
  const searchName = resultOf(
    await call('listLeads', { firmId: leadFirmId, search: 'avery' }, leadOwner.token),
  )
  const searchCompany = resultOf(
    await call('listLeads', { firmId: leadFirmId, search: 'northwind demo' }, leadOwner.token),
  )
  const searchEmail = resultOf(
    await call(
      'listLeads',
      { firmId: leadFirmId, search: 'today@example.invalid' },
      leadOwner.token,
    ),
  )
  check(
    'search matches name, company phrase, and email tokens',
    searchName?.items?.some((i) => i.id === lead1.id) &&
      searchCompany?.items?.some((i) => i.id === lead1.id) &&
      searchEmail?.items?.some((i) => i.id === resultOf(todayLead)?.lead?.id),
  )
  const searchWithFilter = await call(
    'listLeads',
    { firmId: leadFirmId, search: 'avery', status: 'qualified' },
    leadOwner.token,
  )
  check(
    'search combined with status filter runs with the configured index',
    searchWithFilter.status === 200,
  )

  const overdueList = resultOf(
    await call('listLeads', { firmId: leadFirmId, nextAction: 'overdue' }, leadOwner.token),
  )
  const todayList = resultOf(
    await call('listLeads', { firmId: leadFirmId, nextAction: 'today' }, leadOwner.token),
  )
  const upcomingList = resultOf(
    await call('listLeads', { firmId: leadFirmId, nextAction: 'upcoming' }, leadOwner.token),
  )
  const noneList = resultOf(
    await call('listLeads', { firmId: leadFirmId, nextAction: 'none' }, leadOwner.token),
  )
  check(
    'next-action filters return bounded follow-up buckets with valid indicators',
    overdueList?.items?.some((i) => i.id === resultOf(overdueLead)?.lead?.id) &&
      todayList?.items?.some((i) => i.id === resultOf(todayLead)?.lead?.id) &&
      upcomingList?.items?.every((i) => i.nextActionState === 'upcoming') &&
      noneList?.items?.some((i) => i.id === resultOf(noNextLead)?.lead?.id),
  )
  const combinedNext = await call(
    'listLeads',
    { firmId: leadFirmId, nextAction: 'overdue', status: 'new' },
    leadOwner.token,
  )
  check('next-action filters reject unsupported combinations', combinedNext.status === 400)

  const summary = resultOf(await call('getLeadSummary', { firmId: leadFirmId }, leadOwner.token))
  check(
    'pipeline summary returns stage counts and follow-up counts',
    summary?.stageCounts?.new >= 1 &&
      summary?.stageCounts?.won >= 1 &&
      summary?.stageCounts?.lost >= 1 &&
      summary?.followUps?.overdue >= 1 &&
      summary?.followUps?.dueToday >= 1 &&
      summary?.followUps?.noNextAction >= 1,
  )

  const detail = resultOf(
    await call('getLead', { firmId: leadFirmId, leadId: lead1.id }, leadStaff.token),
  )
  const activityPage1 = await call(
    'listLeadActivity',
    { firmId: leadFirmId, leadId: lead1.id, limit: 1 },
    leadStaff.token,
  )
  const act1 = resultOf(activityPage1)
  const activityPage2 = await call(
    'listLeadActivity',
    { firmId: leadFirmId, leadId: lead1.id, limit: 1, cursor: act1?.nextCursor },
    leadStaff.token,
  )
  check(
    'lead detail includes activity history and activity pagination is bounded',
    detail?.lead?.id === lead1.id &&
      detail?.activity?.items?.some((item) => item.type === 'status_changed') &&
      act1?.items?.length === 1 &&
      act1?.nextCursor &&
      resultOf(activityPage2)?.items?.[0]?.id !== act1.items[0].id,
  )

  // Direct Firestore rules for leads/activity: read scoped, writes denied.
  const leadStaffReadRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/leads/${lead1.id}`,
    leadStaff.token,
  )
  const otherFirmLeadRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/leads/${lead1.id}`,
    otherLeadOwner.token,
  )
  const leadWriteRule = await rulesRequest(
    'PATCH',
    `firms/${leadFirmId}/leads/${lead1.id}?updateMask.fieldPaths=displayName`,
    leadOwner.token,
    { fields: { displayName: { stringValue: 'Forged' } } },
  )
  const activityRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/leads/${lead1.id}/activity/${lead1CreatedActivity.docs[0].id}`,
    leadStaff.token,
  )
  const otherFirmActivityRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/leads/${lead1.id}/activity/${lead1CreatedActivity.docs[0].id}`,
    otherLeadOwner.token,
  )
  const activityWriteRule = await rulesRequest(
    'PATCH',
    `firms/${leadFirmId}/leads/${lead1.id}/activity/fake`,
    leadOwner.token,
    { fields: { summary: { stringValue: 'Forged' } } },
  )
  check(
    'rules allow active firm members to read leads/activity but deny cross-firm and all writes',
    leadStaffReadRule === 200 &&
      activityRule === 200 &&
      otherFirmLeadRule >= 400 &&
      otherFirmActivityRule >= 400 &&
      leadWriteRule >= 400 &&
      activityWriteRule >= 400,
    JSON.stringify({
      leadStaffReadRule,
      activityRule,
      otherFirmLeadRule,
      otherFirmActivityRule,
      leadWriteRule,
      activityWriteRule,
    }),
  )
  check(
    'duplicate created lead remains a separate record (no auto-merge)',
    leadDuplicateId !== lead1.id,
  )

  // ---------------------------------------------------------------------------
  // Phase 5 — Client conversion and onboarding
  // ---------------------------------------------------------------------------
  const templatePayload = {
    firmId: leadFirmId,
    name: 'Client Onboarding Checklist',
    description: 'Standard new-client onboarding.',
    steps: [
      {
        title: 'Collect signed engagement letter',
        description: 'Signed copy stored in firm records.',
        isRequired: true,
      },
      { title: 'Confirm billing contact and method', description: '', isRequired: true },
      { title: 'Schedule kickoff call', description: 'Optional welcome call.', isRequired: false },
    ],
  }
  const templateDeniedManager = await call(
    'createOnboardingTemplate',
    templatePayload,
    leadManager.token,
  )
  const templateDeniedStaff = await call(
    'createOnboardingTemplate',
    templatePayload,
    leadStaff.token,
  )
  const templateCreate = await call('createOnboardingTemplate', templatePayload, leadOwner.token)
  const templateId = resultOf(templateCreate)?.template?.id
  check(
    'only owners/admins can create onboarding templates',
    templateDeniedManager.status >= 400 &&
      templateDeniedStaff.status >= 400 &&
      templateCreate.status === 200 &&
      resultOf(templateCreate)?.template?.steps?.length === 3 &&
      resultOf(templateCreate)?.template?.status === 'active',
    JSON.stringify({
      manager: templateDeniedManager.status,
      staff: templateDeniedStaff.status,
      owner: templateCreate.status,
    }),
  )
  const templateNoRequired = await call(
    'createOnboardingTemplate',
    {
      firmId: leadFirmId,
      name: 'Invalid Template',
      description: '',
      steps: [{ title: 'Only optional step', description: '', isRequired: false }],
    },
    leadOwner.token,
  )
  const templateTooMany = await call(
    'createOnboardingTemplate',
    {
      firmId: leadFirmId,
      name: 'Too Many Steps',
      description: '',
      steps: Array.from({ length: 21 }, (_, i) => ({
        title: `Step ${i + 1}`,
        description: '',
        isRequired: true,
      })),
    },
    leadOwner.token,
  )
  check(
    'template validation requires at least one required step and caps at 20 steps',
    templateNoRequired.status === 400 && templateTooMany.status === 400,
  )
  const templateListStaff = await call(
    'listOnboardingTemplates',
    { firmId: leadFirmId },
    leadStaff.token,
  )
  const templateListOutsider = await call(
    'listOnboardingTemplates',
    { firmId: leadFirmId },
    leadOutsider.token,
  )
  check(
    'active members can list templates; non-members cannot',
    templateListStaff.status === 200 &&
      resultOf(templateListStaff)?.templates?.some((t) => t.id === templateId) &&
      templateListOutsider.status >= 400,
  )

  const archivedTemplate = resultOf(
    await call(
      'createOnboardingTemplate',
      { ...templatePayload, name: 'Archived Checklist' },
      leadOwner.token,
    ),
  )?.template
  const archiveResult = await call(
    'updateOnboardingTemplate',
    { firmId: leadFirmId, templateId: archivedTemplate.id, status: 'archived' },
    leadAdmin.token,
  )
  check(
    'admin can archive a template',
    archiveResult.status === 200 && resultOf(archiveResult)?.template?.status === 'archived',
  )

  const convertBase = {
    firmId: leadFirmId,
    leadId: lead1.id,
    templateId,
    idempotencyKey: 'phase5-lead1-conversion-key-0001',
    client: {
      displayName: 'Northwind Demo LLC',
      clientType: 'business',
      primaryContactName: 'Avery Synthetic',
      email: 'avery@example.com',
      phone: '+1 555 010 1000',
      relationshipOwnerUid: leadManager.uid,
      serviceCategories: ['Bookkeeping'],
      startDate: null,
      internalNotes: 'Converted from qualified lead.',
      targetCompletionAt: null,
    },
  }
  const convertDeniedStaff = await call('convertLeadToClient', convertBase, leadStaff.token)
  const convertDeniedOtherFirm = await call(
    'convertLeadToClient',
    { ...convertBase, firmId: otherLeadFirmId },
    otherLeadOwner.token,
  )
  check(
    'conversion is denied to staff/non-members and scoped to the caller firm',
    convertDeniedStaff.status >= 400 && convertDeniedOtherFirm.status >= 400,
  )
  const archivedTemplateConvert = await call(
    'convertLeadToClient',
    {
      ...convertBase,
      templateId: archivedTemplate.id,
      idempotencyKey: 'phase5-archived-template-key-0001',
    },
    leadManager.token,
  )
  check(
    'archived templates cannot be used for new conversions',
    archivedTemplateConvert.status >= 400,
  )

  const convertResult = await call('convertLeadToClient', convertBase, leadManager.token)
  const converted = resultOf(convertResult)
  const clientId1 = converted?.clientId
  const onboardingId1 = converted?.onboardingId
  check(
    'qualified lead converts atomically to one client and onboarding',
    convertResult.status === 200 &&
      Boolean(clientId1) &&
      Boolean(onboardingId1) &&
      converted?.replayed === false &&
      converted?.client?.status === 'onboarding',
    JSON.stringify({ status: convertResult.status, clientId1, onboardingId1 }),
  )
  const replayResult = await call('convertLeadToClient', convertBase, leadManager.token)
  const replay = resultOf(replayResult)
  const clientDocsForLead1 = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('clients')
    .where('sourceLeadId', '==', lead1.id)
    .get()
  const onboardingDocsForLead1 = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('onboardings')
    .where('clientId', '==', clientId1)
    .get()
  const stepDocsForLead1 = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('onboardingSteps')
    .where('onboardingId', '==', onboardingId1)
    .get()
  const convertedLeadSnap = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('leads')
    .doc(lead1.id)
    .get()
  check(
    'same idempotency key replays the original conversion without duplicates',
    replayResult.status === 200 &&
      replay?.replayed === true &&
      replay?.clientId === clientId1 &&
      replay?.onboardingId === onboardingId1 &&
      clientDocsForLead1.size === 1 &&
      onboardingDocsForLead1.size === 1 &&
      stepDocsForLead1.size === 3 &&
      convertedLeadSnap.get('convertedClientId') === clientId1 &&
      convertedLeadSnap.get('status') === 'won',
    JSON.stringify({
      replayReplayed: replay?.replayed,
      clients: clientDocsForLead1.size,
      steps: stepDocsForLead1.size,
    }),
  )
  const convertSecondKey = await call(
    'convertLeadToClient',
    { ...convertBase, idempotencyKey: 'phase5-lead1-conversion-key-0002' },
    leadManager.token,
  )
  check(
    'already-converted lead cannot create a second client with a new key',
    convertSecondKey.status >= 400,
  )
  const keyConflict = await call(
    'convertLeadToClient',
    { ...convertBase, leadId: leadDuplicateId, idempotencyKey: convertBase.idempotencyKey },
    leadManager.token,
  )
  check('idempotency key reuse for a different lead is rejected', keyConflict.status >= 400)

  const lead1ActivityAfterConvert = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('leads')
    .doc(lead1.id)
    .collection('activity')
    .get()
  const clientActivityAfterConvert = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('clients')
    .doc(clientId1)
    .collection('activity')
    .get()
  check(
    'conversion preserves lead history and writes client/lead activity',
    lead1ActivityAfterConvert.docs.some((doc) => doc.get('type') === 'lead_converted') &&
      clientActivityAfterConvert.docs.some((doc) => doc.get('type') === 'client_created') &&
      clientActivityAfterConvert.docs.some((doc) => doc.get('type') === 'onboarding_created') &&
      lead1ActivityAfterConvert.docs.some((doc) => doc.get('type') === 'lead_created'),
  )

  // Concurrent conversion: same key on a new lead produces one client.
  const concurrencyLead = resultOf(
    await call(
      'createLead',
      {
        firmId: leadFirmId,
        displayName: 'Concurrent Lead',
        companyName: 'Parallel Demo',
        email: 'parallel@example.invalid',
        source: 'website',
      },
      leadManager.token,
    ),
  )?.lead
  for (const status of ['contacted', 'qualified']) {
    await call(
      'changeLeadStatus',
      { firmId: leadFirmId, leadId: concurrencyLead.id, status },
      leadManager.token,
    )
  }
  const concurrencyKey = 'phase5-concurrent-same-key-0001'
  const concurrencyCalls = await Promise.all(
    Array.from({ length: 4 }, () =>
      call(
        'convertLeadToClient',
        {
          ...convertBase,
          leadId: concurrencyLead.id,
          idempotencyKey: concurrencyKey,
          client: {
            ...convertBase.client,
            displayName: 'Parallel Demo',
            primaryContactName: 'Concurrent Lead',
            email: 'parallel@example.invalid',
          },
        },
        leadManager.token,
      ),
    ),
  )
  const parallelClients = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('clients')
    .where('sourceLeadId', '==', concurrencyLead.id)
    .get()
  const parallelOnboardings = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('onboardings')
    .where('clientId', '==', parallelClients.docs[0]?.id ?? 'none')
    .get()
  check(
    'concurrent conversions with the same key produce exactly one client and onboarding',
    concurrencyCalls.every((r) => r.status === 200) &&
      new Set(concurrencyCalls.map((r) => resultOf(r)?.clientId)).size === 1 &&
      parallelClients.size === 1 &&
      parallelOnboardings.size === 1,
    JSON.stringify({
      statuses: concurrencyCalls.map((r) => r.status),
      clients: parallelClients.size,
    }),
  )
  const concurrencyClientId = resultOf(concurrencyCalls[0])?.clientId
  const concurrencyOnboardingId = resultOf(concurrencyCalls[0])?.onboardingId

  // Different keys racing for one lead: exactly one succeeds, one client exists.
  const raceLead = resultOf(
    await call(
      'createLead',
      {
        firmId: leadFirmId,
        displayName: 'Race Lead',
        companyName: 'Race Demo',
        email: 'race@example.invalid',
        source: 'event',
      },
      leadManager.token,
    ),
  )?.lead
  for (const status of ['contacted', 'qualified']) {
    await call(
      'changeLeadStatus',
      { firmId: leadFirmId, leadId: raceLead.id, status },
      leadManager.token,
    )
  }
  const raceCalls = await Promise.all(
    ['phase5-race-key-alpha-0001', 'phase5-race-key-bravo-0002'].map((key) =>
      call(
        'convertLeadToClient',
        {
          ...convertBase,
          leadId: raceLead.id,
          idempotencyKey: key,
          client: {
            ...convertBase.client,
            displayName: 'Race Demo',
            primaryContactName: 'Race Lead',
            email: 'race@example.invalid',
          },
        },
        leadManager.token,
      ),
    ),
  )
  const raceClients = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('clients')
    .where('sourceLeadId', '==', raceLead.id)
    .get()
  check(
    'concurrent conversions with different keys create no duplicate client',
    raceCalls.filter((r) => r.status === 200).length === 1 &&
      raceCalls.filter((r) => r.status >= 400).length === 1 &&
      raceClients.size === 1,
    JSON.stringify({ statuses: raceCalls.map((r) => r.status), clients: raceClients.size }),
  )

  // Client list/detail, filters, cursor pagination and role access.
  const clientCustomer = converted?.client
  const clientList = resultOf(
    await call('listClients', { firmId: leadFirmId, limit: 1 }, leadStaff.token),
  )
  const clientListPage2 = resultOf(
    await call(
      'listClients',
      { firmId: leadFirmId, limit: 1, cursor: clientList?.nextCursor },
      leadStaff.token,
    ),
  )
  const clientSearch = resultOf(
    await call('listClients', { firmId: leadFirmId, search: 'northwind' }, leadOwner.token),
  )
  const clientStatusFilter = resultOf(
    await call('listClients', { firmId: leadFirmId, status: 'onboarding' }, leadOwner.token),
  )
  const clientListOther = await call('listClients', { firmId: leadFirmId }, otherLeadOwner.token)
  check(
    'client list is member-readable, searchable, filterable, bounded with cursors, and firm-scoped',
    clientList?.items?.length === 1 &&
      clientList?.nextCursor &&
      clientListPage2?.items?.length === 1 &&
      clientListPage2.items[0].id !== clientList.items[0].id &&
      clientSearch?.items?.some((c) => c.id === clientId1) &&
      clientStatusFilter?.items?.every((c) => c.status === 'onboarding') &&
      clientStatusFilter.items.some((c) => c.id === clientId1) &&
      clientListOther.status >= 400,
    JSON.stringify({
      first: clientList?.items?.length,
      next: Boolean(clientList?.nextCursor),
      search: clientSearch?.items?.length,
    }),
  )
  const overClientLimit = await call(
    'listClients',
    { firmId: leadFirmId, limit: 51 },
    leadOwner.token,
  )
  check('client list rejects limit above 50', overClientLimit.status === 400)

  const clientDetailResult = await call(
    'getClient',
    { firmId: leadFirmId, clientId: clientId1 },
    leadStaff.token,
  )
  const clientDetail = resultOf(clientDetailResult)
  const onboardingStep1 = clientDetail?.onboarding?.steps?.[0]
  const onboardingStep2 = clientDetail?.onboarding?.steps?.[1]
  const onboardingStep3 = clientDetail?.onboarding?.steps?.[2]
  check(
    'client detail returns linked onboarding steps, source lead, empty read-only tasks/follow-ups, and activity',
    clientDetailResult.status === 200 &&
      clientDetail?.client?.id === clientId1 &&
      clientDetail?.client?.displayName === clientCustomer?.displayName &&
      clientDetail?.onboarding?.status === 'not_started' &&
      clientDetail?.onboarding?.steps?.length === 3 &&
      onboardingStep1?.title === 'Collect signed engagement letter' &&
      onboardingStep1?.isRequired === true &&
      onboardingStep3?.isRequired === false &&
      clientDetail?.sourceLead?.id === lead1.id &&
      Array.isArray(clientDetail?.tasks) &&
      clientDetail?.tasks?.length === 0 &&
      Array.isArray(clientDetail?.followUps) &&
      clientDetail?.followUps?.length === 0 &&
      clientDetail?.activity?.items?.some((item) => item.type === 'client_created'),
    JSON.stringify({
      status: clientDetailResult.status,
      onboardingStatus: clientDetail?.onboarding?.status,
      steps: clientDetail?.onboarding?.steps?.length,
    }),
  )
  const clientDetailOutsider = await call(
    'getClient',
    { firmId: leadFirmId, clientId: clientId1 },
    leadOutsider.token,
  )
  const clientDetailOther = await call(
    'getClient',
    { firmId: leadFirmId, clientId: clientId1 },
    otherLeadOwner.token,
  )
  check(
    'client detail denies non-members and other firms',
    clientDetailOutsider.status >= 400 && clientDetailOther.status >= 400,
  )

  // Client update permissions and validation.
  const clientUpdateStaff = await call(
    'updateClient',
    { firmId: leadFirmId, clientId: clientId1, internalNotes: 'Staff should not edit' },
    leadStaff.token,
  )
  const clientUpdateInvalid = await call(
    'updateClient',
    { firmId: leadFirmId, clientId: clientId1, email: '', phone: '' },
    leadManager.token,
  )
  const clientUpdate = await call(
    'updateClient',
    {
      firmId: leadFirmId,
      clientId: clientId1,
      primaryContactName: 'Avery Updated',
      serviceCategories: ['Bookkeeping', 'Tax planning'],
      internalNotes: 'Updated by manager.',
    },
    leadManager.token,
  )
  check(
    'client updates require manager+ and preserve at least one contact method',
    clientUpdateStaff.status >= 400 &&
      clientUpdateInvalid.status === 400 &&
      clientUpdate.status === 200 &&
      resultOf(clientUpdate)?.client?.primaryContactName === 'Avery Updated' &&
      resultOf(clientUpdate)?.client?.serviceCategories?.length === 2,
  )

  // Direct rules for clients, templates, onboardings, steps and client activity.
  const clientReadRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/clients/${clientId1}`,
    leadStaff.token,
  )
  const clientOtherRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/clients/${clientId1}`,
    otherLeadOwner.token,
  )
  const clientWriteRule = await rulesRequest(
    'PATCH',
    `firms/${leadFirmId}/clients/${clientId1}?updateMask.fieldPaths=displayName`,
    leadOwner.token,
    { fields: { displayName: { stringValue: 'Forged' } } },
  )
  const clientActivityRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/clients/${clientId1}/activity/${clientActivityAfterConvert.docs[0].id}`,
    leadStaff.token,
  )
  const templateReadRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/onboardingTemplates/${templateId}`,
    leadStaff.token,
  )
  const templateOtherRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/onboardingTemplates/${templateId}`,
    otherLeadOwner.token,
  )
  const templateWriteRule = await rulesRequest(
    'PATCH',
    `firms/${leadFirmId}/onboardingTemplates/${templateId}?updateMask.fieldPaths=name`,
    leadOwner.token,
    { fields: { name: { stringValue: 'Forged' } } },
  )
  const onboardingReadRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/onboardings/${onboardingId1}`,
    leadStaff.token,
  )
  const onboardingOtherRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/onboardings/${onboardingId1}`,
    otherLeadOwner.token,
  )
  const onboardingWriteRule = await rulesRequest(
    'PATCH',
    `firms/${leadFirmId}/onboardings/${onboardingId1}?updateMask.fieldPaths=status`,
    leadOwner.token,
    { fields: { status: { stringValue: 'completed' } } },
  )
  const stepReadRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/onboardingSteps/${onboardingStep1.id}`,
    leadStaff.token,
  )
  const stepOtherRule = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/onboardingSteps/${onboardingStep1.id}`,
    otherLeadOwner.token,
  )
  const stepWriteRule = await rulesRequest(
    'PATCH',
    `firms/${leadFirmId}/onboardingSteps/${onboardingStep1.id}?updateMask.fieldPaths=status`,
    leadOwner.token,
    { fields: { status: { stringValue: 'completed' } } },
  )
  check(
    'rules allow active members to read clients/templates/onboardings/steps and deny cross-firm and all writes',
    clientReadRule === 200 &&
      clientActivityRule === 200 &&
      templateReadRule === 200 &&
      onboardingReadRule === 200 &&
      stepReadRule === 200 &&
      clientOtherRule >= 400 &&
      templateOtherRule >= 400 &&
      onboardingOtherRule >= 400 &&
      stepOtherRule >= 400 &&
      clientWriteRule >= 400 &&
      templateWriteRule >= 400 &&
      onboardingWriteRule >= 400 &&
      stepWriteRule >= 400,
    JSON.stringify({
      clientReadRule,
      templateReadRule,
      onboardingReadRule,
      stepReadRule,
      clientWriteRule,
      onboardingWriteRule,
    }),
  )

  // Step assignment/due dates, staff restrictions, required gating, blockers and waivers.
  const staffUpdateUnassigned = await call(
    'updateOnboardingStep',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep1.id,
      assignedTo: leadStaff.uid,
    },
    leadStaff.token,
  )
  const managerAssignStep1 = await call(
    'updateOnboardingStep',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep1.id,
      assignedTo: leadStaff.uid,
      dueAt: iso(24 * 60 * 60 * 1000),
    },
    leadManager.token,
  )
  const managerAssignStep2 = await call(
    'updateOnboardingStep',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep2.id,
      assignedTo: leadManager.uid,
    },
    leadManager.token,
  )
  const managerAssignInvalid = await call(
    'updateOnboardingStep',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep1.id,
      assignedTo: 'not-a-member',
    },
    leadManager.token,
  )
  check(
    'only managers can assign/schedule steps and assignees must be active members',
    staffUpdateUnassigned.status >= 400 &&
      managerAssignStep1.status === 200 &&
      resultOf(managerAssignStep1)?.step?.assignedTo === leadStaff.uid &&
      Boolean(resultOf(managerAssignStep1)?.step?.dueAt) &&
      managerAssignStep2.status === 200 &&
      managerAssignInvalid.status === 400,
  )

  const staffStepNotAssigned = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep2.id,
      status: 'in_progress',
    },
    leadStaff.token,
  )
  const staffCompleteAssigned = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep1.id,
      status: 'completed',
    },
    leadStaff.token,
  )
  check(
    'assigned staff can complete their step but cannot update unassigned steps',
    staffStepNotAssigned.status >= 400 &&
      staffCompleteAssigned.status === 200 &&
      resultOf(staffCompleteAssigned)?.onboarding?.status === 'in_progress' &&
      resultOf(staffCompleteAssigned)?.onboarding?.completedRequiredCount === 1,
  )
  const staffWaiveAssigned = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep1.id,
      status: 'waived',
      reason: 'Not allowed for staff.',
    },
    leadStaff.token,
  )
  const blockWithoutReason = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep2.id,
      status: 'blocked',
      reason: '',
    },
    leadManager.token,
  )
  const blockStep2 = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep2.id,
      status: 'blocked',
      reason: 'Waiting on client billing details.',
    },
    leadManager.token,
  )
  check(
    'waivers are manager-only and blocking requires a reason',
    staffWaiveAssigned.status >= 400 &&
      blockWithoutReason.status === 400 &&
      blockStep2.status === 200 &&
      resultOf(blockStep2)?.onboarding?.status === 'blocked',
  )
  const completeBlockedStep = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep2.id,
      status: 'completed',
    },
    leadManager.token,
  )
  const completeOptionalStep = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep3.id,
      status: 'completed',
    },
    leadManager.token,
  )
  const clientWhileBlocked = resultOf(
    await call('getClient', { firmId: leadFirmId, clientId: clientId1 }, leadOwner.token),
  )
  check(
    'required blocked step prevents completion and keeps client in onboarding',
    completeBlockedStep.status >= 400 &&
      completeOptionalStep.status === 200 &&
      clientWhileBlocked?.onboarding?.status === 'blocked' &&
      clientWhileBlocked?.client?.status === 'onboarding',
  )
  const waiveNoReason = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep2.id,
      status: 'waived',
      reason: '',
    },
    leadManager.token,
  )
  const waiveStep2 = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep2.id,
      status: 'waived',
      reason: 'Billing handled by firm owner.',
    },
    leadManager.token,
  )
  const clientAfterCompletion = resultOf(
    await call('getClient', { firmId: leadFirmId, clientId: clientId1 }, leadOwner.token),
  )
  check(
    'waiving a required step with reason completes onboarding and activates the client',
    waiveNoReason.status === 400 &&
      waiveStep2.status === 200 &&
      resultOf(waiveStep2)?.onboarding?.status === 'completed' &&
      resultOf(waiveStep2)?.onboarding?.completedRequiredCount === 2 &&
      Boolean(resultOf(waiveStep2)?.onboarding?.completedAt) &&
      clientAfterCompletion?.client?.status === 'active' &&
      clientAfterCompletion?.activity?.items?.some(
        (item) => item.type === 'onboarding_completed',
      ) &&
      clientAfterCompletion?.activity?.items?.some(
        (item) =>
          item.type === 'onboarding_waived' || item.type === 'onboarding_step_status_changed',
      ),
  )
  const completedStepMutation = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: onboardingId1,
      stepId: onboardingStep1.id,
      status: 'in_progress',
    },
    leadManager.token,
  )
  const reopenCompletedOnboarding = await call(
    'resumeOnboarding',
    { firmId: leadFirmId, onboardingId: onboardingId1 },
    leadManager.token,
  )
  check(
    'completed onboardings are terminal for step and resume mutations',
    completedStepMutation.status >= 400 && reopenCompletedOnboarding.status >= 400,
  )

  // Template snapshot isolation: editing/archiving the template does not mutate existing onboarding.
  const templateEditResult = await call(
    'updateOnboardingTemplate',
    {
      firmId: leadFirmId,
      templateId,
      name: 'Client Onboarding Checklist v2',
      steps: [
        ...templatePayload.steps,
        { title: 'Added later step', description: '', isRequired: false },
      ],
    },
    leadOwner.token,
  )
  const stepCountAfterTemplateEdit = await db
    .collection('firms')
    .doc(leadFirmId)
    .collection('onboardingSteps')
    .where('onboardingId', '==', onboardingId1)
    .get()
  check(
    'owner can edit templates and existing onboardings keep their snapshotted steps',
    templateEditResult.status === 200 &&
      resultOf(templateEditResult)?.template?.steps?.length === 4 &&
      stepCountAfterTemplateEdit.size === 3,
  )

  // Pause/resume/cancel on a second onboarding with reason requirements.
  const concurrencyClientDetail = resultOf(
    await call('getClient', { firmId: leadFirmId, clientId: concurrencyClientId }, leadOwner.token),
  )
  const concurrencyStepIds =
    concurrencyClientDetail?.onboarding?.steps?.map((step) => step.id) ?? []
  const pauseDeniedStaff = await call(
    'pauseOnboarding',
    { firmId: leadFirmId, onboardingId: concurrencyOnboardingId, reason: 'Staff cannot pause.' },
    leadStaff.token,
  )
  const pauseNoReason = await call(
    'pauseOnboarding',
    { firmId: leadFirmId, onboardingId: concurrencyOnboardingId, reason: '' },
    leadManager.token,
  )
  const pauseResult = await call(
    'pauseOnboarding',
    {
      firmId: leadFirmId,
      onboardingId: concurrencyOnboardingId,
      reason: 'Waiting on signed engagement letter.',
    },
    leadManager.token,
  )
  const stepDuringPause = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: concurrencyOnboardingId,
      stepId: concurrencyStepIds[0],
      status: 'in_progress',
    },
    leadManager.token,
  )
  check(
    'manager pause records reason, blocks step mutations, and requires manager+',
    pauseDeniedStaff.status >= 400 &&
      pauseNoReason.status === 400 &&
      pauseResult.status === 200 &&
      resultOf(pauseResult)?.onboarding?.status === 'paused' &&
      resultOf(pauseResult)?.onboarding?.pauseReason === 'Waiting on signed engagement letter.' &&
      stepDuringPause.status >= 400,
  )
  const resumeResult = await call(
    'resumeOnboarding',
    { firmId: leadFirmId, onboardingId: concurrencyOnboardingId, reason: 'Client replied.' },
    leadManager.token,
  )
  check(
    'resumed onboarding returns to computed step state',
    resumeResult.status === 200 &&
      resultOf(resumeResult)?.onboarding?.status === 'not_started' &&
      resultOf(resumeResult)?.onboarding?.pauseReason === null,
  )
  const pauseStepInProgress = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: concurrencyOnboardingId,
      stepId: concurrencyStepIds[2],
      status: 'in_progress',
    },
    leadManager.token,
  )
  const pauseAgain = await call(
    'pauseOnboarding',
    {
      firmId: leadFirmId,
      onboardingId: concurrencyOnboardingId,
      reason: 'Temporarily paused again.',
    },
    leadManager.token,
  )
  const resumeInProgress = await call(
    'resumeOnboarding',
    { firmId: leadFirmId, onboardingId: concurrencyOnboardingId },
    leadManager.token,
  )
  check(
    'resume recomputes in-progress status from existing steps',
    pauseStepInProgress.status === 200 &&
      pauseAgain.status === 200 &&
      resumeInProgress.status === 200 &&
      resultOf(resumeInProgress)?.onboarding?.status === 'in_progress',
  )
  const cancelNoReason = await call(
    'cancelOnboarding',
    { firmId: leadFirmId, onboardingId: concurrencyOnboardingId, reason: '' },
    leadManager.token,
  )
  const cancelResult = await call(
    'cancelOnboarding',
    {
      firmId: leadFirmId,
      onboardingId: concurrencyOnboardingId,
      reason: 'Client withdrew before onboarding.',
    },
    leadManager.token,
  )
  const stepAfterCancel = await call(
    'setOnboardingStepStatus',
    {
      firmId: leadFirmId,
      onboardingId: concurrencyOnboardingId,
      stepId: concurrencyStepIds[2],
      status: 'completed',
    },
    leadManager.token,
  )
  const resumeAfterCancel = await call(
    'resumeOnboarding',
    { firmId: leadFirmId, onboardingId: concurrencyOnboardingId },
    leadManager.token,
  )
  check(
    'cancel requires a reason and is terminal for step updates and resume',
    cancelNoReason.status === 400 &&
      cancelResult.status === 200 &&
      resultOf(cancelResult)?.onboarding?.status === 'cancelled' &&
      resultOf(cancelResult)?.onboarding?.cancelReason === 'Client withdrew before onboarding.' &&
      stepAfterCancel.status >= 400 &&
      resumeAfterCancel.status >= 400,
  )

  // Onboarding list filters and pagination.
  const completedOnboardings = resultOf(
    await call('listOnboardings', { firmId: leadFirmId, status: 'completed' }, leadStaff.token),
  )
  const onboardingListPage1 = resultOf(
    await call('listOnboardings', { firmId: leadFirmId, limit: 1 }, leadOwner.token),
  )
  const onboardingListPage2 = resultOf(
    await call(
      'listOnboardings',
      { firmId: leadFirmId, limit: 1, cursor: onboardingListPage1?.nextCursor },
      leadOwner.token,
    ),
  )
  const onboardingListOther = await call(
    'listOnboardings',
    { firmId: leadFirmId },
    otherLeadOwner.token,
  )
  check(
    'onboarding list is member-readable, filterable by status, cursor-paginated, and firm-scoped',
    completedOnboardings?.items?.some(
      (item) =>
        item.id === onboardingId1 &&
        item.clientName === 'Northwind Demo LLC' &&
        item.status === 'completed',
    ) &&
      onboardingListPage1?.items?.length === 1 &&
      onboardingListPage1?.nextCursor &&
      onboardingListPage2?.items?.length === 1 &&
      onboardingListPage2.items[0].id !== onboardingListPage1.items[0].id &&
      onboardingListOther.status >= 400,
  )
  const auditActionsPhase5 = (
    await db.collection('firms').doc(leadFirmId).collection('auditEvents').get()
  ).docs.map((doc) => doc.get('action'))
  check(
    'conversion and template actions are recorded in the audit trail',
    auditActionsPhase5.includes('lead.converted') &&
      auditActionsPhase5.includes('template.created') &&
      auditActionsPhase5.includes('template.updated') &&
      auditActionsPhase5.includes('template.archived'),
    JSON.stringify([...new Set(auditActionsPhase5)]),
  )

  // ---------------------------------------------------------------------------
  // Client Portal — access, isolation, requests, and portal callables
  // ---------------------------------------------------------------------------
  const portalClientUid = 'portal-client-' + Math.random().toString(36).slice(2, 8)
  await auth.createUser({
    uid: portalClientUid,
    email: 'avery@example.com',
    emailVerified: true,
    displayName: 'Portal Client',
    password: 'Synthetic-Test-Pass-1!',
  })
  const portalClientToken = await exchangeCustomToken(portalClientUid)
  const portalInviteDeniedStaff = await call(
    'createClientPortalInvitation',
    { firmId: leadFirmId, clientId: clientId1 },
    leadStaff.token,
  )
  const portalInvite = await call(
    'createClientPortalInvitation',
    { firmId: leadFirmId, clientId: clientId1 },
    leadManager.token,
  )
  const portalInviteToken = resultOf(portalInvite)?.token
  check(
    'only managers+ can invite a client to the Client Portal',
    portalInviteDeniedStaff.status >= 400 &&
      portalInvite.status === 200 &&
      Boolean(portalInviteToken),
    JSON.stringify({ staff: portalInviteDeniedStaff.status, manager: portalInvite.status }),
  )
  const portalPreview = await call(
    'getClientPortalInvitationPreview',
    { token: portalInviteToken },
    portalClientToken,
  )
  const portalAcceptWrongEmail = await call(
    'acceptClientPortalInvitation',
    { token: portalInviteToken },
    otherLeadOwner.token,
  )
  const portalAccept = await call(
    'acceptClientPortalInvitation',
    { token: portalInviteToken },
    portalClientToken,
  )
  const portalAcceptReplay = await call(
    'acceptClientPortalInvitation',
    { token: portalInviteToken },
    portalClientToken,
  )
  check(
    'Client Portal invitation previews, rejects wrong email, accepts matching email, and replays idempotently',
    portalPreview.status === 200 &&
      resultOf(portalPreview)?.invitation?.invitedEmail === 'avery@example.com' &&
      portalAcceptWrongEmail.status >= 400 &&
      portalAccept.status === 200 &&
      portalAcceptReplay.status === 200 &&
      resultOf(portalAcceptReplay)?.replayed === true,
  )
  const portalContext = await call('getClientPortalContext', {}, portalClientToken)
  const portalContextData = resultOf(portalContext)
  const portalContextOtherFirm = await call('getClientPortalContext', {}, otherLeadOwner.token)
  check(
    'portal context returns only the granted firm/client and denies accounts without a grant',
    portalContext.status === 200 &&
      portalContextData?.firm?.id === leadFirmId &&
      portalContextData?.client?.id === clientId1 &&
      portalContextData?.client?.id !== raceClients.docs[0]?.id &&
      !!portalContextData?.onboarding &&
      Array.isArray(portalContextData?.requests) &&
      portalContextOtherFirm.status >= 400,
    JSON.stringify({ firm: portalContextData?.firm?.id, client: portalContextData?.client?.id }),
  )
  const adminStateOwner = await call(
    'getClientPortalAdminState',
    { firmId: leadFirmId, clientId: clientId1 },
    leadOwner.token,
  )
  const adminStateStaff = await call(
    'getClientPortalAdminState',
    { firmId: leadFirmId, clientId: clientId1 },
    leadStaff.token,
  )
  const adminStateOutsider = await call(
    'getClientPortalAdminState',
    { firmId: leadFirmId, clientId: clientId1 },
    otherLeadOwner.token,
  )
  const adminStatePortalClient = await call(
    'getClientPortalAdminState',
    { firmId: leadFirmId, clientId: clientId1 },
    portalClientToken,
  )
  check(
    'portal admin state is readable by firm members but denied to other firms and portal clients',
    adminStateOwner.status === 200 &&
      adminStateStaff.status === 200 &&
      adminStateOutsider.status >= 400 &&
      adminStatePortalClient.status >= 400 &&
      resultOf(adminStateOwner)?.grants?.some(
        (grant) => grant.email === 'avery@example.com' && grant.status === 'active',
      ),
  )
  const portalDocRequest = await call(
    'createClientDocumentRequest',
    {
      firmId: leadFirmId,
      clientId: clientId1,
      title: 'Proof of business address',
      instructions: 'Upload a recent document showing your business address.',
    },
    leadManager.token,
  )
  const portalRequestId = resultOf(portalDocRequest)?.request?.id
  check(
    'manager can create a client document request',
    portalDocRequest.status === 200 && Boolean(portalRequestId),
  )
  const portalContextWithRequest = resultOf(
    await call('getClientPortalContext', {}, portalClientToken),
  )
  check(
    'client portal context includes the document request and no internal notes or other records',
    portalContextWithRequest?.requests?.some(
      (request) => request.id === portalRequestId && request.status === 'requested',
    ) && !JSON.stringify(portalContextWithRequest).includes('Synthetic internal client note'),
  )
  const prepareOwn = await call(
    'prepareClientPortalUpload',
    {
      firmId: leadFirmId,
      clientId: clientId1,
      requestId: portalRequestId,
      fileName: 'address-proof.pdf',
      contentType: 'application/pdf',
      size: 1024,
    },
    portalClientToken,
  )
  const prepareOtherClient = await call(
    'prepareClientPortalUpload',
    {
      firmId: leadFirmId,
      clientId: raceClients.docs[0]?.id,
      requestId: portalRequestId,
      fileName: 'address-proof.pdf',
      contentType: 'application/pdf',
      size: 1024,
    },
    portalClientToken,
  )
  check(
    'portal upload preparation is scoped to the granted client and rejects cross-client attempts',
    prepareOwn.status === 200 &&
      resultOf(prepareOwn)?.storagePath?.startsWith(
        `firms/${leadFirmId}/clients/${clientId1}/documents/${portalRequestId}/`,
      ) &&
      prepareOtherClient.status >= 400,
  )
  const submitWithoutObject = await call(
    'submitClientPortalDocument',
    {
      firmId: leadFirmId,
      clientId: clientId1,
      requestId: portalRequestId,
      submissionId: resultOf(prepareOwn)?.submissionId,
      fileName: 'address-proof.pdf',
      contentType: 'application/pdf',
      size: 1024,
    },
    portalClientToken,
  )
  check(
    'portal document completion rejects when no uploaded Storage object exists',
    submitWithoutObject.status >= 400,
  )
  const revokeGrant = await call(
    'revokeClientPortalGrant',
    { firmId: leadFirmId, uid: portalClientUid },
    leadManager.token,
  )
  const contextAfterRevoke = await call('getClientPortalContext', {}, portalClientToken)
  check(
    'revoking a portal grant immediately removes Client Portal access',
    revokeGrant.status === 200 && contextAfterRevoke.status >= 400,
  )
  const portalRulesClientRead = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/portalGrants/${portalClientUid}`,
    portalClientToken,
  )
  const portalRulesFirmRead = await rulesRequest(
    'GET',
    `firms/${leadFirmId}/portalGrants/${portalClientUid}`,
    leadOwner.token,
  )
  check(
    'Firestore rules deny direct client access to portal grant records',
    portalRulesClientRead >= 400 && portalRulesFirmRead >= 400,
  )

  const failed = results.filter((result) => !result.pass)
  console.log(`SUMMARY ${results.length - failed.length}/${results.length} checks passed`)
  if (failed.length > 0) {
    console.log(`FAILED: ${failed.map((result) => result.name).join(' | ')}`)
    process.exitCode = 1
  }
}

main().catch((error) => {
  console.error('Emulator test run failed:', error)
  process.exit(1)
})
