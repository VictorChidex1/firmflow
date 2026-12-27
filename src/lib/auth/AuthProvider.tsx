import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'

import { clearQueryCache } from '@/lib/data/queryCache'

import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext'
import {
  reloadCurrentUser,
  resendVerificationEmail,
  sendPasswordResetEmail,
  signInWithEmailPassword,
  signOutCurrentUser,
  signUpWithEmailPassword,
  subscribeToAuthChanges,
  type AuthUser,
} from './authService'

/** Provides Firebase Auth state to the app. UI permission checks are UX only. */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AuthStatus>('loading')
  const [user, setUser] = useState<AuthUser | null>(null)
  const lastUidRef = useRef<string | null>(null)

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((nextUser) => {
      const nextUid = nextUser?.uid ?? null
      if (nextUid !== lastUidRef.current) {
        clearQueryCache()
        lastUidRef.current = nextUid
      }
      setUser(nextUser)
      setStatus('ready')
    })
    return unsubscribe
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const nextUser = await signInWithEmailPassword(email, password)
    clearQueryCache()
    lastUidRef.current = nextUser.uid
    setUser(nextUser)
    setStatus('ready')
  }, [])

  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    const nextUser = await signUpWithEmailPassword(email, password, displayName)
    clearQueryCache()
    lastUidRef.current = nextUser.uid
    setUser(nextUser)
    setStatus('ready')
  }, [])

  const signOut = useCallback(async () => {
    await signOutCurrentUser()
    clearQueryCache()
    lastUidRef.current = null
    setUser(null)
  }, [])

  const refreshUser = useCallback(async () => {
    const nextUser = await reloadCurrentUser()
    if (nextUser) {
      setUser(nextUser)
      setStatus('ready')
    }
  }, [])

  const resendVerification = useCallback(async () => {
    await resendVerificationEmail()
  }, [])

  const requestPasswordReset = useCallback(async (email: string) => {
    await sendPasswordResetEmail(email)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({
      status,
      user,
      signIn,
      signUp,
      signOut,
      refreshUser,
      resendVerificationEmail: resendVerification,
      requestPasswordReset,
    }),
    [status, user, signIn, signUp, signOut, refreshUser, resendVerification, requestPasswordReset],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
