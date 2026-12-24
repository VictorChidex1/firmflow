import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'

const OVERVIEW = [
  { label: 'Due today', value: '3' },
  { label: 'Upcoming', value: '4' },
  { label: 'Overdue', value: '1' },
]

const TASKS: Array<{
  title: string
  client: string
  owner: string
  status: string
  tone: StatusTone
}> = [
  {
    title: 'Prepare onboarding checklist',
    client: 'Northwind Demo LLC',
    owner: 'Morgan (MB)',
    status: 'In progress',
    tone: 'info',
  },
  {
    title: 'Review engagement letter',
    client: 'Harbor Demo Bookkeeping',
    owner: 'Alex (AK)',
    status: 'Due today',
    tone: 'warning',
  },
  {
    title: 'Collect proof of address',
    client: 'Northwind Demo LLC',
    owner: 'Morgan (MB)',
    status: 'Overdue',
    tone: 'danger',
  },
  {
    title: 'Send welcome pack',
    client: 'Cedar Demo Studio',
    owner: 'Jamie (JS)',
    status: 'Open',
    tone: 'neutral',
  },
]

const ACTIVITIES: Array<{
  activity: string
  contact: string
  when: string
  owner: string
  status: string
  tone: StatusTone
}> = [
  {
    activity: 'Follow-up call',
    contact: 'Avery Synthetic · Northwind Demo LLC',
    when: 'Due today',
    owner: 'MB',
    status: 'Due today',
    tone: 'warning',
  },
  {
    activity: 'Document reminder',
    contact: 'Jordan Sample · Harbor Demo Bookkeeping',
    when: 'Tomorrow',
    owner: 'AK',
    status: 'Upcoming',
    tone: 'neutral',
  },
  {
    activity: 'Onboarding review',
    contact: 'Northwind Demo LLC',
    when: '18 Dec',
    owner: 'MB',
    status: 'Upcoming',
    tone: 'neutral',
  },
]

const FOLLOW_UPS: Array<{ contact: string; status: string; tone: StatusTone }> = [
  { contact: 'Avery Synthetic · Northwind Demo LLC', status: 'Due today', tone: 'warning' },
  { contact: 'Morgan Sample · Oakline Demo Services', status: 'Waiting', tone: 'info' },
]

/** Illustrative team operations dashboard — responsibilities, tasks, activities and follow-ups. */
export function TeamOperationsPreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Firm Workspace — Team operations" className={className}>
      <div className="space-y-3 bg-surface-canvas p-3 text-left sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-brand-navy">Team operations</p>
            <p className="text-[9px] text-text-muted">Northwind Demo Advisory · Sample data</p>
          </div>
          <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
            Task overview
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {OVERVIEW.map((item) => (
            <div
              key={item.label}
              className="rounded-lg border border-border bg-surface-default p-2.5"
            >
              <p className="text-[9px] text-text-muted">{item.label}</p>
              <p className="text-base font-semibold text-brand-navy tabular-nums">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface-default p-2.5">
            <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">Tasks</p>
            <ul className="divide-y divide-border">
              {TASKS.map((task) => (
                <li key={task.title} className="py-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-[10px] font-medium text-text-primary">
                        {task.title}
                      </p>
                      <p className="truncate text-[9px] text-text-muted">
                        {task.client} · {task.owner}
                      </p>
                    </div>
                    <StatusBadge
                      label={task.status}
                      tone={task.tone}
                      className="shrink-0 px-1.5 py-0 text-[9px]"
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div className="space-y-3">
            <div className="rounded-lg border border-border bg-surface-default p-2.5">
              <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">
                Upcoming activities
              </p>
              <ul className="divide-y divide-border">
                {ACTIVITIES.map((item) => (
                  <li key={`${item.activity}-${item.contact}`} className="py-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-primary">
                          {item.activity}
                        </p>
                        <p className="truncate text-[9px] text-text-muted">{item.contact}</p>
                        <p className="text-[9px] text-text-muted">{item.when}</p>
                      </div>
                      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-[7px] font-semibold text-brand-blue">
                        {item.owner}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-lg border border-border bg-surface-default p-2.5">
              <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">
                Outstanding follow-ups
              </p>
              <ul className="divide-y divide-border">
                {FOLLOW_UPS.map((item) => (
                  <li key={item.contact} className="flex items-center justify-between gap-2 py-1.5">
                    <p className="truncate text-[10px] font-medium text-text-primary">
                      {item.contact}
                    </p>
                    <StatusBadge
                      label={item.status}
                      tone={item.tone}
                      className="shrink-0 px-1.5 py-0 text-[9px]"
                    />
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
