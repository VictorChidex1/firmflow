import { getApps, initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { HttpsError, onCall } from 'firebase-functions/v2/https'

import { CALLABLE_OPTIONS } from './callable-options'

if (getApps().length === 0) {
  initializeApp()
}

/**
 * Lets a signed-in user's client know whether it should show platform-admin UI
 * (for example the Overview enquiries inbox and the Enquiries navigation item).
 * Authorization remains server-side and is re-checked by every privileged callable.
 */
export const getPlatformAdminStatus = onCall(CALLABLE_OPTIONS, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Sign in to check platform access.')
  }

  const adminSnap = await getFirestore().collection('platformAdmins').doc(request.auth.uid).get()

  return { isPlatformAdmin: adminSnap.exists }
})
