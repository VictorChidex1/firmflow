import {
  Building2,
  CircleAlert,
  ClipboardList,
  LayoutDashboard,
  ListChecks,
  Send,
  Settings,
  Target,
  Users,
} from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../shared/ProductPreviewFrame'

const NAV_ITEMS = [
  { label: 'Overview', icon: LayoutDashboard, active: true },
  { label: 'Leads', icon: Target, active: false },
  { label: 'Clients', icon: Building2, active: false },
  { label: 'Onboarding', icon: ClipboardList, active: false },
  { label: 'Tasks', icon: ListChecks, active: false },
  { label: 'Follow-ups', icon: Send, active: false },
  { label: 'Team', icon: Users, active: false },
  { label: 'Settings', icon: Settings, active: false },
]

/** Fictional sample values used only inside the labelled illustrative preview. */
const SNAPSHOT = [
  { label: 'New leads', value: '8' },
  { label: 'Onboarding', value: '4' },
  { label: 'Tasks due today', value: '3' },
  { label: 'Follow-ups due', value: '2' },
]

const ATTENTION: Array<{ name: string; detail: string; status: string; tone: StatusTone }> = [
  { name: 'Avery Synthetic', detail: 'Follow-up due today', status: 'Due today', tone: 'warning' },
  {
    name: 'Northwind Demo LLC',
    detail: 'Onboarding step blocked',
    status: 'Blocked',
    tone: 'danger',
  },
  {
    name: 'Jordan Sample',
    detail: 'Document request outstanding',
    status: 'Requested',
    tone: 'info',
  },
]

/** Illustrative Firm Workspace dashboard preview — synthetic data, not live app data. */
export function FirmWorkspacePreview({ className }: { className?: string }) {
  return (
    <ProductPreviewFrame title="Firm Workspace — Overview" className={className}>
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
        </div>

        <div className="min-w-0 flex-1 p-3 sm:p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div>
              <p className="text-[10px] font-semibold tracking-wide text-text-muted uppercase">
                Sample firm
              </p>
              <p className="text-sm font-bold tracking-tight text-brand-navy">Overview</p>
            </div>
            <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
              Firm Workspace
            </span>
          </div>

          <div className="mb-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {SNAPSHOT.map((item) => (
              <div
                key={item.label}
                className="rounded-lg border border-border bg-surface-default p-2"
              >
                <p className="text-[9px] text-text-muted">{item.label}</p>
                <p className="text-base font-semibold text-brand-navy tabular-nums">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-lg border border-border bg-surface-default">
            <div className="flex items-center gap-1.5 border-b border-border px-2.5 py-2">
              <CircleAlert className="size-3 text-brand-blue" aria-hidden="true" />
              <p className="text-[10px] font-semibold text-brand-navy">Needs attention</p>
            </div>
            <ul className="divide-y divide-border">
              {ATTENTION.map((item) => (
                <li
                  key={item.name}
                  className="flex items-center justify-between gap-2 px-2.5 py-1.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-[10px] font-medium text-text-primary">
                      {item.name}
                    </p>
                    <p className="truncate text-[9px] text-text-muted">{item.detail}</p>
                  </div>
                  <StatusBadge
                    label={item.status}
                    tone={item.tone}
                    className="px-1.5 py-0 text-[9px]"
                  />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </ProductPreviewFrame>
  )
}
