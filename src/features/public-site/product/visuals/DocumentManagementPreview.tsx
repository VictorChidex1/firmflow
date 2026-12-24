import { FileText, Upload } from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'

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
  {
    document: 'Prior year tax return',
    client: 'Harbor Demo Bookkeeping',
    status: 'Requested',
    tone: 'info',
  },
]

/** Split illustrative visual: firm document-request management + client upload experience. */
export function DocumentManagementPreview({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="grid gap-4 lg:grid-cols-2">
        <ProductPreviewFrame title="Firm Workspace — Document requests">
          <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-semibold text-brand-navy">Document requests</p>
              <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
                All clients
              </span>
            </div>
            <div className="rounded-lg border border-border bg-surface-default">
              <ul className="divide-y divide-border">
                {REQUESTS.map((request) => (
                  <li
                    key={request.document}
                    className="flex items-center justify-between gap-2 px-2.5 py-2"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <FileText className="size-3.5 shrink-0 text-brand-blue" aria-hidden="true" />
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-primary">
                          {request.document}
                        </p>
                        <p className="truncate text-[9px] text-text-muted">{request.client}</p>
                      </div>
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
        </ProductPreviewFrame>

        <ProductPreviewFrame title="Client Portal — Document upload">
          <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
            <div>
              <p className="text-[11px] font-semibold text-brand-navy">Upload requested document</p>
              <p className="text-[9px] text-text-muted">
                Proof of business address · Northwind Demo Accounting
              </p>
            </div>

            <div className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border-strong bg-surface-default px-3 py-6 text-center">
              <span className="flex size-8 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                <Upload className="size-4" aria-hidden="true" />
              </span>
              <p className="text-[10px] font-medium text-text-primary">
                Drag a file here or browse
              </p>
              <p className="text-[9px] text-text-muted">
                Accepted file types and size limits are set by your firm.
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-surface-default px-3 py-2">
              <div className="flex items-center gap-1.5 text-[9px] text-text-muted">
                <span>Requested</span>
                <span aria-hidden="true">→</span>
                <span className="font-medium text-brand-navy">Submitted</span>
                <span aria-hidden="true">→</span>
                <span>Received</span>
              </div>
              <span className="rounded bg-brand-blue px-2 py-0.5 text-[9px] font-medium text-white">
                Submit document
              </span>
            </div>
          </div>
        </ProductPreviewFrame>
      </div>
    </div>
  )
}
