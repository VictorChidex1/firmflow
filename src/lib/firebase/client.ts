import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app'
import { connectAuthEmulator, getAuth, type Auth } from 'firebase/auth'
import { connectFirestoreEmulator, getFirestore, type Firestore } from 'firebase/firestore'
import { connectFunctionsEmulator, getFunctions, type Functions } from 'firebase/functions'
import { connectStorageEmulator, getStorage, type FirebaseStorage } from 'firebase/storage'

import { isFirebaseConfigured, parseFirebaseEnv, readFirebaseEnv } from './config'

/** Local Emulator Suite defaults (Phase 2 wires firebase.json to the same ports). */
export const EMULATOR_HOST = '127.0.0.1'
export const AUTH_EMULATOR_PORT = 9099
export const FIRESTORE_EMULATOR_PORT = 8080
export const FUNCTIONS_EMULATOR_PORT = 5001
export const STORAGE_EMULATOR_PORT = 9199

/** Callable Cloud Functions are deployed in us-central1 (US-first market, Phase 0 decision). */
export const FUNCTIONS_REGION = 'us-central1'

export interface FirebaseServices {
  app: FirebaseApp
  auth: Auth
  db: Firestore
  functions: Functions
  storage: FirebaseStorage
}

let cached: FirebaseServices | null = null

/**
 * Single Firebase initialization entry point for the app.
 * Lazy: the SDK is only initialized on first call, so builds, tests and public
 * pages work without a Firebase project configured. Never import server SDKs here.
 * Storage is connected for private Client Portal document uploads.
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
  const functions = getFunctions(app, FUNCTIONS_REGION)
  const storage = getStorage(app)

  // Runs at most once per app instance because `cached` is set before returning
  // and the module-level singleton is reused on subsequent calls.
  if (parsed.useEmulators) {
    connectAuthEmulator(auth, `http://${EMULATOR_HOST}:${AUTH_EMULATOR_PORT}`, {
      disableWarnings: true,
    })
    connectFirestoreEmulator(db, EMULATOR_HOST, FIRESTORE_EMULATOR_PORT)
    connectFunctionsEmulator(functions, EMULATOR_HOST, FUNCTIONS_EMULATOR_PORT)
    connectStorageEmulator(storage, EMULATOR_HOST, STORAGE_EMULATOR_PORT)
  }

  cached = { app, auth, db, functions, storage }
  return cached
}

/**
 * Safe startup initializer: returns null when Firebase env configuration is
 * absent (e.g. a public-site-only build), otherwise initializes the services.
 */
export function initializeFirebase(): FirebaseServices | null {
  if (!isFirebaseConfigured()) return null
  return getFirebase()
}

/** Test-only helper to drop the cached singleton between test cases. */
export function resetFirebaseForTests(): void {
  cached = null
}
