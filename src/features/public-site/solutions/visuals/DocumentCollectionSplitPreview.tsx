import { FileText, Upload } from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'

const REQUESTS: Array<{
  document: string
  client: string
  due: string
  status: string
  tone: StatusTone
}> = [
  {
    document: 'Proof of business address',
    client: 'Northwind Demo LLC',
    due: 'Due 18 Dec',
    status: 'Requested',
    tone: 'info',
  },
  {
    document: 'Signed engagement letter',
    client: 'Harbor Demo Bookkeeping',
    due: 'Received 14 Dec',
    status: 'Received',
    tone: 'success',
  },
  {
    document: 'Bank details form',
    client: 'Northwind Demo LLC',
    due: 'Submitted 16 Dec',
    status: 'Submitted',
    tone: 'info',
  },
  {
    document: 'Photo identification',
    client: 'Cedar Demo Studio',
    due: 'Replacement needed',
    status: 'Needs attention',
    tone: 'danger',
  },
  {
    document: 'Prior year tax return',
    client: 'Harbor Demo Bookkeeping',
    due: 'Due 20 Dec',
    status: 'Requested',
    tone: 'info',
  },
]

/** Detailed split-screen illustration: firm request management + client submission experience. */
export function DocumentCollectionSplitPreview({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="grid gap-4 lg:grid-cols-2">
        <ProductPreviewFrame title="Firm Workspace — Document request management">
          <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-brand-navy">Document requests</p>
                <p className="text-[9px] text-text-muted">All clients · Illustrative sample data</p>
              </div>
              <div className="flex items-center gap-1 rounded-full border border-border bg-surface-default p-1 text-[9px] font-medium">
                <span className="rounded-full bg-brand-blue-tint px-2 py-0.5 text-brand-blue">
                  All
                </span>
                <span className="px-2 py-0.5 text-text-secondary">Outstanding</span>
              </div>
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
                        <p className="truncate text-[9px] text-text-muted">
                          {request.client} · {request.due}
                        </p>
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

            <p className="text-[9px] leading-snug text-text-muted">
              Requests stay connected to the client record and their current status.
            </p>
          </div>
        </ProductPreviewFrame>

        <ProductPreviewFrame title="Client Portal — Document submission">
          <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold text-brand-navy">Document submission</p>
                <p className="text-[9px] text-text-muted">Avery Synthetic · Northwind Demo LLC</p>
              </div>
              <StatusBadge label="Requested" tone="info" className="px-1.5 py-0 text-[9px]" />
            </div>

            <div className="rounded-lg border border-border bg-surface-default p-2.5">
              <p className="text-[10px] font-medium text-text-primary">Proof of business address</p>
              <p className="mt-0.5 text-[9px] leading-snug text-text-secondary">
                Upload a recent document showing your business address.
              </p>
              <div className="mt-2 flex flex-col items-center justify-center gap-1 rounded-md border border-dashed border-border-strong bg-surface-canvas px-3 py-4 text-center">
                <span className="flex size-7 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                  <Upload className="size-3.5" aria-hidden="true" />
                </span>
                <p className="text-[9px] font-medium text-text-primary">
                  Drag files here or browse
                </p>
                <p className="text-[9px] text-text-muted">
                  Accepted file types and size limits are set by your firm.
                </p>
              </div>
              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[9px] text-text-muted">
                  <span className="font-medium text-brand-navy">Requested</span>
                  <span aria-hidden="true">→</span>
                  <span>Submitted</span>
                  <span aria-hidden="true">→</span>
                  <span>Received</span>
                </div>
                <span className="rounded bg-brand-blue px-2 py-0.5 text-[9px] font-medium text-white">
                  Submit document
                </span>
              </div>
            </div>

            <p className="text-[9px] leading-snug text-text-muted">
              Only requests shared by Northwind Demo Accounting appear in the Client Portal.
            </p>
          </div>
        </ProductPreviewFrame>
      </div>
    </div>
  )
}
