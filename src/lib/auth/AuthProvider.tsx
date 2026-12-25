import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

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

  useEffect(() => {
    const unsubscribe = subscribeToAuthChanges((nextUser) => {
      setUser(nextUser)
      setStatus('ready')
    })
    return unsubscribe
  }, [])

  const signIn = useCallback(async (email: string, password: string) => {
    const nextUser = await signInWithEmailPassword(email, password)
    setUser(nextUser)
    setStatus('ready')
  }, [])

  const signUp = useCallback(async (email: string, password: string, displayName: string) => {
    const nextUser = await signUpWithEmailPassword(email, password, displayName)
    setUser(nextUser)
    setStatus('ready')
  }, [])

  const signOut = useCallback(async () => {
    await signOutCurrentUser()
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
