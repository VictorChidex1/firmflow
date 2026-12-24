import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'

import { AuthContext, type AuthContextValue, type AuthStatus } from './authContext'
import {
  signInWithEmailPassword,
  signOutCurrentUser,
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

  const signOut = useCallback(async () => {
    await signOutCurrentUser()
    setUser(null)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, signIn, signOut }),
    [status, user, signIn, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
