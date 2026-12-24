import { ClipboardList, FileText, ListChecks, ShieldCheck, Users } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { VISIBILITY_CAPABILITIES } from './content'
import { OperationalDashboardPreview } from './visuals/OperationalDashboardPreview'

const CAPABILITY_ICONS = [Users, ListChecks, ClipboardList, FileText, ShieldCheck]

/** Section 9 — Operational visibility and team management. */
export function OperationalVisibilitySection() {
  return (
    <SectionContainer
      id="operational-visibility"
      labelledBy="visibility-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="visibility-heading"
        eyebrow="See the bigger picture"
        title="Understand what is happening across your firm's operations."
        description="When client information, outstanding work and team responsibilities are difficult to see together, managing day-to-day operations becomes harder. FirmFlow brings relevant operational information into a more structured environment so your team can understand what needs attention."
      />

      <Reveal className="mx-auto mt-10 max-w-5xl">
        <OperationalDashboardPreview />
      </Reveal>

      <ul className="mx-auto mt-10 grid max-w-5xl gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
        {VISIBILITY_CAPABILITIES.map((capability, index) => {
          const Icon = CAPABILITY_ICONS[index] ?? Users
          return (
            <li key={capability.title} className="min-w-0 border-t border-border pt-4">
              <div className="mb-3 flex size-8 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                <Icon className="size-4" aria-hidden="true" />
              </div>
              <h3 className="text-sm font-semibold text-brand-navy">{capability.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">
                {capability.description}
              </p>
            </li>
          )
        })}
      </ul>

      <p className="mx-auto mt-10 max-w-2xl text-center text-base leading-relaxed font-medium text-brand-navy">
        The goal is not to give your team another dashboard to maintain. It is to make the work they
        already do easier to organise and understand.
      </p>
    </SectionContainer>
  )
}
