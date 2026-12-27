export interface AuthUser {
  uid: string
  email: string | null
  displayName: string | null
  emailVerified: boolean
  /** Navigation hint only; portal authorization is always enforced server-side. */
  portalClient?: boolean
}

interface FirebaseUserLike {
  uid: string
  email: string | null
  displayName: string | null
  emailVerified: boolean
}

function toAuthUser(user: FirebaseUserLike, portalClient = false): AuthUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    emailVerified: user.emailVerified,
    portalClient,
  }
}

/**
 * Subscribes to Firebase Auth state. The Firebase SDK is loaded dynamically so
 * the public pages' initial JavaScript stays free of Firebase code. In the
 * Vitest environment we resolve signed-out immediately (no SDK/network use).
 */
export function subscribeToAuthChanges(onChange: (user: AuthUser | null) => void): () => void {
  let active = true
  let unsubscribe: (() => void) | undefined

  void (async () => {
    try {
      if (import.meta.env.MODE === 'test') {
        if (active) onChange(null)
        return
      }

      const { isFirebaseConfigured } = await import('@/lib/firebase/config')
      if (!isFirebaseConfigured()) {
        if (active) onChange(null)
        return
      }

      const [{ getFirebase }, { onAuthStateChanged }] = await Promise.all([
        import('@/lib/firebase/client'),
        import('firebase/auth'),
      ])
      if (!active) return
      unsubscribe = onAuthStateChanged(getFirebase().auth, (user) => {
        if (!active) return
        if (!user) {
          onChange(null)
          return
        }
        if (!user.emailVerified) {
          onChange(toAuthUser(user))
          return
        }
        // After verifying an email outside the app, Firebase can report
        // emailVerified=true while the cached ID token still carries
        // email_verified=false. Privileged callables check the token claim, so
        // refresh it before exposing a verified session to the app.
        void user
          .getIdTokenResult()
          .then(async (result) => {
            if (result.claims.email_verified !== true) {
              await user.getIdToken(true)
            }
            return result.claims.portalClient === true
          })
          .catch(() => false)
          .then((portalClient) => {
            if (active) onChange(toAuthUser(user, portalClient))
          })
      })
    } catch (error) {
      console.error('[firmflow] Auth subscription failed.', error)
      if (active) onChange(null)
    }
  })()

  return () => {
    active = false
    unsubscribe?.()
  }
}

export async function signInWithEmailPassword(email: string, password: string): Promise<AuthUser> {
  const [{ getFirebase }, { signInWithEmailAndPassword }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/auth'),
  ])
  const credential = await signInWithEmailAndPassword(getFirebase().auth, email, password)
  const tokenResult = await credential.user.getIdTokenResult().catch(() => null)
  return toAuthUser(credential.user, tokenResult?.claims.portalClient === true)
}

export async function signUpWithEmailPassword(
  email: string,
  password: string,
  displayName: string,
): Promise<AuthUser> {
  const [
    { getFirebase },
    { createUserWithEmailAndPassword, sendEmailVerification, updateProfile },
  ] = await Promise.all([import('@/lib/firebase/client'), import('firebase/auth')])
  const credential = await createUserWithEmailAndPassword(getFirebase().auth, email, password)
  await updateProfile(credential.user, { displayName })
  await sendEmailVerification(credential.user)
  return toAuthUser(credential.user)
}

export async function reloadCurrentUser(): Promise<AuthUser | null> {
  const [{ getFirebase }, { getIdToken, reload }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/auth'),
  ])
  const user = getFirebase().auth.currentUser
  if (!user) return null
  await reload(user)
  if (user.emailVerified) {
    // Force-refresh the ID token so email_verified is current for callables.
    await getIdToken(user, true)
  }
  const tokenResult = await user.getIdTokenResult().catch(() => null)
  return toAuthUser(user, tokenResult?.claims.portalClient === true)
}

export async function resendVerificationEmail(): Promise<void> {
  const [{ getFirebase }, { sendEmailVerification }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/auth'),
  ])
  const user = getFirebase().auth.currentUser
  if (!user) {
    throw Object.assign(new Error('Not signed in'), { code: 'auth/no-current-user' })
  }
  await sendEmailVerification(user)
}

export async function sendPasswordResetEmail(email: string): Promise<void> {
  const [{ getFirebase }, { sendPasswordResetEmail }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/auth'),
  ])
  await sendPasswordResetEmail(getFirebase().auth, email)
}

export async function signOutCurrentUser(): Promise<void> {
  const [{ getFirebase }, { signOut }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/auth'),
  ])
  await signOut(getFirebase().auth)
}

export async function updateCurrentUserDisplayName(displayName: string): Promise<void> {
  const [{ getFirebase }, { updateProfile }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/auth'),
  ])
  const user = getFirebase().auth.currentUser
  if (!user) {
    throw Object.assign(new Error('Not signed in'), { code: 'auth/no-current-user' })
  }
  await updateProfile(user, { displayName })
}
