import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'

const FOLLOW_UPS: Array<{
  contact: string
  company: string
  purpose: string
  owner: string
  status: string
  tone: StatusTone
}> = [
  {
    contact: 'Avery Synthetic',
    company: 'Northwind Demo LLC',
    purpose: 'Follow-up call',
    owner: 'MB',
    status: 'Due today',
    tone: 'warning',
  },
  {
    contact: 'Jordan Sample',
    company: 'Harbor Demo Books',
    purpose: 'Document reminder',
    owner: 'AK',
    status: 'Overdue',
    tone: 'danger',
  },
  {
    contact: 'Casey Placeholder',
    company: 'Cedar Demo Studio',
    purpose: 'Send proposal',
    owner: 'MB',
    status: 'Upcoming',
    tone: 'neutral',
  },
  {
    contact: 'Morgan Sample',
    company: 'Oakline Demo Services',
    purpose: 'Waiting for response',
    owner: 'AK',
    status: 'Waiting',
    tone: 'info',
  },
]

/** Illustrative follow-up queue showing status, owner and purpose. */
export function FollowUpsPreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Firm Workspace — Follow-ups" className={className}>
      <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
        <div className="flex items-center justify-between gap-2">
          <p className="text-[11px] font-semibold text-brand-navy">Follow-ups</p>
          <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
            Sample queue
          </span>
        </div>

        <div className="rounded-lg border border-border bg-surface-default">
          <ul className="divide-y divide-border">
            {FOLLOW_UPS.map((item) => (
              <li
                key={item.contact}
                className="flex items-center justify-between gap-2 px-2.5 py-2"
              >
                <div className="min-w-0">
                  <p className="truncate text-[10px] font-medium text-text-primary">
                    {item.contact}
                  </p>
                  <p className="truncate text-[9px] text-text-muted">
                    {item.company} · {item.purpose}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <StatusBadge
                    label={item.status}
                    tone={item.tone}
                    className="px-1.5 py-0 text-[9px]"
                  />
                  <span className="flex size-4 items-center justify-center rounded-full bg-brand-blue-tint text-[7px] font-semibold text-brand-blue">
                    {item.owner}
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <p className="text-[9px] leading-snug text-text-muted">
          Follow-ups keep next actions visible and associated with an owner.
        </p>
      </div>
    </ProductPreviewFrame>
  )
}
