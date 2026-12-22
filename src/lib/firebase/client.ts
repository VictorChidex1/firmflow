import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'

import { parseFirebaseEnv, type FirebaseEnvSource } from './config'

/** Local Emulator Suite defaults (Phase 2 wires firebase.json to the same ports). */
export const EMULATOR_HOST = '127.0.0.1'
export const AUTH_EMULATOR_PORT = 9099
export const FIRESTORE_EMULATOR_PORT = 8080

export interface FirebaseServices {
  app: FirebaseApp
  auth: Auth
  db: Firestore
}

let cached: FirebaseServices | null = null

function readFirebaseEnv(): FirebaseEnvSource {
  return {
    apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
    authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: import.meta.env.VITE_FIREBASE_APP_ID,
    useEmulators: import.meta.env.VITE_USE_EMULATORS,
  }
}

/** True when the public Firebase web config is present. Does not initialize the SDK. */
export function isFirebaseConfigured(): boolean {
  return parseFirebaseEnv(readFirebaseEnv()).ok
}

/**
 * Single Firebase initialization entry point for the app.
 * Lazy: the SDK is only initialized on first call, so builds, tests and the Phase 1
 * shell work without a Firebase project configured. Never import server SDKs here.
 * Storage is intentionally NOT connected — document upload is deferred (Phase 9).
 */
export function getFirebase(): FirebaseServices {
  if (cached) return cached

  const parsed = parseFirebaseEnv(readFirebaseEnv())
  if (!parsed.ok) {
    throw new Error(parsed.message)
  }

  const app = getApps().length > 0 ? getApp() : initializeApp(parsed.config)
  const auth = getAuth(app)
  const db = getFirestore(app)

  // Runs at most once per app instance because `cached` is set before returning
  // and the module-level singleton is reused on subsequent calls.
  if (parsed.useEmulators) {
    connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${AUTH_EMULATOR_PORT}`, {
      disableWarnings: true,
    })
    connectFirestoreEmulator(db, EMULATOR_HOST, FIRESTORE_EMULATOR_PORT)
  }

  cached = { app, auth, db }
  return cached
}

/** Test-only helper to drop the cached singleton between test cases. */
export function resetFirebaseForTests(): void {
  cached = null
}
