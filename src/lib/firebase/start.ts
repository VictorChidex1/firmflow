import { isFirebaseConfigured } from './config'

/**
 * Called once from the app entry point.
 *
 * - No-ops when the public Firebase web config is missing, so the public site
 *   still renders in builds without Firebase environment variables.
 * - Dynamically imports the Firebase SDK only when configured, keeping the
 *   initial public-page JavaScript free of Firebase code.
 * - Never throws into the app shell; failures are logged for diagnostics.
 */
export async function startFirebaseIfConfigured(): Promise<void> {
  if (!isFirebaseConfigured()) return

  try {
    const { initializeFirebase } = await import('./client')
    initializeFirebase()
  } catch (error) {
    console.error('[firmflow] Firebase initialization failed.', error)
  }
}
