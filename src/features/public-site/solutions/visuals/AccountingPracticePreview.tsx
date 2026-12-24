import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'
import { ProgressBar } from '../../shared/ProgressBar'

const PIPELINE = [
  { stage: 'New', count: 5, share: 100 },
  { stage: 'Contacted', count: 3, share: 60 },
  { stage: 'Discovery', count: 2, share: 40 },
  { stage: 'Proposal', count: 2, share: 40 },
]

const CLIENTS: Array<{ name: string; status: string; tone: StatusTone }> = [
  { name: 'Northwind Demo LLC', status: 'Onboarding', tone: 'info' },
  { name: 'Harbor Demo Bookkeeping', status: 'Active', tone: 'success' },
  { name: 'Cedar Demo Studio', status: 'Active', tone: 'success' },
]

const ONBOARDING = [
  { client: 'Northwind Demo LLC', progress: 50, summary: '2 of 4 steps' },
  { client: 'Cedar Demo Studio', progress: 33, summary: '1 of 3 steps' },
]

const TASKS = [
  {
    title: 'Prepare engagement letter',
    client: 'Northwind Demo LLC',
    owner: 'MB',
    due: 'Due today',
  },
  {
    title: 'Review prior-year file',
    client: 'Harbor Demo Bookkeeping',
    owner: 'AK',
    due: 'Tomorrow',
  },
  { title: 'Send document reminder', client: 'Cedar Demo Studio', owner: 'MB', due: 'Due today' },
]

/** Illustrative accounting-practice operations showcase (4 connected panels). */
export function AccountingPracticePreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Firm Workspace — Accounting practice" className={className}>
      <div className="space-y-3 bg-surface-canvas p-3 text-left sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="text-[11px] font-semibold text-brand-navy">Firm overview</p>
            <p className="text-[9px] text-text-muted">
              Sample accounting practice · Illustrative data
            </p>
          </div>
          <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
            Firm Workspace
          </span>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <div className="rounded-lg border border-border bg-surface-default p-2.5">
            <p className="mb-2 text-[10px] font-semibold text-brand-navy">Prospect pipeline</p>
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
            <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">Client records</p>
            <ul className="divide-y divide-border">
              {CLIENTS.map((client) => (
                <li key={client.name} className="flex items-center justify-between gap-2 py-1.5">
                  <p className="truncate text-[10px] font-medium text-text-primary">
                    {client.name}
                  </p>
                  <StatusBadge
                    label={client.status}
                    tone={client.tone}
                    className="shrink-0 px-1.5 py-0 text-[9px]"
                  />
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-border bg-surface-default p-2.5">
            <p className="mb-2 text-[10px] font-semibold text-brand-navy">Onboarding activity</p>
            <ul className="space-y-2">
              {ONBOARDING.map((item) => (
                <li key={item.client} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-[9px]">
                    <span className="truncate font-medium text-text-primary">{item.client}</span>
                    <span className="shrink-0 text-text-muted tabular-nums">{item.summary}</span>
                  </div>
                  <ProgressBar value={item.progress} />
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-lg border border-border bg-surface-default p-2.5">
            <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">Team tasks</p>
            <ul className="divide-y divide-border">
              {TASKS.map((task) => (
                <li key={task.title} className="flex items-center justify-between gap-2 py-1.5">
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-medium text-text-primary">
                      {task.title}
                    </p>
                    <p className="truncate text-[9px] text-text-muted">
                      {task.client} · {task.due}
                    </p>
                  </div>
                  <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-[7px] font-semibold text-brand-blue">
                    {task.owner}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ProductPreviewFrame>
  )
}
