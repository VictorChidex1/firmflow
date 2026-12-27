import { ONBOARDING_STATUSES, type OnboardingStatus } from '@firmflow/shared'
import { RefreshCw } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { RefreshErrorNotice } from '@/components/feedback/RefreshErrorNotice'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { queryKeys } from '@/lib/data/queryKeys'
import { setQueryData } from '@/lib/data/queryCache'
import { useCachedQuery } from '@/lib/data/useCachedQuery'
import { useWorkspace } from '@/lib/workspace/workspaceContext'

import { formatDateInZone } from '@/features/leads/leadFormat'
import {
  ONBOARDING_STATUS_LABELS,
  ONBOARDING_STATUS_TONES,
  listOnboardings,
  type OnboardingItem,
} from '@/features/clients/clientService'

import { OnboardingTemplatesPanel } from './OnboardingTemplatesPanel'

const PAGE_SIZE = 25

function OnboardingQueue() {
  const { activeFirm } = useWorkspace()
  const firmId = activeFirm?.id ?? ''
  const timeZone = activeFirm?.timezone ?? 'UTC'
  const [status, setStatus] = useState<OnboardingStatus | undefined>(undefined)
  const [loadingMore, setLoadingMore] = useState(false)
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null)

  const onboardingsKey = firmId ? queryKeys.onboardings(firmId, status ? { status } : {}) : null
  const onboardingsQuery = useCachedQuery<{ items: OnboardingItem[]; nextCursor: string | null }>(
    onboardingsKey,
    () => listOnboardings({ firmId, status, limit: PAGE_SIZE }),
    { enabled: Boolean(firmId) },
  )

  if (!activeFirm) return null
  const current = onboardingsQuery.data ?? null
  const failed = Boolean(onboardingsQuery.error) && !current
  const items = current?.items ?? []

  function refresh() {
    void onboardingsQuery.refetch({ force: true })
  }

  async function loadMore() {
    if (!current?.nextCursor || loadingMore || !onboardingsKey) return
    const pageKey = onboardingsKey
    setLoadingMore(true)
    setLoadMoreError(null)
    try {
      const page = await listOnboardings({
        firmId,
        status,
        limit: PAGE_SIZE,
        cursor: current.nextCursor,
      })
      setQueryData<{ items: OnboardingItem[]; nextCursor: string | null }>(pageKey, (previous) =>
        previous
          ? { items: [...previous.items, ...page.items], nextCursor: page.nextCursor }
          : { items: page.items, nextCursor: page.nextCursor },
      )
    } catch {
      setLoadMoreError('Could not load more onboardings. Please try again.')
    } finally {
      setLoadingMore(false)
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-2xl text-sm text-text-secondary">
          Active and completed onboarding checklists for {activeFirm.displayName}. Open a client to
          update steps, assignees, due dates, blockers, or waivers.
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter onboardings by status"
            value={status ?? ''}
            onChange={(event) =>
              setStatus((event.target.value || undefined) as OnboardingStatus | undefined)
            }
            className="h-9 rounded-md border border-input bg-surface-default px-2.5 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <option value="">All statuses</option>
            {ONBOARDING_STATUSES.map((entry) => (
              <option key={entry} value={entry}>
                {ONBOARDING_STATUS_LABELS[entry]}
              </option>
            ))}
          </select>
          <Button variant="outline" size="sm" onClick={refresh}>
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </div>

      {current && onboardingsQuery.error ? <RefreshErrorNotice onRetry={refresh} /> : null}

      {failed ? (
        <ErrorState
          description="Could not load onboardings. Please try again."
          action={
            <Button variant="outline" size="sm" onClick={refresh}>
              Try again
            </Button>
          }
        />
      ) : !current ? (
        <LoadingState label="Loading onboardings…" />
      ) : items.length === 0 ? (
        <EmptyState
          title={status ? 'No onboardings match this status' : 'No onboardings yet'}
          description="Convert a qualified lead to a client to start an onboarding checklist."
        />
      ) : (
        <Card>
          <CardContent className="space-y-4 pt-0">
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Client</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Required progress</TableHead>
                    <TableHead>Owner</TableHead>
                    <TableHead>Target date</TableHead>
                    <TableHead>Updated</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {items.map((item) => (
                    <TableRow key={item.id}>
                      <TableCell>
                        <Link
                          to={`/app/clients/${item.clientId}`}
                          className="font-medium text-brand-blue hover:underline"
                        >
                          {item.clientName || 'Client'}
                        </Link>
                        <p className="text-xs text-text-muted">{item.templateName}</p>
                      </TableCell>
                      <TableCell>
                        <StatusBadge
                          label={ONBOARDING_STATUS_LABELS[item.status]}
                          tone={ONBOARDING_STATUS_TONES[item.status]}
                        />
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {item.completedRequiredCount} / {item.requiredStepCount} required
                        <p className="text-xs text-text-muted">{item.totalStepCount} total steps</p>
                      </TableCell>
                      <TableCell>{item.assignedToLabel || '—'}</TableCell>
                      <TableCell className="tabular-nums">
                        {formatDateInZone(item.targetCompletionAt, timeZone)}
                      </TableCell>
                      <TableCell className="tabular-nums">
                        {formatDateInZone(item.updatedAt, timeZone)}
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
                  {loadingMore ? 'Loading…' : 'Load more onboardings'}
                </Button>
              </div>
            ) : null}
          </CardContent>
        </Card>
      )}
    </div>
  )
}

export function OnboardingPage() {
  const [tab, setTab] = useState<'queue' | 'templates'>('queue')

  return (
    <div className="space-y-6">
      <PageHeader
        title="Onboarding"
        description="Run repeatable onboarding checklists with required steps, owners, due dates, blockers, and auditable waivers."
      />
      <div
        role="tablist"
        aria-label="Onboarding sections"
        className="flex gap-1 rounded-xl border border-border bg-surface-canvas p-1"
      >
        {(
          [
            ['queue', 'Onboardings'],
            ['templates', 'Templates'],
          ] as const
        ).map(([value, label]) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={tab === value}
            onClick={() => setTab(value)}
            className={`rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none ${
              tab === value
                ? 'bg-surface-default text-brand-navy shadow-xs'
                : 'text-text-secondary hover:text-text-primary'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'queue' ? <OnboardingQueue /> : <OnboardingTemplatesPanel />}
    </div>
  )
}
