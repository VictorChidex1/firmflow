import { CircleCheck, Clock, FileText, FolderOpen, Upload } from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'
import { ProgressBar } from '../../shared/ProgressBar'

const TABS = ['Home', 'Onboarding', 'Requests', 'Documents', 'Tasks']

const STEPS: Array<{ title: string; status: string; tone: StatusTone; done?: boolean }> = [
  { title: 'Signed engagement letter', status: 'Complete', tone: 'success', done: true },
  { title: 'Business details submitted', status: 'Complete', tone: 'success', done: true },
  { title: 'Proof of business address', status: 'Action needed', tone: 'warning' },
  { title: 'Payroll setup details', status: 'Not started', tone: 'neutral' },
]

const REQUESTS: Array<{
  document: string
  note: string
  status: string
  tone: StatusTone
  action?: string
}> = [
  {
    document: 'Proof of business address',
    note: 'Requested by Northwind Demo Accounting',
    status: 'Requested',
    tone: 'info',
    action: 'Upload file',
  },
  {
    document: 'Signed engagement letter',
    note: 'Received by your firm',
    status: 'Received',
    tone: 'success',
  },
  {
    document: 'Bank details form',
    note: 'Please upload a clearer copy',
    status: 'Needs attention',
    tone: 'danger',
    action: 'Replace file',
  },
]

/** Detailed illustrative Client Portal home — synthetic data only, visually distinct from the firm workspace. */
export function ClientPortalDashboardPreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Client Portal — Home" className={className}>
      <div className="bg-surface-canvas text-left">
        <div className="flex items-center justify-between gap-2 border-b border-border bg-surface-default px-3 py-2">
          <div className="flex items-center gap-2">
            <span className="flex size-5 items-center justify-center rounded bg-brand-blue text-[9px] font-bold text-white">
              FF
            </span>
            <span className="text-[11px] font-semibold text-brand-navy">Client Portal</span>
          </div>
          <div className="hidden items-center gap-3 text-[9px] font-medium text-text-secondary md:flex">
            {TABS.map((tab) => (
              <span
                key={tab}
                className={
                  tab === 'Home'
                    ? 'rounded-full bg-brand-blue-tint px-2 py-0.5 text-brand-blue'
                    : ''
                }
              >
                {tab}
              </span>
            ))}
          </div>
          <span className="flex size-6 items-center justify-center rounded-full bg-brand-blue-tint text-[9px] font-semibold text-brand-blue">
            AS
          </span>
        </div>

        <div className="space-y-3 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold tracking-tight text-brand-navy">
                Welcome back, Avery
              </p>
              <p className="text-[10px] text-text-secondary">
                Here is what Northwind Demo Accounting needs from you.
              </p>
            </div>
            <span className="rounded-full border border-brand-blue-border bg-brand-blue-tint px-2 py-0.5 text-[9px] font-medium whitespace-nowrap text-brand-blue">
              Northwind Demo Accounting
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-brand-blue-border bg-brand-blue-tint px-3 py-2">
            <span className="rounded bg-brand-blue px-1.5 py-0.5 text-[8px] font-semibold tracking-wide text-white uppercase">
              Next step
            </span>
            <p className="text-[10px] font-medium text-brand-navy">
              Upload proof of business address to continue your onboarding.
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-lg border border-border bg-surface-default p-3">
              <div className="mb-2 flex items-center justify-between gap-2">
                <p className="text-[10px] font-semibold text-brand-navy">Onboarding progress</p>
                <span className="text-[9px] text-text-muted tabular-nums">
                  3 of 5 steps complete
                </span>
              </div>
              <ProgressBar value={60} className="mb-3" />
              <ul className="space-y-1.5">
                {STEPS.map((step) => (
                  <li key={step.title} className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-1.5">
                      {step.done ? (
                        <CircleCheck
                          className="size-3 shrink-0 text-state-success"
                          aria-hidden="true"
                        />
                      ) : (
                        <Clock className="size-3 shrink-0 text-text-muted" aria-hidden="true" />
                      )}
                      <span className="truncate text-[10px] text-text-primary">{step.title}</span>
                    </span>
                    <StatusBadge
                      label={step.status}
                      tone={step.tone}
                      className="shrink-0 px-1.5 py-0 text-[9px]"
                    />
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-surface-default p-3">
              <p className="mb-2 text-[10px] font-semibold text-brand-navy">Document requests</p>
              <ul className="space-y-2">
                {REQUESTS.map((request) => (
                  <li
                    key={request.document}
                    className="rounded-md border border-border bg-surface-canvas px-2 py-1.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-start gap-1.5">
                        <FileText
                          className="mt-0.5 size-3 shrink-0 text-brand-blue"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[10px] font-medium text-text-primary">
                            {request.document}
                          </p>
                          <p className="truncate text-[9px] text-text-muted">{request.note}</p>
                        </div>
                      </div>
                      <StatusBadge
                        label={request.status}
                        tone={request.tone}
                        className="shrink-0 px-1.5 py-0 text-[9px]"
                      />
                    </div>
                    {request.action ? (
                      <span className="mt-1.5 inline-flex items-center gap-1 rounded bg-brand-blue px-1.5 py-0.5 text-[9px] font-medium text-white">
                        <Upload className="size-2.5" aria-hidden="true" />
                        {request.action}
                      </span>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <p className="flex items-start gap-1.5 text-[9px] leading-snug text-text-muted">
            <FolderOpen className="mt-px size-3 shrink-0" aria-hidden="true" />
            Only items your firm shares with you appear in the Client Portal.
          </p>
        </div>
      </div>
    </ProductPreviewFrame>
  )
}
