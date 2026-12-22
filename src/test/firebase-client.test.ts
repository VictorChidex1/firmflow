import { deleteApp } from 'firebase/app'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { initializeFirebase, resetFirebaseForTests } from '@/lib/firebase/client'

afterEach(() => {
  vi.unstubAllEnvs()
  resetFirebaseForTests()
})

describe('initializeFirebase', () => {
  it('returns null when the public Firebase env config is missing', () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', '')
    vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', '')
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', '')
    vi.stubEnv('VITE_FIREBASE_APP_ID', '')

    expect(initializeFirebase()).toBeNull()
  })

  it('initializes app, auth, firestore, and callable functions from env config', async () => {
    vi.stubEnv('VITE_FIREBASE_API_KEY', 'demo-api-key')
    vi.stubEnv('VITE_FIREBASE_AUTH_DOMAIN', 'firmflow-test.firebaseapp.com')
    vi.stubEnv('VITE_FIREBASE_PROJECT_ID', 'firmflow-test')
    vi.stubEnv('VITE_FIREBASE_APP_ID', '1:000000000000:web:test')
    vi.stubEnv('VITE_USE_EMULATORS', 'false')

    const services = initializeFirebase()

    expect(services).not.toBeNull()
    expect(services?.app.options.projectId).toBe('firmflow-test')
    expect(services?.auth.app.name).toBe(services?.app.name)
    expect(services?.db.app.name).toBe(services?.app.name)
    expect(services?.functions).toBeDefined()

    // Subsequent calls reuse the initialized singleton.
    expect(initializeFirebase()).toBe(services)

    if (services) {
      await deleteApp(services.app)
    }
  })
})
