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
