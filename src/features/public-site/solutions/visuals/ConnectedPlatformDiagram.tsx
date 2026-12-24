import { ArrowLeftRight, Building2, LayoutDashboard, Lock, ShieldCheck } from 'lucide-react'

import { Reveal } from '../../shared/Reveal'

/** Simple architecture-style visual: Firm Workspace ↔ FirmFlow platform ↔ Client Portal. */
export function ConnectedPlatformDiagram({ className }: { className?: string }) {
  return (
    <div
      className={className}
      role="img"
      aria-label="FirmFlow connects the internal Firm Workspace and the Client Portal through firm-scoped records and explicitly shared client requests and documents."
    >
      <div className="grid items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.08fr)_auto_minmax(0,1fr)] lg:items-center">
        <Reveal className="min-w-0">
          <div className="h-full rounded-2xl border border-border bg-surface-default p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex size-9 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                <LayoutDashboard className="size-4" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-border bg-surface-canvas px-2 py-0.5 text-[10px] font-medium text-text-secondary">
                <Lock className="size-2.5" aria-hidden="true" />
                Internal team access
              </span>
            </div>
            <h3 className="text-base font-semibold text-brand-navy">Firm Workspace</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
              Your team organises prospects, client records, onboarding, tasks and document
              requests.
            </p>
          </div>
        </Reveal>

        <Reveal
          delay={0.06}
          className="flex flex-row items-center justify-center gap-2 lg:flex-col lg:gap-1.5"
        >
          <ArrowLeftRight
            className="size-4 rotate-90 text-brand-blue lg:rotate-0"
            aria-hidden="true"
          />
          <span className="max-w-[9rem] text-center text-[10px] leading-snug font-medium tracking-wide text-text-muted uppercase">
            Firm-scoped team access
          </span>
        </Reveal>

        <Reveal delay={0.1} className="min-w-0">
          <div className="h-full rounded-2xl bg-brand-navy p-5 text-center shadow-lg shadow-brand-navy/15">
            <div className="mx-auto mb-3 flex size-10 items-center justify-center rounded-lg bg-white/10 text-brand-blue-border">
              <ShieldCheck className="size-5" aria-hidden="true" />
            </div>
            <h3 className="text-base font-semibold text-white">FirmFlow</h3>
            <p className="mt-0.5 text-[10px] font-semibold tracking-wide text-brand-blue-border uppercase">
              Operational platform
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-white/75">
              Connects the two experiences through firm-scoped records, permissions and explicitly
              shared requests.
            </p>
          </div>
        </Reveal>

        <Reveal
          delay={0.14}
          className="flex flex-row items-center justify-center gap-2 lg:flex-col lg:gap-1.5"
        >
          <ArrowLeftRight
            className="size-4 rotate-90 text-brand-blue lg:rotate-0"
            aria-hidden="true"
          />
          <span className="max-w-[10rem] text-center text-[10px] leading-snug font-medium tracking-wide text-text-muted uppercase">
            Explicitly shared requests &amp; documents
          </span>
        </Reveal>

        <Reveal delay={0.18} className="min-w-0">
          <div className="h-full rounded-2xl border border-border bg-surface-default p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex size-9 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                <Building2 className="size-4" aria-hidden="true" />
              </div>
              <span className="inline-flex items-center gap-1 rounded-full border border-brand-blue-border bg-brand-blue-tint px-2 py-0.5 text-[10px] font-medium text-brand-blue">
                <Lock className="size-2.5" aria-hidden="true" />
                Authorised client access
              </span>
            </div>
            <h3 className="text-base font-semibold text-brand-navy">Client Portal</h3>
            <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
              Clients complete onboarding requirements, submit documents and view only what their
              firm shares with them.
            </p>
          </div>
        </Reveal>
      </div>
    </div>
  )
}
