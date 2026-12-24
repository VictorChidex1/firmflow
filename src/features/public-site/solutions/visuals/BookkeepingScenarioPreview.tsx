import { Upload } from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'

const CLIENT_REQUESTS: Array<{
  client: string
  initials: string
  request: string
  status: string
  tone: StatusTone
}> = [
  {
    client: 'Northwind Demo LLC',
    initials: 'ND',
    request: 'Bank statements — November',
    status: 'Requested',
    tone: 'info',
  },
  {
    client: 'Harbor Demo Bookkeeping',
    initials: 'HD',
    request: 'Receipts — July bundle',
    status: 'Needs attention',
    tone: 'danger',
  },
  {
    client: 'Cedar Demo Studio',
    initials: 'CD',
    request: 'Transaction records — Q4',
    status: 'Received',
    tone: 'success',
  },
  {
    client: 'Blue Harbor Demo',
    initials: 'BH',
    request: 'Monthly reconciliation documents',
    status: 'Requested',
    tone: 'info',
  },
]

/** Illustrative bookkeeping-firm scenario: firm request queue + client portal submission. */
export function BookkeepingScenarioPreview({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="space-y-4">
        <ProductPreviewFrame title="Firm Workspace — Bookkeeping clients">
          <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-brand-navy">Client requests</p>
                <p className="text-[9px] text-text-muted">
                  Sample bookkeeping firm · Monthly records
                </p>
              </div>
              <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
                Sample firm
              </span>
            </div>

            <div className="rounded-lg border border-border bg-surface-default">
              <ul className="divide-y divide-border">
                {CLIENT_REQUESTS.map((row) => (
                  <li
                    key={row.client}
                    className="flex items-center justify-between gap-2 px-2.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-[8px] font-semibold text-brand-blue">
                        {row.initials}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-primary">
                          {row.client}
                        </p>
                        <p className="truncate text-[9px] text-text-muted">{row.request}</p>
                      </div>
                    </div>
                    <StatusBadge
                      label={row.status}
                      tone={row.tone}
                      className="shrink-0 px-1.5 py-0 text-[9px]"
                    />
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </ProductPreviewFrame>

        <ProductPreviewFrame
          title="Client Portal — Submit requested records"
          className="sm:ml-auto sm:w-[88%] sm:shadow-lg"
        >
          <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[10px] font-semibold text-brand-navy">Harbor Demo Books</p>
                <p className="text-[9px] text-text-muted">Welcome, Jordan · Client Portal</p>
              </div>
              <StatusBadge
                label="Needs attention"
                tone="danger"
                className="px-1.5 py-0 text-[9px]"
              />
            </div>
            <div className="rounded-lg border border-border bg-surface-default p-2.5">
              <p className="text-[10px] font-medium text-text-primary">Receipts — July bundle</p>
              <p className="mt-0.5 text-[9px] leading-snug text-text-secondary">
                Please upload a clearer copy of the receipt bundle for your firm to review.
              </p>
              <div className="mt-2 flex items-center gap-2 rounded-md border border-dashed border-border-strong bg-surface-canvas px-2 py-2">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                  <Upload className="size-3" aria-hidden="true" />
                </span>
                <span className="text-[9px] text-text-secondary">Choose a replacement file</span>
              </div>
              <span className="mt-2 inline-flex rounded bg-brand-blue px-2 py-0.5 text-[9px] font-medium text-white">
                Submit records
              </span>
            </div>
          </div>
        </ProductPreviewFrame>
      </div>
    </div>
  )
}
