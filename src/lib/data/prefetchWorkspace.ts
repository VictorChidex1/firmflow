import type { FirmRole } from '@firmflow/shared'

import {
  listClients,
  listOnboardings,
  listOnboardingTemplates,
} from '@/features/clients/clientService'
import { listContactEnquiries } from '@/features/enquiries/enquiriesService'
import { fetchLeadSummary, listLeads } from '@/features/leads/leadService'
import {
  fetchFirmAuditEvents,
  fetchFirmTeam,
  type FirmAuditEvent,
  type TeamData,
} from '@/lib/workspace/workspaceService'

import { prefetchQuery } from './queryCache'
import { queryKeys } from './queryKeys'

const PAGE_SIZE = 25

export interface PrefetchContext {
  firmId: string
  userId: string
  role: FirmRole | null
  isAdmin: boolean
}

function ignoreFailure(promise: Promise<unknown>): void {
  void promise.catch(() => undefined)
}

/** Prefetch the default Leads list + summary into the shared cache. */
export function prefetchLeadsTab(firmId: string): void {
  if (!firmId) return
  ignoreFailure(
    prefetchQuery(queryKeys.leads(firmId, {}), () => listLeads({ firmId, limit: PAGE_SIZE })),
  )
  ignoreFailure(prefetchQuery(queryKeys.leadSummary(firmId), () => fetchLeadSummary(firmId)))
}

/** Prefetch the default Clients list + shared team directory. */
export function prefetchClientsTab(firmId: string): void {
  if (!firmId) return
  ignoreFailure(
    prefetchQuery(queryKeys.clients(firmId, {}), () => listClients({ firmId, limit: PAGE_SIZE })),
  )
  prefetchTeam(firmId)
}

/** Prefetch the Onboarding queue + templates list. */
export function prefetchOnboardingTab(firmId: string): void {
  if (!firmId) return
  ignoreFailure(
    prefetchQuery(queryKeys.onboardings(firmId, {}), () =>
      listOnboardings({ firmId, limit: PAGE_SIZE }),
    ),
  )
  ignoreFailure(
    prefetchQuery(queryKeys.onboardingTemplates(firmId), () => listOnboardingTemplates(firmId)),
  )
}

/** Prefetch the shared firm team directory. */
export function prefetchTeam(firmId: string): void {
  if (!firmId) return
  ignoreFailure(prefetchQuery<TeamData>(queryKeys.team(firmId), () => fetchFirmTeam(firmId)))
}

/** Prefetch the platform-admin enquiries inbox first page. */
export function prefetchEnquiriesTab(userId: string): void {
  if (!userId) return
  ignoreFailure(
    prefetchQuery(queryKeys.enquiries(userId), () => listContactEnquiries({ limit: PAGE_SIZE })),
  )
}

/** Prefetch Settings widgets (shared team summary + audit events for owner/admin). */
export function prefetchSettingsTab(firmId: string, role: FirmRole | null): void {
  if (!firmId) return
  prefetchTeam(firmId)
  if (role === 'owner' || role === 'admin') {
    ignoreFailure(
      prefetchQuery<FirmAuditEvent[]>(queryKeys.auditEvents(firmId, 10), () =>
        fetchFirmAuditEvents(firmId, 10),
      ),
    )
  }
}

/** Prefetch the data a sidebar destination needs, based on the current user's scope. */
export function prefetchWorkspaceTab(to: string, context: PrefetchContext): void {
  if (!context.firmId || !context.userId) return
  switch (to) {
    case '/app':
      if (context.isAdmin) prefetchEnquiriesTab(context.userId)
      break
    case '/app/leads':
      prefetchLeadsTab(context.firmId)
      break
    case '/app/clients':
      prefetchClientsTab(context.firmId)
      break
    case '/app/onboarding':
      prefetchOnboardingTab(context.firmId)
      break
    case '/app/enquiries':
      if (context.isAdmin) prefetchEnquiriesTab(context.userId)
      break
    case '/app/team':
      prefetchTeam(context.firmId)
      break
    case '/app/settings':
      prefetchSettingsTab(context.firmId, context.role)
      break
    default:
      break
  }
}

/** Warm the main workspace tabs after idle once the workspace is ready. */
export function prefetchCoreWorkspaceTabs(context: PrefetchContext): void {
  if (!context.firmId || !context.userId) return
  prefetchLeadsTab(context.firmId)
  prefetchClientsTab(context.firmId)
  prefetchOnboardingTab(context.firmId)
  prefetchSettingsTab(context.firmId, context.role)
  prefetchTeam(context.firmId)
  if (context.isAdmin) prefetchEnquiriesTab(context.userId)
}
