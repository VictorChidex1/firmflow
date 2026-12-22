import { Check, FileText, FolderOpen, Upload } from 'lucide-react'

import { StatusBadge } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../shared/ProductPreviewFrame'

/** Illustrative Client Portal preview — synthetic data, not live app data. */
export function ClientPortalPreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Client Portal" className={className}>
      <div className="bg-surface-canvas p-4 text-left">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div>
            <p className="text-[10px] text-text-muted">Client Portal · Sample client</p>
            <p className="text-sm font-semibold text-brand-navy">Welcome, Avery Synthetic</p>
          </div>
          <span className="shrink-0 rounded-full border border-brand-blue-border bg-brand-blue-tint px-2 py-0.5 text-[9px] font-medium whitespace-nowrap text-brand-blue">
            Northwind Demo LLC
          </span>
        </div>

        <div className="mb-3 rounded-lg border border-border bg-surface-default p-3">
          <div className="mb-2 flex items-center justify-between text-[10px]">
            <span className="font-medium text-brand-navy">Onboarding progress</span>
            <span className="text-text-muted tabular-nums">2 of 4 steps complete</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle">
            <div className="h-full w-1/2 rounded-full bg-brand-blue" />
          </div>
        </div>

        <div className="rounded-lg border border-border bg-surface-default p-3">
          <p className="mb-2 text-[10px] font-semibold text-brand-navy">Document requests</p>
          <ul className="space-y-2">
            <li className="flex items-center justify-between gap-2 rounded-md border border-border px-2 py-1.5">
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="size-3.5 shrink-0 text-brand-blue" aria-hidden="true" />
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-medium text-text-primary">
                    Proof of business address
                  </p>
                  <p className="text-[9px] text-text-muted">Requested by your firm</p>
                </div>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-brand-blue px-1.5 py-0.5 text-[9px] font-medium text-white">
                <Upload className="size-2.5" aria-hidden="true" />
                Upload
              </span>
            </li>
            <li className="flex items-center justify-between gap-2 px-2 py-1">
              <div className="flex min-w-0 items-center gap-2">
                <Check className="size-3.5 shrink-0 text-state-success" aria-hidden="true" />
                <p className="truncate text-[10px] font-medium text-text-primary">
                  Signed engagement letter
                </p>
              </div>
              <StatusBadge label="Accepted" tone="success" className="px-1.5 py-0 text-[9px]" />
            </li>
          </ul>
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-[9px] leading-snug text-text-muted">
          <FolderOpen className="mt-px size-3 shrink-0" aria-hidden="true" />
          Only items your firm shares with you appear in the Client Portal.
        </p>
      </div>
    </ProductPreviewFrame>
  )
}
