import { ArrowLeftRight, Upload } from 'lucide-react'

import { StatusBadge, type StatusTone } from '@/components/common/StatusBadge'

import { ProductPreviewFrame } from '../../shared/ProductPreviewFrame'
import { ProgressBar } from '../../shared/ProgressBar'
import { Reveal } from '../../shared/Reveal'

const WORKSPACE_ROWS: Array<{ title: string; detail: string; status: string; tone: StatusTone }> = [
  {
    title: 'Northwind Demo LLC',
    detail: 'Client onboarding started',
    status: 'Onboarding',
    tone: 'info',
  },
  {
    title: 'Avery Synthetic',
    detail: 'Follow-up due today',
    status: 'Due today',
    tone: 'warning',
  },
  {
    title: 'Proof of business address',
    detail: 'Document request · Northwind Demo LLC',
    status: 'Requested',
    tone: 'info',
  },
]

/**
 * Hero brand/product composition: the FirmFlow logo plate sits between compact
 * Firm Workspace and Client Portal previews to show the connected platform.
 */
export function AboutHeroVisual({ className }: { className?: string }) {
  return (
    <div className={className}>
      <div className="relative">
        <div
          aria-hidden="true"
          className="absolute -inset-5 -z-10 rounded-[2.5rem] bg-[radial-gradient(60%_60%_at_50%_20%,var(--brand-blue-tint),transparent_72%)] blur-2xl"
        />

        <div className="rounded-[1.5rem] border border-brand-blue-border/70 bg-surface-default/75 p-3 shadow-[0_36px_70px_-40px_rgba(3,16,41,0.4)] backdrop-blur-sm sm:p-5">
          <div className="grid items-center gap-4 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]">
            <Reveal className="min-w-0">
              <ProductPreviewFrame title="Firm Workspace">
                <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-brand-navy">
                        Good morning, Morgan
                      </p>
                      <p className="text-[9px] text-text-muted">
                        Northwind Demo Advisory · Sample data
                      </p>
                    </div>
                    <span className="rounded-full border border-border bg-surface-default px-2 py-0.5 text-[9px] font-medium text-text-secondary">
                      Internal team
                    </span>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-default">
                    <ul className="divide-y divide-border">
                      {WORKSPACE_ROWS.map((row) => (
                        <li
                          key={row.title}
                          className="flex items-center justify-between gap-2 px-2.5 py-2"
                        >
                          <div className="min-w-0">
                            <p className="truncate text-[10px] font-medium text-text-primary">
                              {row.title}
                            </p>
                            <p className="truncate text-[9px] text-text-muted">{row.detail}</p>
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
            </Reveal>

            <Reveal
              delay={0.08}
              className="flex flex-col items-center justify-center gap-2 text-center"
            >
              <div className="flex items-center gap-2 rounded-2xl border border-border bg-surface-default px-4 py-3 shadow-sm">
                <img
                  src="/images/firmflow-logo-trimmed.png"
                  alt="FirmFlow"
                  width={1665}
                  height={357}
                  className="h-7 w-auto"
                />
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-blue-border bg-brand-blue-tint px-2.5 py-1 text-[10px] font-medium text-brand-blue">
                <ArrowLeftRight className="size-3" aria-hidden="true" />
                One connected platform
              </span>
            </Reveal>

            <Reveal delay={0.16} className="min-w-0">
              <ProductPreviewFrame title="Client Portal">
                <div className="space-y-2.5 bg-surface-canvas p-3 text-left sm:p-4">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="text-[11px] font-semibold text-brand-navy">Welcome, Avery</p>
                      <p className="text-[9px] text-text-muted">Northwind Demo Accounting</p>
                    </div>
                    <span className="flex size-6 items-center justify-center rounded-full bg-brand-blue-tint text-[9px] font-semibold text-brand-blue">
                      AS
                    </span>
                  </div>
                  <div className="rounded-lg border border-border bg-surface-default p-2.5">
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-[9px]">
                      <span className="font-medium text-brand-navy">Onboarding progress</span>
                      <span className="text-text-muted tabular-nums">3 of 5 steps</span>
                    </div>
                    <ProgressBar value={60} />
                  </div>
                  <div className="rounded-lg border border-border bg-surface-default p-2.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-[10px] font-medium text-text-primary">
                          Proof of business address
                        </p>
                        <p className="truncate text-[9px] text-text-muted">
                          Requested by Northwind Demo Accounting
                        </p>
                      </div>
                      <StatusBadge
                        label="Requested"
                        tone="info"
                        className="shrink-0 px-1.5 py-0 text-[9px]"
                      />
                    </div>
                    <span className="mt-2 inline-flex items-center gap-1 rounded bg-brand-blue px-2 py-0.5 text-[9px] font-medium text-white">
                      <Upload className="size-2.5" aria-hidden="true" />
                      Upload file
                    </span>
                  </div>
                </div>
              </ProductPreviewFrame>
            </Reveal>
          </div>
        </div>
      </div>
    </div>
  )
}
