import { ArrowDown, ArrowRight, ListChecks, ShieldCheck, Target } from 'lucide-react'

const STEPS = [
  { label: 'Understand the problem', icon: Target },
  { label: 'Structure the workflow', icon: ListChecks },
  { label: 'Build with care', icon: ShieldCheck },
]

/** Compact editorial workflow visual for the product-philosophy section. */
export function ProductPhilosophyVisual({ className }: { className?: string }) {
  return (
    <div
      className={className}
      role="img"
      aria-label="Illustrative sequence: understand the problem, structure the workflow, build with care."
    >
      <div className="rounded-2xl border border-border bg-surface-canvas p-4">
        <ol className="flex flex-col gap-2 sm:flex-row sm:items-center">
          {STEPS.map((step, index) => {
            const Icon = step.icon
            return (
              <li key={step.label} className="contents">
                <div
                  aria-hidden="true"
                  className="flex flex-1 items-center gap-2 rounded-xl border border-border bg-surface-default px-3 py-2.5"
                >
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  <span className="text-xs leading-snug font-medium text-brand-navy">
                    {step.label}
                  </span>
                </div>
                {index < STEPS.length - 1 ? (
                  <span
                    aria-hidden="true"
                    className="flex items-center justify-center text-brand-blue"
                  >
                    <ArrowRight className="hidden size-4 sm:block" />
                    <ArrowDown className="size-4 sm:hidden" />
                  </span>
                ) : null}
              </li>
            )
          })}
        </ol>
        <p className="mt-3 text-[11px] leading-relaxed text-text-muted">
          Every product decision starts with the workflow, not the feature list.
        </p>
      </div>
    </div>
  )
}
