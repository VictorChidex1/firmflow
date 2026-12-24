import { CircleCheck, Clock } from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'
import { ProgressBar } from '../../shared/ProgressBar'

const STEPS: Array<{
  title: string
  meta: string
  status: string
  tone: StatusTone
  done?: boolean
}> = [
  {
    title: 'Engagement letter signed',
    meta: 'Owner: Morgan · Completed',
    status: 'Completed',
    tone: 'success',
    done: true,
  },
  {
    title: 'Business details confirmed',
    meta: 'Owner: Morgan · Completed',
    status: 'Completed',
    tone: 'success',
    done: true,
  },
  {
    title: 'Collect proof of address',
    meta: 'Owner: Alex · Due tomorrow',
    status: 'In progress',
    tone: 'info',
  },
  {
    title: 'Payroll setup review',
    meta: 'Owner: Morgan · Shared with client',
    status: 'Not started',
    tone: 'neutral',
  },
]

/** Realistic illustrative onboarding record for a sample client. */
export function OnboardingWorkflowPreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Firm Workspace — Client onboarding" className={className}>
      <div className="space-y-3 bg-surface-canvas p-3 text-left sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-brand-navy">Northwind Demo LLC</p>
            <p className="text-[9px] text-text-muted">Client onboarding · Started 12 Dec</p>
          </div>
          <StatusBadge label="In progress" tone="info" />
        </div>

        <div className="rounded-lg border border-border bg-surface-default p-3">
          <div className="mb-2 flex items-center justify-between gap-2 text-[10px]">
            <span className="font-medium text-brand-navy">Onboarding progress</span>
            <span className="text-text-muted tabular-nums">2 of 4 steps complete</span>
          </div>
          <ProgressBar value={50} />
        </div>

        <div className="rounded-lg border border-border bg-surface-default">
          <ul className="divide-y divide-border">
            {STEPS.map((step) => (
              <li key={step.title} className="flex items-center justify-between gap-2 px-3 py-2">
                <div className="flex min-w-0 items-center gap-2">
                  {step.done ? (
                    <CircleCheck
                      className="size-3.5 shrink-0 text-state-success"
                      aria-hidden="true"
                    />
                  ) : (
                    <Clock className="size-3.5 shrink-0 text-text-muted" aria-hidden="true" />
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-medium text-text-primary">
                      {step.title}
                    </p>
                    <p className="truncate text-[9px] text-text-muted">{step.meta}</p>
                  </div>
                </div>
                <StatusBadge
                  label={step.status}
                  tone={step.tone}
                  className="shrink-0 px-1.5 py-0 text-[9px]"
                />
              </li>
            ))}
          </ul>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-default px-3 py-2 text-[9px]">
          <span className="text-text-secondary">
            Client portal access: <span className="font-medium text-brand-navy">Invited</span>
          </span>
          <span className="text-text-muted">
            Shared steps and requests are visible to the client.
          </span>
        </div>
      </div>
    </ProductPreviewFrame>
  )
}
