import { invalidateQueries } from './queryCache'

/** Stable stringification of query parameters (drops undefined, sorts keys). */
export function stableParams(params: Record<string, unknown>): string {
  const entries = Object.entries(params)
    .filter(([, value]) => value !== undefined)
    .sort(([a], [b]) => a.localeCompare(b))
  return JSON.stringify(Object.fromEntries(entries))
}

function scope(firmId: string): string {
  return encodeURIComponent(firmId)
}

/** Namespaced key: `{firmId}:{namespace}:{stableParams}`. */
export function firmQueryKey(
  firmId: string,
  namespace: string,
  params: Record<string, unknown> = {},
): string {
  return `${scope(firmId)}:${namespace}:${stableParams(params)}`
}

export const queryKeys = {
  leads: (firmId: string, query: Record<string, unknown>) => firmQueryKey(firmId, 'leads', query),
  leadSummary: (firmId: string) => firmQueryKey(firmId, 'lead-summary'),
  clients: (firmId: string, filters: Record<string, unknown>) =>
    firmQueryKey(firmId, 'clients', filters),
  onboardings: (firmId: string, filters: Record<string, unknown>) =>
    firmQueryKey(firmId, 'onboardings', filters),
  onboardingTemplates: (firmId: string) => firmQueryKey(firmId, 'onboarding-templates'),
  team: (firmId: string) => firmQueryKey(firmId, 'team'),
  auditEvents: (firmId: string, limit = 10) => firmQueryKey(firmId, 'audit-events', { limit }),
  enquiries: (uid: string) =>
    `user:${encodeURIComponent(uid)}:enquiries:${stableParams({ limit: 25 })}`,
  portalAdmin: (firmId: string, clientId: string) =>
    firmQueryKey(firmId, 'portal-admin', { clientId }),
  portalContext: (uid: string) =>
    `user:${encodeURIComponent(uid)}:client-portal:${stableParams({})}`,
}

export type FirmQueryNamespace =
  | 'leads'
  | 'lead-summary'
  | 'clients'
  | 'onboardings'
  | 'onboarding-templates'
  | 'team'
  | 'audit-events'
  | 'portal-admin'

/** Marks selected firm-scoped cache namespaces stale without discarding their data. */
export function invalidateFirmQueries(firmId: string, namespaces?: FirmQueryNamespace[]): void {
  const prefix = `${scope(firmId)}:`
  invalidateQueries((key) => {
    if (!key.startsWith(prefix)) return false
    if (!namespaces) return true
    return namespaces.some((namespace) => key.startsWith(`${prefix}${namespace}:`))
  })
}

export function invalidateEnquiries(uid: string): void {
  const prefix = `user:${encodeURIComponent(uid)}:enquiries:`
  invalidateQueries((key) => key.startsWith(prefix))
}
