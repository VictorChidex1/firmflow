import { ArrowRight, CircleAlert, History } from 'lucide-react'
import { Link } from 'react-router-dom'

import { PageHeader } from '@/components/common/PageHeader'
import { EmptyState } from '@/components/feedback/EmptyState'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { usePlatformAdmin } from '@/lib/auth/platformAdminContext'

import { EnquiriesInbox } from '../enquiries/EnquiriesInbox'

/**
 * Placeholder figures only — no invented numbers. Each card names the module
 * that will provide its real, tested source data.
 */
const SNAPSHOT_CARDS = [
  { label: 'Active leads by stage', source: 'Lead management · Phase 4' },
  { label: 'Onboarding in progress', source: 'Onboarding · Phase 5' },
  { label: 'Tasks due today and overdue', source: 'Tasks · Phase 6' },
  { label: 'Follow-ups due today and overdue', source: 'Follow-ups · Phase 6' },
] as const

/**
 * Overview dashboard structure (design §9.3): answer "what needs attention
 * today" before passive analytics, and never show made-made sample metrics in
 * a real workspace. Platform administrators also get the contact enquiries
 * inbox here so every message is visible in one place.
 */
export function OverviewPage() {
  const { isAdmin } = usePlatformAdmin()

  return (
    <div className="space-y-8">
      <PageHeader
        title="Overview"
        description="What is happening across the firm, what needs attention today, and where to go next."
      />

      {isAdmin ? (
        <section aria-labelledby="overview-enquiries-heading" className="space-y-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <h2
                id="overview-enquiries-heading"
                className="text-xl font-semibold tracking-tight text-brand-navy"
              >
                Contact enquiries
              </h2>
              <p className="text-sm text-text-secondary">
                Messages submitted through the public contact form, available here for platform
                administrators.
              </p>
            </div>
            <Button asChild variant="outline" size="sm">
              <Link to="/app/enquiries">
                Open full inbox
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Button>
          </div>
          <EnquiriesInbox />
        </section>
      ) : null}

      <section aria-labelledby="attention-heading" className="space-y-3">
        <div className="space-y-1">
          <h2
            id="attention-heading"
            className="text-xl font-semibold tracking-tight text-brand-navy"
          >
            Needs attention
          </h2>
          <p className="text-sm text-text-secondary">
            Work that is due, overdue, or blocked appears here first.
          </p>
        </div>
        <Card>
          <CardContent>
            <EmptyState
              icon={CircleAlert}
              title="Nothing needs attention yet"
              description="Due and overdue tasks, follow-ups, and onboarding blockers will appear here once those modules are available."
            />
          </CardContent>
        </Card>
      </section>

      <section aria-labelledby="snapshot-heading" className="space-y-3">
        <div className="space-y-1">
          <h2
            id="snapshot-heading"
            className="text-xl font-semibold tracking-tight text-brand-navy"
          >
            Operational snapshot
          </h2>
          <p className="text-sm text-text-secondary">
            Figures appear here only after their source data and calculation rules are defined and
            tested.
          </p>
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {SNAPSHOT_CARDS.map((card) => (
            <Card key={card.label}>
              <CardHeader>
                <CardDescription>{card.label}</CardDescription>
                <CardTitle className="text-3xl font-semibold tracking-tight text-brand-navy tabular-nums">
                  —
                </CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-text-muted">
                No data yet · {card.source}
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section aria-labelledby="activity-heading" className="space-y-3">
        <h2 id="activity-heading" className="text-xl font-semibold tracking-tight text-brand-navy">
          Recent activity
        </h2>
        <Card>
          <CardContent>
            <EmptyState
              icon={History}
              title="No activity yet"
              description="Changes to leads, clients, onboarding, tasks, and follow-ups will be recorded here."
            />
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
