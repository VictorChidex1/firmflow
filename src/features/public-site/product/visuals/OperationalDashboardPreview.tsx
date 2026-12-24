import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'

const SUMMARY = [
  { label: 'Active clients', value: '24' },
  { label: 'Onboarding in progress', value: '4' },
  { label: 'Open document requests', value: '6' },
  { label: 'Tasks due or overdue', value: '5' },
]

const PIPELINE = [
  { stage: 'New', count: 5, share: 100 },
  { stage: 'Contacted', count: 3, share: 60 },
  { stage: 'Discovery', count: 2, share: 40 },
  { stage: 'Proposal', count: 2, share: 40 },
]

const OUTSTANDING: Array<{ item: string; client: string; status: string; tone: StatusTone }> = [
  {
    item: 'Onboarding step blocked',
    client: 'Northwind Demo LLC',
    status: 'Blocked',
    tone: 'danger',
  },
  { item: 'Document request open', client: 'Cedar Demo Studio', status: 'Requested', tone: 'info' },
  {
    item: 'Follow-up due today',
    client: 'Harbor Demo Bookkeeping',
    status: 'Due today',
    tone: 'warning',
  },
  { item: 'Task assigned', client: 'Northwind Demo LLC', status: 'Open', tone: 'neutral' },
]

const ACTIVITY = [
  'Avery Synthetic completed a follow-up · 12 min ago',
  'Northwind Demo LLC onboarding step completed · 1 hr ago',
  'Jordan Sample submitted a document request · 2 hrs ago',
  'Task assigned to Morgan · Yesterday',
]

const WORKLOAD = [
  { member: 'Morgan (MB)', count: 4, share: 100 },
  { member: 'Alex (AK)', count: 3, share: 75 },
  { member: 'Jamie (JS)', count: 2, share: 50 },
]

/** Illustrative firm-scoped operational summary — all values are sample data. */
export function OperationalDashboardPreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Firm Workspace — Operational overview" className={className}>
      <div className="space-y-3 bg-surface-canvas p-3 text-left sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-brand-navy">Firm overview</p>
            <p className="text-[9px] text-text-muted">
              Northwind Demo Advisory · Illustrative sample figures
            </p>
          </div>
          <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
            All time · Sample data
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SUMMARY.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border bg-surface-default p-2.5"
            >
              <p className="text-[9px] leading-snug text-text-muted">{item.label}</p>
              <p className="mt-1 text-lg font-semibold text-brand-navy tabular-nums">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-surface-default p-3">
              <p className="mb-2 text-[10px] font-semibold text-brand-navy">Leads by stage</p>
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

            <div className="rounded-lg border border-border bg-surface-default p-3">
              <p className="mb-2 text-[10px] font-semibold text-brand-navy">Team workload</p>
              <ul className="space-y-2">
                {WORKLOAD.map((member) => (
                  <li key={member.member} className="flex items-center gap-2 text-[9px]">
                    <span className="w-20 shrink-0 truncate text-text-secondary">
                      {member.member}
                    </span>
                    <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-subtle">
                      <span
                        className="block h-full rounded-full bg-brand-blue"
                        style={{ width: `${member.share}%` }}
                      />
                    </span>
                    <span className="w-4 shrink-0 text-right font-medium text-brand-navy tabular-nums">
                      {member.count}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-surface-default p-3">
              <p className="mb-2 text-[10px] font-semibold text-brand-navy">Outstanding work</p>
              <ul className="divide-y divide-border">
                {OUTSTANDING.map((row) => (
                  <li key={row.item} className="flex items-center justify-between gap-2 py-1.5">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-medium text-text-primary">
                        {row.item}
                      </p>
                      <p className="truncate text-[9px] text-text-muted">{row.client}</p>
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

            <div className="rounded-lg border border-border bg-surface-default p-3">
              <p className="mb-2 text-[10px] font-semibold text-brand-navy">Recent activity</p>
              <ul className="space-y-1.5">
                {ACTIVITY.map((entry) => (
                  <li
                    key={entry}
                    className="flex items-start gap-1.5 text-[9px] leading-snug text-text-secondary"
                  >
                    <span
                      aria-hidden="true"
                      className="mt-1 size-1.5 shrink-0 rounded-full bg-brand-blue"
                    />
                    {entry}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </ProductPreviewFrame>
  )
}
