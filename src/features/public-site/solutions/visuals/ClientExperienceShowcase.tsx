import { CircleCheck, Clock, FileText, Upload } from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'
import { ProgressBar } from '../../shared/ProgressBar'

const STEPS: Array<{
  title: string
  status: string
  tone: StatusTone
  done?: boolean
  current?: boolean
}> = [
  { title: 'Engagement letter signed', status: 'Complete', tone: 'success', done: true },
  { title: 'Business details confirmed', status: 'Complete', tone: 'success', done: true },
  { title: 'Proof of business address', status: 'Action needed', tone: 'warning', current: true },
  { title: 'Payroll setup details', status: 'Not started', tone: 'neutral' },
]

const REQUESTS: Array<{ document: string; status: string; tone: StatusTone }> = [
  { document: 'Signed engagement letter', status: 'Received', tone: 'success' },
  { document: 'Bank details form', status: 'Needs attention', tone: 'danger' },
]

/**
 * Client-experience showcase — a welcoming Client Portal with a guided onboarding
 * checklist and one clear next step (distinct composition from the Product page preview).
 */
export function ClientExperienceShowcase({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Client Portal — Welcome" className={className}>
      <div className="space-y-3 bg-surface-canvas p-3 text-left sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex size-6 items-center justify-center rounded bg-brand-blue text-[9px] font-bold text-white">
              FF
            </span>
            <div>
              <p className="text-[10px] font-semibold text-brand-navy">Northwind Demo Accounting</p>
              <p className="text-[9px] text-text-muted">Client Portal</p>
            </div>
          </div>
          <span className="flex size-6 items-center justify-center rounded-full bg-brand-blue-tint text-[9px] font-semibold text-brand-blue">
            AS
          </span>
        </div>

        <div>
          <p className="text-sm font-bold tracking-tight text-brand-navy">Welcome, Avery</p>
          <p className="text-[10px] text-text-secondary">
            Here is what Northwind Demo Accounting needs from you.
          </p>
        </div>

        <div className="rounded-lg border border-border bg-surface-default p-3">
          <div className="mb-2 flex items-center justify-between gap-2 text-[10px]">
            <span className="font-medium text-brand-navy">Onboarding progress</span>
            <span className="text-text-muted tabular-nums">3 of 5 steps complete</span>
          </div>
          <ProgressBar value={60} />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface-default p-3">
            <p className="mb-2 text-[10px] font-semibold text-brand-navy">Your onboarding steps</p>
            <ul className="space-y-2">
              {STEPS.map((step) => (
                <li
                  key={step.title}
                  className={`flex items-start justify-between gap-2 rounded-md px-1.5 py-1 ${
                    step.current ? 'bg-brand-blue-tint' : ''
                  }`}
                >
                  <div className="flex min-w-0 items-start gap-1.5">
                    {step.done ? (
                      <CircleCheck
                        className="mt-0.5 size-3 shrink-0 text-state-success"
                        aria-hidden="true"
                      />
                    ) : (
                      <Clock
                        className="mt-0.5 size-3 shrink-0 text-text-muted"
                        aria-hidden="true"
                      />
                    )}
                    <span className="text-[10px] leading-snug text-text-primary">{step.title}</span>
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

          <div className="space-y-3">
            <div className="rounded-lg border border-brand-blue-border bg-surface-default p-3">
              <p className="text-[9px] font-semibold tracking-wide text-brand-blue uppercase">
                Next step
              </p>
              <p className="mt-1 text-[10px] font-medium text-text-primary">
                Upload proof of business address
              </p>
              <p className="text-[9px] text-text-muted">Requested by Northwind Demo Accounting</p>
              <div className="mt-2 flex items-center gap-2 rounded-md border border-dashed border-border-strong bg-surface-canvas px-2 py-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                  <Upload className="size-3" aria-hidden="true" />
                </span>
                <span className="text-[9px] text-text-secondary">Choose a file</span>
              </div>
              <span className="mt-2 inline-flex rounded bg-brand-blue px-2 py-0.5 text-[9px] font-medium text-white">
                Submit document
              </span>
            </div>

            <div className="rounded-lg border border-border bg-surface-default p-3">
              <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">Document requests</p>
              <ul className="divide-y divide-border">
                {REQUESTS.map((request) => (
                  <li
                    key={request.document}
                    className="flex items-center justify-between gap-2 py-1.5"
                  >
                    <span className="flex min-w-0 items-center gap-1.5">
                      <FileText className="size-3 shrink-0 text-brand-blue" aria-hidden="true" />
                      <span className="truncate text-[10px] text-text-primary">
                        {request.document}
                      </span>
                    </span>
                    <StatusBadge
                      label={request.status}
                      tone={request.tone}
                      className="shrink-0 px-1.5 py-0 text-[9px]"
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>

        <p className="text-[9px] text-text-muted">
          Need help? Contact Northwind Demo Accounting through the details they shared with you.
        </p>
      </div>
    </ProductPreviewFrame>
  )
}
