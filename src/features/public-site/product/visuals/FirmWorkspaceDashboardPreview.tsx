import {
  Building2,
  ClipboardList,
  FileText,
  LayoutDashboard,
  ListChecks,
  Send,
  Settings,
  Target,
  Users,
} from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'
import { ProgressBar } from '../../shared/ProgressBar'

const NAV_ITEMS = [
  { label: 'Dashboard', icon: LayoutDashboard, active: true },
  { label: 'Leads', icon: Target, active: false },
  { label: 'Clients', icon: Building2, active: false },
  { label: 'Onboarding', icon: ClipboardList, active: false },
  { label: 'Documents', icon: FileText, active: false },
  { label: 'Tasks', icon: ListChecks, active: false },
  { label: 'Follow-ups', icon: Send, active: false },
  { label: 'Team', icon: Users, active: false },
  { label: 'Settings', icon: Settings, active: false },
]

const METRICS = [
  { label: 'Active leads', value: '12' },
  { label: 'Active clients', value: '24' },
  { label: 'Onboarding', value: '4' },
  { label: 'Open requests', value: '6' },
]

const PIPELINE = [
  { stage: 'New', count: 5, share: 100 },
  { stage: 'Contacted', count: 3, share: 60 },
  { stage: 'Discovery', count: 2, share: 40 },
  { stage: 'Proposal', count: 2, share: 40 },
]

const RECENT_CLIENTS: Array<{ name: string; contact: string; status: string; tone: StatusTone }> = [
  { name: 'Northwind Demo LLC', contact: 'Avery Synthetic', status: 'Onboarding', tone: 'info' },
  { name: 'Harbor Demo Bookkeeping', contact: 'Jordan Sample', status: 'Active', tone: 'success' },
  { name: 'Cedar Demo Studio', contact: 'Casey Placeholder', status: 'Active', tone: 'success' },
]

const TASKS = [
  { title: 'Prepare onboarding checklist', due: 'Today', owner: 'MB' },
  { title: 'Review engagement letter', due: 'Tomorrow', owner: 'AK' },
  { title: 'Send document reminder', due: 'Today', owner: 'MB' },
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

const ONBOARDING = [
  { client: 'Northwind Demo LLC', progress: 50, summary: '2 of 4 steps' },
  { client: 'Cedar Demo Studio', progress: 33, summary: '1 of 3 steps' },
]

/** Detailed illustrative Firm Workspace dashboard — synthetic data only. */
export function FirmWorkspaceDashboardPreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Firm Workspace — Dashboard" className={className}>
      <div className="flex bg-surface-canvas text-left">
        <div className="hidden w-36 shrink-0 flex-col border-r border-border bg-surface-default p-3 sm:flex">
          <div className="mb-4 flex items-center gap-1.5 px-1">
            <span className="flex size-5 items-center justify-center rounded bg-brand-blue text-[9px] font-bold text-white">
              FF
            </span>
            <span className="text-xs font-semibold text-brand-navy">FirmFlow</span>
          </div>
          <div className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              return (
                <div
                  key={item.label}
                  className={`flex items-center gap-1.5 rounded px-1.5 py-1 text-[10px] font-medium ${
                    item.active ? 'bg-brand-blue-tint text-brand-blue' : 'text-text-secondary'
                  }`}
                >
                  <Icon className="size-3" aria-hidden="true" />
                  {item.label}
                </div>
              )
            })}
          </div>
          <div className="mt-auto rounded-lg border border-border bg-surface-canvas p-2">
            <p className="text-[9px] font-medium text-brand-navy">Sample firm</p>
            <p className="truncate text-[8px] text-text-muted">Northwind Demo Advisory</p>
          </div>
        </div>

        <div className="min-w-0 flex-1 space-y-3 p-3 sm:p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-sm font-bold tracking-tight text-brand-navy">
                Good morning, Morgan
              </p>
              <p className="text-[10px] text-text-muted">
                Here is what is happening across the firm today.
              </p>
            </div>
            <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
              Firm Workspace
            </span>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {METRICS.map((metric) => (
              <div
                key={metric.label}
                className="rounded-lg border border-border bg-surface-default p-2"
              >
                <p className="text-[9px] text-text-muted">{metric.label}</p>
                <p className="text-base font-semibold text-brand-navy tabular-nums">
                  {metric.value}
                </p>
              </div>
            ))}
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
                <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">Recent clients</p>
                <ul className="divide-y divide-border">
                  {RECENT_CLIENTS.map((client) => (
                    <li
                      key={client.name}
                      className="flex items-center justify-between gap-2 py-1.5"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-primary">
                          {client.name}
                        </p>
                        <p className="truncate text-[9px] text-text-muted">{client.contact}</p>
                      </div>
                      <StatusBadge
                        label={client.status}
                        tone={client.tone}
                        className="px-1.5 py-0 text-[9px]"
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="space-y-2">
              <div className="rounded-lg border border-border bg-surface-default p-2.5">
                <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">Upcoming tasks</p>
                <ul className="divide-y divide-border">
                  {TASKS.map((task) => (
                    <li key={task.title} className="flex items-center justify-between gap-2 py-1.5">
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-primary">
                          {task.title}
                        </p>
                        <p className="text-[9px] text-text-muted">Due {task.due.toLowerCase()}</p>
                      </div>
                      <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-[7px] font-semibold text-brand-blue">
                        {task.owner}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-lg border border-border bg-surface-default p-2.5">
                <p className="mb-1.5 text-[10px] font-semibold text-brand-navy">
                  Outstanding document requests
                </p>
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

              <div className="rounded-lg border border-border bg-surface-default p-2.5">
                <p className="mb-2 text-[10px] font-semibold text-brand-navy">Onboarding status</p>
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
          </div>
        </div>
      </div>
    </ProductPreviewFrame>
  )
}
