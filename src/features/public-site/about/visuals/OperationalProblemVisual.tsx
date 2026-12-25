import {
  ArrowDown,
  ArrowRight,
  Bell,
  Check,
  FileText,
  ListChecks,
  Target,
  Users,
} from 'lucide-react'

const ACTIVITIES = [
  { label: 'Leads', icon: Target },
  { label: 'Client information', icon: Users },
  { label: 'Document requests', icon: FileText },
  { label: 'Follow-ups', icon: Bell },
  { label: 'Tasks', icon: ListChecks },
]

/**
 * Editorial diagram: scattered operational activities come together into one
 * organised Firm Workspace. Styled in the FirmFlow identity; no external tools
 * are portrayed negatively.
 */
export function OperationalProblemVisual({ className }: { className?: string }) {
  return (
    <div
      className={className}
      role="img"
      aria-label="Illustrative diagram: leads, client information, document requests, follow-ups and tasks come together in one organised Firm Workspace."
    >
      <div className="rounded-2xl border border-border bg-surface-canvas p-4 sm:p-6">
        <div className="grid items-center gap-4 sm:grid-cols-[minmax(0,0.95fr)_auto_minmax(0,1.05fr)]">
          <ul className="space-y-2.5" aria-hidden="true">
            {ACTIVITIES.map((activity, index) => {
              const Icon = activity.icon
              return (
                <li
                  key={activity.label}
                  className={`flex items-center gap-2.5 rounded-xl border border-border bg-surface-default px-3 py-2.5 text-sm font-medium text-text-primary shadow-xs ${
                    index % 2 === 0 ? 'sm:mr-4' : 'sm:ml-4'
                  }`}
                >
                  <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-3.5" aria-hidden="true" />
                  </span>
                  {activity.label}
                </li>
              )
            })}
          </ul>

          <div aria-hidden="true" className="flex items-center justify-center text-brand-blue">
            <ArrowRight className="hidden size-5 sm:block" />
            <ArrowDown className="size-5 sm:hidden" />
          </div>

          <div
            aria-hidden="true"
            className="rounded-xl border border-brand-blue-border bg-surface-default p-4 shadow-sm"
          >
            <div className="flex items-center gap-2">
              <span className="flex size-6 items-center justify-center rounded bg-brand-blue text-[9px] font-bold text-white">
                FF
              </span>
              <span className="text-xs font-semibold text-brand-navy">Firm Workspace</span>
            </div>
            <p className="mt-3 text-sm font-semibold text-brand-navy">One organised environment</p>
            <p className="mt-1 text-xs leading-relaxed text-text-secondary">
              Leads, client records, onboarding, documents and follow-ups connected around each
              client relationship.
            </p>
            <ul className="mt-3 space-y-1.5">
              {['Clear ownership', 'Visible next actions', 'Connected client records'].map(
                (item) => (
                  <li key={item} className="flex items-center gap-2 text-xs text-text-secondary">
                    <span className="flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                      <Check className="size-2.5" aria-hidden="true" />
                    </span>
                    {item}
                  </li>
                ),
              )}
            </ul>
          </div>
        </div>
      </div>
    </div>
  )
}
