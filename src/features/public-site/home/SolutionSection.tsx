import { ArrowLeftRight, Building2, Check, Users } from 'lucide-react'

import { SOLUTION_CAPABILITIES } from './content'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'

/** Section 3 — The FirmFlow Solution: two connected experiences, one platform. */
export function SolutionSection() {
  return (
    <SectionContainer id="solution" labelledBy="solution-heading" className="bg-surface-default">
      <SectionHeading
        id="solution-heading"
        align="center"
        eyebrow="One connected platform"
        title="One operating platform. Two connected experiences."
        description="FirmFlow brings the firm’s internal work and the client-facing side of the relationship into one system — not a bundle of unrelated tools."
      />

      <div className="mt-10 grid items-stretch gap-4 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center md:gap-6">
        <div className="rounded-xl border border-border bg-surface-canvas p-6">
          <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
            <Users className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-brand-navy">Firm Workspace</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
            The private operational workspace for firm owners, administrators, managers and staff —
            where leads, clients, onboarding, tasks, follow-ups and visibility live.
          </p>
        </div>

        <div className="flex items-center justify-center gap-3 md:flex-col md:gap-2">
          <span
            aria-hidden="true"
            className="hidden h-px w-10 bg-border-strong md:hidden lg:block"
          />
          <div className="flex items-center gap-2 rounded-full border border-brand-blue-border bg-brand-blue-tint px-3 py-1.5 text-xs font-medium text-brand-blue">
            <ArrowLeftRight className="size-3.5 shrink-0" aria-hidden="true" />
            Shared client records &amp; workflows
          </div>
          <span
            aria-hidden="true"
            className="hidden h-px w-10 bg-border-strong md:hidden lg:block"
          />
        </div>

        <div className="rounded-xl border border-border bg-surface-canvas p-6">
          <div className="mb-3 flex size-10 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
            <Building2 className="size-5" aria-hidden="true" />
          </div>
          <h3 className="text-lg font-semibold text-brand-navy">Client Portal</h3>
          <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
            The secure, client-facing experience for the firm’s own customers — where they complete
            shared onboarding steps, answer document requests and track what happens next.
          </p>
        </div>
      </div>

      <div className="mt-10">
        <p className="text-sm font-semibold text-brand-navy">Together in one platform</p>
        <ul className="mt-4 grid gap-x-6 gap-y-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {SOLUTION_CAPABILITIES.map((capability) => (
            <li key={capability} className="flex items-start gap-2 text-sm text-text-secondary">
              <Check className="mt-0.5 size-4 shrink-0 text-brand-blue" aria-hidden="true" />
              {capability}
            </li>
          ))}
        </ul>
      </div>
    </SectionContainer>
  )
}
