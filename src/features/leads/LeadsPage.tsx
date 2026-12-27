import {
  FIRM_ROLE_LABELS,
  LEAD_SOURCES,
  LEAD_SOURCE_LABELS,
  LEAD_STATUSES,
  LEAD_STATUS_LABELS,
  type FirmRole,
  type LeadNextActionFilter,
  type LeadSource,
  type LeadStatus,
} from '@firmflow/shared'
import { Pencil, Plus, RefreshCw, Search, Target, X } from 'lucide-react'
import { useState, type FormEvent, type KeyboardEvent, type MouseEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'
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
import { useAuth } from '@/lib/auth/authContext'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { queryKeys } from '@/lib/data/queryKeys'
import { setQueryData } from '@/lib/data/queryCache'
import { useCachedQuery } from '@/lib/data/useCachedQuery'
import { fetchFirmTeam } from '@/lib/workspace/workspaceService'

import { followUpIndicator, formatDateInZone, formatDateTimeInZone } from './leadFormat'
import { LeadFormDialog } from './LeadFormDialog'
import {
  fetchLeadSummary,
  listLeads,
  type LeadItem,
  type LeadQuery,
  type LeadSummaryResult,
} from './leadService'

const PAGE_SIZE = 25

interface LeadListData {
  items: LeadItem[]
  nextCursor: string | null
}

const STATUS_TONES: Record<LeadStatus, StatusTone> = {
  new: 'neutral',
  contacted: 'info',
  qualified: 'info',
  proposal: 'warning',
  won: 'success',
  lost: 'neutral',
  disqualified: 'danger',
}

function statusLabel(status: LeadStatus): string {
  return LEAD_STATUS_LABELS[status] ?? status
}

export function LeadsPage() {
  const { activeFirm, activeRole } = useWorkspace()
  const { user } = useAuth()
  const navigate = useNavigate()
  const firmId = activeFirm?.id ?? ''
  const timeZone = activeFirm?.timezone ?? 'UTC'

  const [query, setQuery] = useState<LeadQuery>({})
  const [searchInput, setSearchInput] = useState('')
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const [editingLead, setEditingLead] = useState<LeadItem | null>(null)

  const leadsKey = firmId ? queryKeys.leads(firmId, query as Record<string, unknown>) : null
  const leadsQuery = useCachedQuery<LeadListData>(
    leadsKey,
    () => listLeads({ firmId, ...query, limit: PAGE_SIZE }),
    { enabled: Boolean(firmId) },
  )
  const summaryQuery = useCachedQuery<LeadSummaryResult>(
    firmId ? queryKeys.leadSummary(firmId) : null,
    () => fetchLeadSummary(firmId),
    { enabled: Boolean(firmId) },
  )
  const teamQuery = useCachedQuery(
    firmId ? queryKeys.team(firmId) : null,
    () => fetchFirmTeam(firmId),
    { enabled: Boolean(firmId) },
  )

  if (!activeFirm) return null

  const current = leadsQuery.data ?? null
  const isError = Boolean(leadsQuery.error) && !current
  const loading = leadsQuery.isLoading
  const items = current?.items ?? []
  const summaryData = summaryQuery.data ?? null
  const members = teamQuery.data?.members ?? []
  const nextActionActive = Boolean(query.nextAction)
  const hasFilters = Boolean(
    query.search || query.status || query.assignedTo || query.source || query.nextAction,
  )

  function refresh() {
    void leadsQuery.refetch({ force: true })
    void summaryQuery.refetch({ force: true })
  }

  function setStatusFilter(status?: LeadStatus) {
    setQuery((existing) => ({ ...existing, status }))
  }

  function toggleNextAction(nextAction: LeadNextActionFilter) {
    setQuery((existing) => {
      if (existing.nextAction === nextAction) return {}
      setSearchInput('')
      return { nextAction }
    })
  }

  function clearFilters() {
    setSearchInput('')
    setQuery({})
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (nextActionActive) return
    setQuery((existing) => ({ ...existing, search: searchInput.trim() || undefined }))
  }

  async function loadMore() {
    if (!current?.nextCursor || loadingMore || !leadsKey) return
    const pageKey = leadsKey
    setLoadingMore(true)
    setLoadMoreError(null)
    try {
      const page = await listLeads({
        firmId,
        ...query,
        limit: PAGE_SIZE,
        cursor: current.nextCursor,
      })
      setQueryData<LeadListData>(pageKey, (previous) =>
        previous
          ? { items: [...previous.items, ...page.items], nextCursor: page.nextCursor }
          : { items: page.items, nextCursor: page.nextCursor },
      )
    } catch {
      setLoadMoreError('Could not load more leads. Please try again.')
    } finally {
      setLoadingMore(false)
    }
  }

  const activeMemberOptions = members.filter((member) => member.status === 'active')
  function canEditLead(lead: LeadItem): boolean {
    if (activeRole === 'owner' || activeRole === 'admin' || activeRole === 'manager') return true
    return activeRole === 'staff' && lead.assignedTo === user?.uid
  }

  function handleRowKeyDown(event: KeyboardEvent<HTMLElement>, leadId: string) {
    if (event.target !== event.currentTarget) return
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      navigate(`/app/leads/${leadId}`)
    }
  }

  function handleRowClick(event: MouseEvent<HTMLElement>, leadId: string) {
    if ((event.target as HTMLElement).closest('a, button')) return
    navigate(`/app/leads/${leadId}`)
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Leads"
        description={`Track prospects from first contact to a qualified opportunity for ${activeFirm.displayName}.`}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={refresh}>
              <RefreshCw className="size-4" aria-hidden="true" />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setFormOpen(true)}>
              <Plus className="size-4" aria-hidden="true" />
              Add lead
            </Button>
          </>
        }
      />

      <section aria-label="Lead pipeline summary" className="space-y-3">
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => {
              setQuery((existing) => ({ ...existing, status: undefined, nextAction: undefined }))
            }}
            aria-pressed={!query.status && !query.nextAction}
            className={`flex min-w-[7rem] shrink-0 flex-col rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
              !query.status && !query.nextAction
                ? 'border-brand-blue bg-brand-blue-tint text-brand-blue'
                : 'border-border bg-surface-default text-text-secondary hover:border-border-strong'
            }`}
          >
            <span className="text-[11px] font-medium tracking-wide uppercase">All leads</span>
            <span className="mt-1 text-lg font-semibold text-brand-navy tabular-nums">
              {summaryData
                ? LEAD_STATUSES.reduce((sum, status) => sum + summaryData.stageCounts[status], 0)
                : '—'}
            </span>
          </button>
          {LEAD_STATUSES.map((status) => {
            const active = query.status === status && !query.nextAction
            return (
              <button
                key={status}
                type="button"
                onClick={() => {
                  if (nextActionActive) {
                    setQuery({ status: query.status === status ? undefined : status })
                    setSearchInput('')
                  } else {
                    setStatusFilter(query.status === status ? undefined : status)
                  }
                }}
                aria-pressed={active}
                className={`flex min-w-[7rem] shrink-0 flex-col rounded-xl border px-3.5 py-2.5 text-left transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                  active
                    ? 'border-brand-blue bg-brand-blue-tint text-brand-blue'
                    : 'border-border bg-surface-default text-text-secondary hover:border-border-strong'
                }`}
              >
                <span className="text-[11px] font-medium tracking-wide uppercase">
                  {statusLabel(status)}
                </span>
                <span className="mt-1 text-lg font-semibold text-brand-navy tabular-nums">
                  {summaryData ? summaryData.stageCounts[status] : '—'}
                </span>
              </button>
            )
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-text-muted">Follow-up focus</span>
          {(
            [
              ['overdue', 'Overdue', 'danger'],
              ['today', 'Due today', 'warning'],
              ['none', 'No next action', 'neutral'],
            ] as const
          ).map(([filterValue, label, tone]) => {
            const count =
              filterValue === 'overdue'
                ? summaryData?.followUps.overdue
                : filterValue === 'today'
                  ? summaryData?.followUps.dueToday
                  : summaryData?.followUps.noNextAction
            const active = query.nextAction === filterValue
            return (
              <button
                key={filterValue}
                type="button"
                onClick={() => toggleNextAction(filterValue)}
                aria-pressed={active}
                className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
                  active
                    ? tone === 'danger'
                      ? 'border-state-danger/40 bg-state-danger-tint text-state-danger'
                      : tone === 'warning'
                        ? 'border-state-warning/40 bg-state-warning-tint text-state-warning'
                        : 'border-brand-blue bg-brand-blue-tint text-brand-blue'
                    : 'border-border bg-surface-default text-text-secondary hover:bg-surface-subtle'
                }`}
              >
                {label}
                <span className="tabular-nums">{count ?? '—'}</span>
              </button>
            )
          })}
          {nextActionActive ? (
            <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
              <X className="size-3.5" aria-hidden="true" />
              Exit follow-up view
            </Button>
          ) : null}
        </div>
        {nextActionActive ? (
          <p className="text-xs text-text-muted">
            Follow-up view shows open leads only. Search and other filters are paused; exit the view
            to combine them.
          </p>
        ) : null}
      </section>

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
                  aria-label="Search leads"
                  value={searchInput}
                  disabled={nextActionActive}
                  onChange={(event) => setSearchInput(event.target.value)}
                  placeholder="Search name, company, email, or phone"
                  className="pl-8"
                />
              </div>
              <Button type="submit" variant="outline" disabled={nextActionActive}>
                Search
              </Button>
            </form>
            <div className="grid gap-2 sm:grid-cols-3">
              <select
                aria-label="Filter by status"
                value={query.status ?? ''}
                disabled={nextActionActive}
                onChange={(event) =>
                  setStatusFilter((event.target.value || undefined) as LeadStatus | undefined)
                }
                className="h-9 rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
              >
                <option value="">All statuses</option>
                {LEAD_STATUSES.map((status) => (
                  <option key={status} value={status}>
                    {statusLabel(status)}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by owner"
                value={query.assignedTo ?? ''}
                disabled={nextActionActive}
                onChange={(event) =>
                  setQuery((existing) => ({
                    ...existing,
                    assignedTo: event.target.value || undefined,
                  }))
                }
                className="h-9 rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
              >
                <option value="">All owners</option>
                <option value="unassigned">Unassigned</option>
                {activeMemberOptions.map((member) => (
                  <option key={member.uid} value={member.uid}>
                    {member.displayName || member.email} (
                    {FIRM_ROLE_LABELS[member.role as FirmRole] ?? member.role})
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by source"
                value={query.source ?? ''}
                disabled={nextActionActive}
                onChange={(event) =>
                  setQuery((existing) => ({
                    ...existing,
                    source: (event.target.value || undefined) as LeadSource | undefined,
                  }))
                }
                className="h-9 rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60"
              >
                <option value="">All sources</option>
                {LEAD_SOURCES.map((source) => (
                  <option key={source} value={source}>
                    {LEAD_SOURCE_LABELS[source]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {hasFilters ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
              <span>Filters are active. Results stay bounded to the current firm.</span>
              <Button type="button" variant="ghost" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      {loading ? <LoadingState label="Loading leads…" /> : null}

      {current && leadsQuery.error ? <RefreshErrorNotice onRetry={refresh} /> : null}

      {isError ? (
        <ErrorState
          description="Could not load leads. Check your connection and try again."
          onRetry={refresh}
        />
      ) : null}

      {current && items.length === 0 ? (
        <EmptyState
          icon={Target}
          title={hasFilters ? 'No leads match these filters' : 'No leads yet'}
          description={
            hasFilters
              ? 'Try adjusting the search or clearing filters.'
              : 'Capture your first prospect to start tracking the pipeline.'
          }
          action={
            hasFilters ? (
              <Button variant="outline" size="sm" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : (
              <Button size="sm" onClick={() => setFormOpen(true)}>
                <Plus className="size-4" aria-hidden="true" />
                Add lead
              </Button>
            )
          }
        />
      ) : null}

      {current && items.length > 0 ? (
        <>
          <p role="status" className="text-xs text-text-muted">
            Showing {items.length} lead{items.length === 1 ? '' : 's'}
            {current.nextCursor ? ' · more available' : ''}
          </p>

          <div className="hidden overflow-x-auto rounded-xl border border-border bg-surface-default md:block">
            <Table>
              <caption className="sr-only">Firm leads</caption>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Next action</TableHead>
                  <TableHead>Updated</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((lead) => {
                  const followUp = followUpIndicator(lead.nextActionState)
                  return (
                    <TableRow
                      key={lead.id}
                      tabIndex={0}
                      onClick={(event) => handleRowClick(event, lead.id)}
                      onKeyDown={(event) => handleRowKeyDown(event, lead.id)}
                      className="cursor-pointer transition-colors hover:bg-surface-subtle/60 focus-visible:bg-surface-subtle/60 focus-visible:outline-none"
                    >
                      <TableCell>
                        <Link
                          to={`/app/leads/${lead.id}`}
                          className="rounded-sm font-semibold text-brand-navy hover:text-brand-blue hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                        >
                          {lead.displayName}
                        </Link>
                        {lead.companyName ? (
                          <p className="mt-0.5 text-xs text-text-muted">{lead.companyName}</p>
                        ) : null}
                        <p className="mt-0.5 text-xs text-text-secondary">
                          {[lead.email, lead.phone].filter(Boolean).join(' · ')}
                        </p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          label={statusLabel(lead.status)}
                          tone={STATUS_TONES[lead.status]}
                        />
                      </TableCell>
                      <TableCell className="text-sm text-text-secondary">
                        {lead.assignedToLabel || 'Unassigned'}
                      </TableCell>
                      <TableCell>
                        <StatusBadge label={followUp.label} tone={followUp.tone} />
                        {lead.nextFollowUpAt ? (
                          <p className="mt-1 text-xs text-text-muted tabular-nums">
                            {formatDateTimeInZone(lead.nextFollowUpAt, timeZone)}
                          </p>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-xs whitespace-nowrap text-text-muted">
                        {formatDateInZone(lead.updatedAt, timeZone)}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button asChild variant="ghost" size="sm">
                            <Link
                              to={`/app/leads/${lead.id}`}
                              onClick={(event) => event.stopPropagation()}
                            >
                              Open
                            </Link>
                          </Button>
                          {canEditLead(lead) ? (
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={(event) => {
                                event.stopPropagation()
                                setEditingLead(lead)
                              }}
                            >
                              <Pencil className="size-3.5" aria-hidden="true" />
                              Edit
                            </Button>
                          ) : null}
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          </div>

          <ul className="space-y-3 md:hidden">
            {items.map((lead) => {
              const followUp = followUpIndicator(lead.nextActionState)
              return (
                <li
                  key={lead.id}
                  tabIndex={0}
                  onClick={(event) => handleRowClick(event, lead.id)}
                  onKeyDown={(event) => handleRowKeyDown(event, lead.id)}
                  className="cursor-pointer rounded-xl border border-border bg-surface-default p-4 shadow-xs transition-colors hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                >
                  <Link
                    to={`/app/leads/${lead.id}`}
                    className="rounded-sm text-base font-semibold text-brand-navy hover:text-brand-blue focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
                  >
                    {lead.displayName}
                  </Link>
                  {lead.companyName ? (
                    <p className="mt-0.5 text-xs text-text-muted">{lead.companyName}</p>
                  ) : null}
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    <StatusBadge
                      label={statusLabel(lead.status)}
                      tone={STATUS_TONES[lead.status]}
                    />
                    <StatusBadge label={followUp.label} tone={followUp.tone} />
                  </div>
                  <dl className="mt-3 space-y-1.5 text-xs">
                    <div className="flex justify-between gap-3">
                      <dt className="text-text-muted">Owner</dt>
                      <dd className="text-right text-text-secondary">
                        {lead.assignedToLabel || 'Unassigned'}
                      </dd>
                    </div>
                    {lead.nextFollowUpAt ? (
                      <div className="flex justify-between gap-3">
                        <dt className="text-text-muted">Next action</dt>
                        <dd className="text-right text-text-secondary tabular-nums">
                          {formatDateTimeInZone(lead.nextFollowUpAt, timeZone)}
                        </dd>
                      </div>
                    ) : null}
                    <div className="flex justify-between gap-3">
                      <dt className="text-text-muted">Updated</dt>
                      <dd className="text-right text-text-secondary">
                        {formatDateInZone(lead.updatedAt, timeZone)}
                      </dd>
                    </div>
                  </dl>
                  <div className="mt-3 flex items-center justify-end gap-2 border-t border-border pt-3">
                    <Button asChild variant="ghost" size="sm">
                      <Link
                        to={`/app/leads/${lead.id}`}
                        onClick={(event) => event.stopPropagation()}
                      >
                        Open
                      </Link>
                    </Button>
                    {canEditLead(lead) ? (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={(event) => {
                          event.stopPropagation()
                          setEditingLead(lead)
                        }}
                      >
                        <Pencil className="size-3.5" aria-hidden="true" />
                        Edit
                      </Button>
                    ) : null}
                  </div>
                </li>
              )
            })}
          </ul>

          {loadMoreError ? (
            <p role="alert" className="text-sm text-state-danger">
              {loadMoreError}
            </p>
          ) : null}
          {current.nextCursor ? (
            <div className="flex justify-center">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void loadMore()}
                disabled={loadingMore}
              >
                {loadingMore ? 'Loading…' : 'Load more leads'}
              </Button>
            </div>
          ) : null}
        </>
      ) : null}

      {editingLead ? (
        <LeadFormDialog
          mode="edit"
          firmId={firmId}
          timeZone={timeZone}
          activeRole={activeRole as FirmRole}
          members={members}
          lead={editingLead}
          onOpenChange={(open) => {
            if (!open) setEditingLead(null)
          }}
          onSaved={(saved) => {
            setEditingLead(null)
            if (leadsKey) {
              setQueryData<LeadListData>(leadsKey, (previous) =>
                previous
                  ? {
                      items: previous.items.map((item) => (item.id === saved.id ? saved : item)),
                      nextCursor: previous.nextCursor,
                    }
                  : { items: [saved], nextCursor: null },
              )
            }
            void leadsQuery.refetch({ force: true })
            void summaryQuery.refetch({ force: true })
          }}
          onOpenExisting={(leadId) => {
            setEditingLead(null)
            navigate(`/app/leads/${leadId}`)
          }}
        />
      ) : null}

      {formOpen ? (
        <LeadFormDialog
          mode="create"
          firmId={firmId}
          timeZone={timeZone}
          activeRole={activeRole as FirmRole}
          members={members}
          onOpenChange={setFormOpen}
          onSaved={(lead) => navigate(`/app/leads/${lead.id}`)}
          onOpenExisting={(leadId) => navigate(`/app/leads/${leadId}`)}
        />
      ) : null}
    </div>
  )
}
