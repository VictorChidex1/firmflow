import { createContext, useContext } from 'react'

export type PlatformAdminCheckStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface PlatformAdminContextValue {
  status: PlatformAdminCheckStatus
  isAdmin: boolean
  retry: () => void
}

export const PlatformAdminContext = createContext<PlatformAdminContextValue | null>(null)

export function usePlatformAdmin(): PlatformAdminContextValue {
  const context = useContext(PlatformAdminContext)
  if (!context) {
    throw new Error('usePlatformAdmin must be used within a PlatformAdminProvider')
  }
  return context
}
