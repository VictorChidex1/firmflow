/** Defensively reads the callable's boolean admin flag. */
export function parsePlatformAdminStatus(raw: unknown): boolean {
  if (typeof raw !== 'object' || raw === null) return false
  return (raw as { isPlatformAdmin?: unknown }).isPlatformAdmin === true
}

/**
 * Asks the server whether the signed-in user is a platform administrator.
 * The Firestore `platformAdmins/{uid}` document remains the source of truth;
 * this is only for shaping admin-only UI. Privileged callables still enforce it.
 */
export async function fetchPlatformAdminStatus(): Promise<boolean> {
  const [{ getFirebase }, { httpsCallable }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/functions'),
  ])
  const callable = httpsCallable<Record<string, never>, unknown>(
    getFirebase().functions,
    'getPlatformAdminStatus',
  )
  const response = await callable({})
  return parsePlatformAdminStatus(response.data)
}
