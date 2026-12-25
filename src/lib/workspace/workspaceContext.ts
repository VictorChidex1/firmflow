import { createContext, useContext } from 'react'

import type { FirmRole } from '@firmflow/shared'

import type { FirmSummary, UserProfile } from './workspaceService'

export type WorkspaceStatus = 'idle' | 'loading' | 'ready' | 'error'

export interface WorkspaceContextValue {
  status: WorkspaceStatus
  profile: UserProfile | null
  firms: FirmSummary[]
  activeFirm: FirmSummary | null
  activeRole: FirmRole | null
  switchFirm: (firmId: string) => void
  refresh: (preferredFirmId?: string) => Promise<void>
}

export const WorkspaceContext = createContext<WorkspaceContextValue | null>(null)

export function useWorkspace(): WorkspaceContextValue {
  const context = useContext(WorkspaceContext)
  if (!context) {
    throw new Error('useWorkspace must be used within a WorkspaceProvider')
  }
  return context
}
