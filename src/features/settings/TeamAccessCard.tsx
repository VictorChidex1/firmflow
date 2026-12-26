import { FIRM_ROLE_LABELS, type FirmRole } from '@firmflow/shared'
import { ArrowRight, Users } from 'lucide-react'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { LoadingState } from '@/components/feedback/LoadingState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { fetchFirmTeam, type TeamData } from '@/lib/workspace/workspaceService'

/** Compact team/access summary linking to the full Team page. */
export function TeamAccessCard() {
  const { activeFirm, activeRole } = useWorkspace()
  const firmId = activeFirm?.id ?? ''
  const [loaded, setLoaded] = useState<{ firmId: string; team: TeamData } | null>(null)
  const [failedFirmId, setFailedFirmId] = useState<string | null>(null)

  useEffect(() => {
    if (!firmId) return
    let cancelled = false
    fetchFirmTeam(firmId)
      .then((team) => {
        if (cancelled) return
        setLoaded({ firmId, team })
        setFailedFirmId(null)
      })
      .catch(() => {
        if (cancelled) return
        setFailedFirmId(firmId)
      })
    return () => {
      cancelled = true
    }
  }, [firmId])

  if (!activeFirm) return null
  const team = loaded?.firmId === firmId ? loaded.team : null
  const failed = failedFirmId === firmId
  const canManage = activeRole === 'owner' || activeRole === 'admin'
  const activeMembers = team?.members.filter((member) => member.status === 'active').length ?? 0
  const pendingInvites = team?.invitations.length ?? 0

  return (
    <Card id="team-access" className="scroll-mt-24">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
              <Users className="size-5 text-brand-blue" aria-hidden="true" />
              Team &amp; access
            </h2>
            <CardDescription>
              {canManage
                ? 'Invite teammates, assign roles, and manage access from the Team page.'
                : 'Your role gives you read-only access to the team directory.'}
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link to="/app/team">
              {canManage ? 'Manage team' : 'View team'}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        {!team && !failed ? <LoadingState label="Loading team summary…" className="py-4" /> : null}
        {!team && failed ? (
          <p className="text-sm text-text-secondary">
            Team summary is unavailable right now. Open the Team page to try again.
          </p>
        ) : null}
        {team ? (
          <dl className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface-canvas p-3.5">
              <dt className="text-xs text-text-muted">Your role</dt>
              <dd className="mt-1 text-sm font-semibold text-brand-navy">
                {FIRM_ROLE_LABELS[team.callerRole as FirmRole] ?? team.callerRole}
              </dd>
            </div>
            <div className="rounded-xl border border-border bg-surface-canvas p-3.5">
              <dt className="text-xs text-text-muted">Active members</dt>
              <dd className="mt-1 text-xl font-semibold text-brand-navy tabular-nums">
                {activeMembers}
              </dd>
            </div>
            {canManage ? (
              <div className="rounded-xl border border-border bg-surface-canvas p-3.5">
                <dt className="text-xs text-text-muted">Pending invitations</dt>
                <dd className="mt-1 text-xl font-semibold text-brand-navy tabular-nums">
                  {pendingInvites}
                </dd>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-surface-canvas p-3.5">
                <dt className="text-xs text-text-muted">Access</dt>
                <dd className="mt-1 text-sm font-semibold text-brand-navy">Active member</dd>
              </div>
            )}
          </dl>
        ) : null}
      </CardContent>
    </Card>
  )
}
