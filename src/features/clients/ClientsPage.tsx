import {
  CLIENT_STATUSES,
  FIRM_ROLE_LABELS,
  type ClientStatus,
  type FirmRole,
} from '@firmflow/shared'
import { RefreshCw, Search, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { RefreshErrorNotice } from '@/components/feedback/RefreshErrorNotice'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { queryKeys } from '@/lib/data/queryKeys'
import { setQueryData } from '@/lib/data/queryCache'
import { useCachedQuery } from '@/lib/data/useCachedQuery'
import { fetchFirmTeam } from '@/lib/workspace/workspaceService'

import { formatDateInZone } from '@/features/leads/leadFormat'
import {
  CLIENT_STATUS_LABELS,
  CLIENT_STATUS_TONES,
  CLIENT_TYPE_LABELS,
  ONBOARDING_STATUS_LABELS,
  ONBOARDING_STATUS_TONES,
  listClients,
  type ClientItem,
} from './clientService'

const PAGE_SIZE = 25

interface ClientFilters {
  search?: string
  status?: ClientStatus
  assignedTo?: string
}

export function ClientsPage() {
  const { activeFirm } = useWorkspace()
  const firmId = activeFirm?.id ?? ''
  const timeZone = activeFirm?.timezone ?? 'UTC'

  const [filters, setFilters] = useState<ClientFilters>({})
  const [searchInput, setSearchInput] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)

  const clientsKey = firmId ? queryKeys.clients(firmId, filters as Record<string, unknown>) : null
  const clientsQuery = useCachedQuery<{ items: ClientItem[]; nextCursor: string | null }>(
    clientsKey,
    () => listClients({ firmId, ...filters, limit: PAGE_SIZE }),
    { enabled: Boolean(firmId) },
  )
  const teamQuery = useCachedQuery(
    firmId ? queryKeys.team(firmId) : null,
    () => fetchFirmTeam(firmId),
    { enabled: Boolean(firmId) },
  )

  if (!activeFirm) return null
  const current = clientsQuery.data ?? null
  const failed = Boolean(clientsQuery.error) && !current
  const items = current?.items ?? []
  const members = teamQuery.data?.members ?? []
  const hasFilters = Boolean(filters.search || filters.status || filters.assignedTo)

  function refresh() {
    void clientsQuery.refetch({ force: true })
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setFilters((existing) => ({ ...existing, search: searchInput.trim() || undefined }))
  }

  function clearFilters() {
    setSearchInput('')
    setFilters({})
  }

  async function loadMore() {
    if (!current?.nextCursor || loadingMore || !clientsKey) return
    const pageKey = clientsKey
    setLoadingMore(true)
    setLoadMoreError(null)
    try {
      const page = await listClients({
        firmId,
        ...filters,
        limit: PAGE_SIZE,
        cursor: current.nextCursor,
      })
      setQueryData<{ items: ClientItem[]; nextCursor: string | null }>(pageKey, (previous) =>
        previous
          ? { items: [...previous.items, ...page.items], nextCursor: page.nextCursor }
          : { items: page.items, nextCursor: page.nextCursor },
      )
    } catch {
      setLoadMoreError('Could not load more clients. Please try again.')
    } finally {
      setLoadingMore(false)
    }
  }

  const activeMembers = members.filter((member) => member.status === 'active')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Clients"
        description={`Client records, relationship owners, and onboarding progress for ${activeFirm.displayName}.`}
        actions={
          <Button variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
        }
      />

      <Card>
        <CardContent className="space-y-4 pt-0">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
            <form onSubmit={handleSearch} className="flex min-w-0 flex-1 gap-2">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-text-muted"
                  aria-hidden="true"
                />
                <Input
                  aria-label="Search clients"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search client, contact, email, or phone"
                  className="pl-8"
                />
              </div>
              <Button type="submit" variant="outline">
                Search
              </Button>
            </form>
            <div className="grid gap-2 sm:grid-cols-2">
              <select
                aria-label="Filter clients by status"
                value={filters.status ?? ''}
                onChange={(event) =>
                  setFilters((existing) => ({
                    ...existing,
                    status: (event.target.value || undefined) as ClientStatus | undefined,
                  }))
                }
                className="h-9 rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <option value="">All statuses</option>
                {CLIENT_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {CLIENT_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter clients by relationship owner"
                value={filters.assignedTo ?? ''}
                onChange={(event) =>
                  setFilters((existing) => ({
                    ...existing,
                    assignedTo: event.target.value || undefined,
                  }))
                }
                className="h-9 rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
              >
                <option value="">All relationship owners</option>
                {activeMembers.map((member) => (
                  <option key={member.uid} value={member.uid}>
                    {member.displayName || member.email} (
                    {FIRM_ROLE_LABELS[member.role as FirmRole] ?? member.role})
                  </option>
                ))}
              </select>
            </div>
            {hasFilters ? (
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                <X className="size-3.5" aria-hidden="true" />
                Clear filters
              </Button>
            ) : null}
          </div>

          {current && clientsQuery.error ? <RefreshErrorNotice onRetry={refresh} /> : null}

          {failed ? (
            <ErrorState
              description="Could not load clients. Please try again."
              action={
                <Button variant="outline" size="sm" onClick={refresh}>
                  Try again
                </Button>
              }
            />
          ) : !current ? (
            <LoadingState label="Loading clients…" />
          ) : items.length === 0 ? (
            <EmptyState
              title={hasFilters ? 'No clients match these filters' : 'No clients yet'}
              description={
                hasFilters
                  ? 'Try clearing filters or searching for another name.'
                  : 'Convert a qualified, proposal, or won lead to create your first client.'
              }
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Client</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Onboarding</TableHead>
                      <TableHead>Relationship owner</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Updated</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {items.map((client) => (
                      <TableRow key={client.id}>
                        <TableCell>
                          <Link
                            to={`/app/clients/${client.id}`}
                            className="font-medium text-brand-blue hover:underline"
                          >
                            {client.displayName}
                          </Link>
                          <p className="text-xs text-text-muted">
                            {CLIENT_TYPE_LABELS[client.clientType] ?? client.clientType}
                            {client.primaryContactName ? ` · ${client.primaryContactName}` : ''}
                          </p>
                        </TableCell>
                        <TableCell>
                          <StatusBadge
                            label={CLIENT_STATUS_LABELS[client.status] ?? client.status}
                            tone={CLIENT_STATUS_TONES[client.status] ?? 'neutral'}
                          />
                        </TableCell>
                        <TableCell>
                          {client.onboarding ? (
                            <>
                              <StatusBadge
                                label={
                                  ONBOARDING_STATUS_LABELS[client.onboarding.status] ??
                                  client.onboarding.status
                                }
                                tone={
                                  ONBOARDING_STATUS_TONES[client.onboarding.status] ?? 'neutral'
                                }
                              />
                              <p className="mt-1 text-xs text-text-muted tabular-nums">
                                {client.onboarding.completedRequiredCount} /{' '}
                                {client.onboarding.requiredStepCount} required
                              </p>
                            </>
                          ) : (
                            <span className="text-text-muted">—</span>
                          )}
                        </TableCell>
                        <TableCell>{client.relationshipOwnerLabel}</TableCell>
                        <TableCell>
                          {client.email ? (
                            <a
                              href={`mailto:${client.email}`}
                              className="text-brand-blue hover:underline"
                            >
                              {client.email}
                            </a>
                          ) : null}
                          {client.phone ? (
                            <p className="text-xs text-text-muted">{client.phone}</p>
                          ) : null}
                          {!client.email && !client.phone ? '—' : null}
                        </TableCell>
                        <TableCell className="tabular-nums">
                          {formatDateInZone(client.updatedAt, timeZone)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              {loadMoreError ? (
                <p role="alert" className="text-sm text-state-danger">
                  {loadMoreError}
                </p>
              ) : null}
              {current.nextCursor ? (
                <div className="flex justify-center">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => void loadMore()}
                    disabled={loadingMore}
                  >
                    {loadingMore ? 'Loading…' : 'Load more clients'}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
