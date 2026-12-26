import { ArrowRight, TriangleAlert } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'

import { ConfirmDialog } from '@/components/dialogs/ConfirmDialog'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader } from '@/components/ui/card'
import { useWorkspace } from '@/lib/workspace/workspaceContext'
import { leaveFirm, workspaceErrorMessage } from '@/lib/workspace/workspaceService'

/** Non-owner leave-firm action, owner transfer guidance, and honest deletion status. */
export function DangerZoneCard() {
  const { activeFirm, activeRole, refresh } = useWorkspace()
  const navigate = useNavigate()
  const [confirmOpen, setConfirmOpen] = useState(false)
  const [leaving, setLeaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!activeFirm) return null
  const isOwner = activeRole === 'owner'

  async function handleLeave() {
    if (!activeFirm || leaving) return
    setLeaving(true)
    setError(null)
    try {
      await leaveFirm(activeFirm.id)
      await refresh()
      navigate('/app', { replace: true })
    } catch (caught) {
      setError(workspaceErrorMessage(caught, 'We could not leave this firm. Please try again.'))
      setLeaving(false)
    }
  }

  return (
    <Card id="danger-zone" className="scroll-mt-24 border-state-danger/25">
      <CardHeader>
        <h2 className="flex items-center gap-2 text-lg leading-none font-semibold tracking-tight text-brand-navy">
          <TriangleAlert className="size-5 text-state-danger" aria-hidden="true" />
          Danger zone
        </h2>
        <CardDescription>Carefully controlled workspace and membership actions.</CardDescription>
      </CardHeader>
      <CardContent className="space-y-5">
        {error ? (
          <p
            role="alert"
            className="rounded-lg border border-state-danger/25 bg-state-danger-tint px-3 py-2 text-sm text-state-danger"
          >
            {error}
          </p>
        ) : null}

        {isOwner ? (
          <div className="flex flex-col gap-3 rounded-xl border border-border bg-surface-canvas p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-brand-navy">Leaving as firm owner</p>
              <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                Transfer ownership to another active member on the Team page before you can leave
                this firm.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/app/team">
                Go to Team
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-3 rounded-xl border border-state-danger/25 bg-state-danger-tint/40 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-sm font-medium text-brand-navy">Leave this firm</p>
              <p className="mt-0.5 text-xs leading-relaxed text-text-secondary">
                You will immediately lose access to this firm&apos;s workspace and data. An owner or
                admin must invite you again to regain access.
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="shrink-0 border-state-danger/30 text-state-danger"
              onClick={() => setConfirmOpen(true)}
              disabled={leaving}
            >
              {leaving ? 'Leaving…' : 'Leave firm'}
            </Button>
          </div>
        )}

        <div className="border-t border-border pt-5">
          <p className="text-sm font-medium text-brand-navy">Firm deletion</p>
          <p className="mt-1 text-xs leading-relaxed text-text-secondary">
            Firm deletion is not available yet. An approved retention and deletion workflow is
            required before this action can be offered, so no deletion button is shown here.
          </p>
        </div>
      </CardContent>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Leave this firm?"
        description={`You will immediately lose access to ${activeFirm.displayName}.`}
        confirmLabel="Leave firm"
        destructive
        onConfirm={() => void handleLeave()}
      />
    </Card>
  )
}
