import { z } from 'zod'

/**
 * Public Firebase web app configuration (NOT secrets).
 * Access control is enforced by Security Rules and App Check — never place
 * service-account keys or provider API keys in client configuration.
 */
export const firebaseClientConfigSchema = z.object({
  apiKey: z.string().min(1),
  authDomain: z.string().min(1),
  projectId: z.string().min(1),
  storageBucket: z.string().min(1).optional(),
  messagingSenderId: z.string().min(1).optional(),
  appId: z.string().min(1),
})

export type FirebaseClientConfig = z.infer<typeof firebaseClientConfigSchema>

export interface FirebaseEnvSource {
  apiKey?: string
  authDomain?: string
  projectId?: string
  storageBucket?: string
  messagingSenderId?: string
  appId?: string
  useEmulators?: string
}

export interface FirebaseConfigField {
  envKey: string
  label: string
  required: boolean
}

export const FIREBASE_CONFIG_FIELDS: FirebaseConfigField[] = [
  { envKey: 'VITE_FIREBASE_API_KEY', label: 'apiKey', required: true },
  { envKey: 'VITE_FIREBASE_AUTH_DOMAIN', label: 'authDomain', required: true },
  { envKey: 'VITE_FIREBASE_PROJECT_ID', label: 'projectId', required: true },
  { envKey: 'VITE_FIREBASE_APP_ID', label: 'appId', required: true },
  { envKey: 'VITE_FIREBASE_STORAGE_BUCKET', label: 'storageBucket', required: false },
  { envKey: 'VITE_FIREBASE_MESSAGING_SENDER_ID', label: 'messagingSenderId', required: false },
]

export type FirebaseEnvParseResult =
  | { ok: true; config: FirebaseClientConfig; useEmulators: boolean }
  | { ok: false; missing: string[]; message: string }

function trimmed(value: string | undefined): string | undefined {
  const result = value?.trim()
  return result ? result : undefined
}

/** Pure parser for `VITE_FIREBASE_*` variables — unit-tested; no Firebase SDK import. */
export function parseFirebaseEnv(source: FirebaseEnvSource): FirebaseEnvParseResult {
  const missing: string[] = []
  if (!trimmed(source.apiKey)) missing.push('VITE_FIREBASE_API_KEY')
  if (!trimmed(source.authDomain)) missing.push('VITE_FIREBASE_AUTH_DOMAIN')
  if (!trimmed(source.projectId)) missing.push('VITE_FIREBASE_PROJECT_ID')
  if (!trimmed(source.appId)) missing.push('VITE_FIREBASE_APP_ID')

  if (missing.length > 0) {
    return {
      ok: false,
      missing,
      message: `Firebase is not configured. Missing: ${missing.join(', ')}. Copy .env.example to a local .env file and fill in the Firebase web app configuration.`,
    }
  }

  const config = firebaseClientConfigSchema.parse({
    apiKey: trimmed(source.apiKey),
    authDomain: trimmed(source.authDomain),
    projectId: trimmed(source.projectId),
    appId: trimmed(source.appId),
    storageBucket: trimmed(source.storageBucket),
    messagingSenderId: trimmed(source.messagingSenderId),
  })

  return { ok: true, config, useEmulators: trimmed(source.useEmulators) === 'true' }
}

/** Reads the public `VITE_FIREBASE_*` variables from the Vite environment. */
export function readFirebaseEnv(): FirebaseEnvSource {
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
