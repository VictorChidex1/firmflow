import { ArrowLeftRight, Building2, LayoutDashboard, ShieldCheck } from 'lucide-react'

const FOCUS = ['Operational coordination', 'Client experience', 'Connected workflows']

/**
 * Forward-looking composition: Firm Workspace ↔ FirmFlow platform ↔ Client Portal,
 * with the product's continuing areas of focus below.
 */
export function FutureVisionVisual({ className }: { className?: string }) {
  return (
    <div
      className={className}
      role="img"
      aria-label="Illustrative future direction: Firm Workspace and Client Portal connected through the FirmFlow operational platform, focused on operational coordination, client experience and connected workflows."
    >
      <div className="rounded-2xl border border-brand-blue-border/70 bg-surface-canvas p-4 sm:p-6">
        <div className="grid items-center gap-3 sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1.1fr)_auto_minmax(0,1fr)]">
          <div
            aria-hidden="true"
            className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-default px-3 py-3"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
              <LayoutDashboard className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-brand-navy">Firm Workspace</p>
              <p className="text-[10px] text-text-muted">Internal operations</p>
            </div>
          </div>

          <div aria-hidden="true" className="flex justify-center text-brand-blue">
            <ArrowLeftRight className="size-4 rotate-90 sm:rotate-0" />
          </div>

          <div
            aria-hidden="true"
            className="rounded-xl border border-brand-blue-border bg-surface-default px-3 py-3 text-center shadow-sm"
          >
            <div className="mx-auto mb-1.5 flex size-8 items-center justify-center rounded-lg bg-brand-navy text-brand-blue-border">
              <ShieldCheck className="size-4" aria-hidden="true" />
            </div>
            <p className="text-xs font-semibold text-brand-navy">FirmFlow</p>
            <p className="text-[10px] text-text-muted">Connected operational platform</p>
          </div>

          <div aria-hidden="true" className="flex justify-center text-brand-blue">
            <ArrowLeftRight className="size-4 rotate-90 sm:rotate-0" />
          </div>

          <div
            aria-hidden="true"
            className="flex items-center gap-2.5 rounded-xl border border-border bg-surface-default px-3 py-3"
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
              <Building2 className="size-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-semibold text-brand-navy">Client Portal</p>
              <p className="text-[10px] text-text-muted">Client experience</p>
            </div>
          </div>
        </div>

        <ul className="mt-4 flex flex-wrap justify-center gap-2" aria-hidden="true">
          {FOCUS.map((label) => (
            <li
              key={label}
              className="rounded-full border border-border bg-surface-default px-3 py-1 text-[11px] font-medium text-text-secondary"
            >
              {label}
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}
