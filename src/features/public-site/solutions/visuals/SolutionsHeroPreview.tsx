import { FileText, Upload } from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'
import { ProgressBar } from '../../shared/ProgressBar'

const PIPELINE = [
  { stage: 'New', count: 5, share: 100 },
  { stage: 'Contacted', count: 3, share: 60 },
  { stage: 'Discovery', count: 2, share: 40 },
  { stage: 'Proposal', count: 2, share: 40 },
]

const ONBOARDING = [
  { client: 'Northwind Demo LLC', progress: 50, summary: '2 of 4 steps' },
  { client: 'Harbor Demo Bookkeeping', progress: 33, summary: '1 of 3 steps' },
]

const REQUESTS: Array<{ document: string; client: string; status: string; tone: StatusTone }> = [
  {
    document: 'Proof of business address',
    client: 'Northwind Demo LLC',
    status: 'Requested',
    tone: 'info',
  },
  {
    document: 'Signed engagement letter',
    client: 'Harbor Demo Bookkeeping',
    status: 'Received',
    tone: 'success',
  },
  {
    document: 'Bank details form',
    client: 'Northwind Demo LLC',
    status: 'Submitted',
    tone: 'info',
  },
  {
    document: 'Photo identification',
    client: 'Cedar Demo Studio',
    status: 'Needs attention',
    tone: 'danger',
  },
]

/** Illustrative operational hero composition: firm overview + connected client portal request. */
export function SolutionsHeroPreview({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="space-y-4">
        <ProductPreviewFrame title="Firm Workspace — Operational overview">
          <div className="space-y-3 bg-surface-canvas p-3 text-left sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-brand-navy">Good morning, Morgan</p>
                <p className="text-[9px] text-text-muted">
                  Northwind Demo Advisory · Illustrative sample data
                </p>
              </div>
              <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
                Firm Workspace
              </span>
            </div>

            <div className="grid gap-2 sm:grid-cols-2">
              <div className="space-y-2">
                <div className="rounded-lg border border-border bg-surface-default p-2.5">
                  <p className="mb-2 text-[10px] font-semibold text-brand-navy">Lead pipeline</p>
                  <ul className="space-y-1.5">
                    {PIPELINE.map((item) => (
                      <li key={item.stage} className="flex items-center gap-2 text-[9px]">
                        <span className="w-14 shrink-0 text-text-secondary">{item.stage}</span>
                        <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                          <span
                            className="block h-full rounded-full bg-brand-blue"
                            style={{ width: `${item.share}%` }}
                          />
                        </span>
                        <span className="w-4 shrink-0 text-right font-medium text-brand-navy tabular-nums">
                          {item.count}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-lg border border-border bg-surface-default p-2.5">
                  <p className="mb-2 text-[10px] font-semibold text-brand-navy">
                    Client onboarding
                  </p>
                  <ul className="space-y-2">
                    {ONBOARDING.map((item) => (
                      <li key={item.client} className="space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[9px]">
                          <span className="truncate font-medium text-text-primary">
                            {item.client}
                          </span>
                          <span className="shrink-0 text-text-muted tabular-nums">
                            {item.summary}
                          </span>
                        </div>
                        <ProgressBar value={item.progress} />
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-lg border border-border bg-surface-default p-2.5">
                <p className="mb-2 text-[10px] font-semibold text-brand-navy">Document requests</p>
                <ul className="divide-y divide-border">
                  {REQUESTS.map((request) => (
                    <li
                      key={request.document}
                      className="flex items-center justify-between gap-2 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-primary">
                          {request.document}
                        </p>
                        <p className="truncate text-[9px] text-text-muted">{request.client}</p>
                      </div>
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
        </ProductPreviewFrame>

        <ProductPreviewFrame
          title="Client Portal — Requested document"
          className="relative z-10 sm:ml-auto sm:w-[86%] sm:shadow-lg"
        >
          <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[10px] font-semibold text-brand-navy">Northwind Demo Accounting</p>
              <span className="rounded-full border border-brand-blue-border bg-brand-blue-tint px-2 py-0.5 text-[9px] font-medium text-brand-blue">
                Client Portal
              </span>
            </div>
            <div className="rounded-lg border border-border bg-surface-default p-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-1.5">
                  <FileText
                    className="mt-0.5 size-3.5 shrink-0 text-brand-blue"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-medium text-text-primary">
                      Proof of business address
                    </p>
                    <p className="truncate text-[9px] text-text-muted">
                      Requested by Northwind Demo Accounting
                    </p>
                  </div>
                </div>
                <StatusBadge
                  label="Requested"
                  tone="info"
                  className="shrink-0 px-1.5 py-0 text-[9px]"
                />
              </div>
              <span className="mt-2 inline-flex items-center gap-1 rounded bg-brand-blue px-2 py-0.5 text-[9px] font-medium text-white">
                <Upload className="size-2.5" aria-hidden="true" />
                Upload file
              </span>
            </div>
          </div>
        </ProductPreviewFrame>
      </div>
    </div>
  )
}
