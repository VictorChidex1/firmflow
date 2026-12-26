import { History, RefreshCw } from 'lucide-react'
import { useEffect, useState } from 'react'

import { EmptyState } from '@/components/feedback/EmptyState'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState } from '@/components/feedback/LoadingState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { fetchFirmAuditEvents, type FirmAuditEvent } from '@/lib/workspace/workspaceService'

import { auditActionLabel, formatDateTime } from './settingsLabels'

/** Owner/admin-only recent administrative audit trail. */
export function RecentAuditActivity() {
  const { activeFirm, activeRole } = useWorkspace()
  const firmId = activeFirm?.id ?? ''
  const isAdminRole = activeRole === 'owner' || activeRole === 'admin'
  const [loaded, setLoaded] = useState<{ firmId: string; events: FirmAuditEvent[] } | null>(null)
  const [failedFirmId, setFailedFirmId] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    if (!firmId || !isAdminRole) return
    let cancelled = false
    fetchFirmAuditEvents(firmId, 10)
      .then((events) => {
        if (cancelled) return
        setLoaded({ firmId, events })
        setFailedFirmId(null)
      })
      .catch(() => {
        if (cancelled) return
        setFailedFirmId(firmId)
      })
    return () => {
      cancelled = true
    }
  }, [firmId, isAdminRole, reloadKey])

  if (!activeFirm || !isAdminRole) return null

  const events = loaded?.firmId === firmId ? loaded.events : null
  const failed = failedFirmId === firmId

  return (
    <Card id="recent-activity" className="scroll-mt-24">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
              <History className="size-5 text-brand-blue" aria-hidden="true" />
              Recent administrative activity
            </h2>
            <CardDescription>
              Latest settings, invitation, membership, and ownership changes recorded for this firm.
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setReloadKey((current) => current + 1)}
          >
            <RefreshCw className="size-4" aria-hidden="true" />
            Refresh
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {!events && !failed ? <LoadingState label="Loading recent activity…" /> : null}
        {!events && failed ? (
          <ErrorState
            description="Could not load recent administrative activity."
            onRetry={() => setReloadKey((current) => current + 1)}
          />
        ) : null}
        {events && events.length === 0 ? (
          <EmptyState
            icon={History}
            title="No administrative activity yet"
            description="Settings, invitation, and membership changes will appear here."
          />
        ) : null}
        {events && events.length > 0 ? (
          <ul className="divide-y divide-border">
            {events.map((event) => (
              <li
                key={event.id}
                className="flex flex-col gap-1 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
              >
                <div className="min-w-0">
                  <p className="text-sm font-medium text-brand-navy">
                    {auditActionLabel(event.action)}
                  </p>
                  <p className="text-xs text-text-muted">by {event.actorLabel}</p>
                </div>
                <p className="shrink-0 text-xs text-text-muted tabular-nums">
                  {formatDateTime(event.createdAt)}
                </p>
              </li>
            ))}
          </ul>
        ) : null}
      </CardContent>
    </Card>
  )
}
