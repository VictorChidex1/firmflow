import { describe, expect, it } from 'vitest'

import { parseFirebaseEnv } from '@/lib/firebase/config'

const VALID_ENV = {
  apiKey: 'demo-api-key',
  authDomain: 'firmflow-demo.firebaseapp.com',
  projectId: 'firmflow-demo',
  appId: '1:000000000000:web:demo000000000000',
}

describe('parseFirebaseEnv', () => {
  it('parses a complete public web config and trims whitespace', () => {
    const result = parseFirebaseEnv({
      apiKey: '  demo-api-key  ',
      authDomain: ' firmflow-demo.firebaseapp.com ',
      projectId: 'firmflow-demo ',
      appId: '1:000000000000:web:demo000000000000',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.config).toEqual(VALID_ENV)
      expect(result.useEmulators).toBe(false)
    }
  })

  it('keeps optional fields only when they are provided', () => {
    const result = parseFirebaseEnv({
      ...VALID_ENV,
      storageBucket: 'firmflow-demo.firebasestorage.app',
      messagingSenderId: '000000000000',
      useEmulators: 'true',
    })

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.config.storageBucket).toBe('firmflow-demo.firebasestorage.app')
      expect(result.config.messagingSenderId).toBe('000000000000')
      expect(result.useEmulators).toBe(true)
    }
  })

  it('treats only the exact string "true" as emulator mode', () => {
    const result = parseFirebaseEnv({ ...VALID_ENV, useEmulators: '1' })
    expect(result.ok && result.useEmulators).toBe(false)
  })

  it('lists every missing required variable instead of throwing', () => {
    const result = parseFirebaseEnv({})

    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.missing).toEqual([
        'VITE_FIREBASE_API_KEY',
        'VITE_FIREBASE_AUTH_DOMAIN',
        'VITE_FIREBASE_PROJECT_ID',
        'VITE_FIREBASE_APP_ID',
      ])
      expect(result.message).toMatch(/Firebase is not configured/)
    }
  })

  it('does not return a config when any required variable is blank', () => {
    const result = parseFirebaseEnv({ ...VALID_ENV, projectId: '   ' })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.missing).toEqual(['VITE_FIREBASE_PROJECT_ID'])
    }
  })
})
