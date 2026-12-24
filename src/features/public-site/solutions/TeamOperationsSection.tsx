import { Building2, LayoutDashboard, ListChecks, UserPlus } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { TEAM_SOLUTIONS } from './content'
import { TeamOperationsPreview } from './visuals/TeamOperationsPreview'

const SOLUTION_ICONS = [UserPlus, ListChecks, Building2, LayoutDashboard]

/** Section 7 — keeping the team and daily operations organised. */
export function TeamOperationsSection() {
  return (
    <SectionContainer
      id="team-operations"
      labelledBy="team-operations-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="team-operations-heading"
            eyebrow="Team and operational coordination"
            title="Give your team a clearer picture of the work that needs attention."
            description="Managing a firm requires coordination between people, clients and operational responsibilities. When tasks and follow-ups are not clearly organised, it can become difficult to know who is responsible for an activity or what should happen next. FirmFlow provides an operational environment where authorised team members can manage relevant activities and maintain visibility into the work associated with client relationships."
          />

          <ul className="mt-7 grid gap-4 sm:grid-cols-2">
            {TEAM_SOLUTIONS.map((solution, index) => {
              const Icon = SOLUTION_ICONS[index] ?? UserPlus
              return (
                <li key={solution.title} className="flex gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-brand-navy">{solution.title}</h3>
                    <p className="text-[13px] leading-relaxed text-text-secondary">
                      {solution.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>

          <p className="mt-7 border-l-2 border-brand-blue-border pl-4 text-sm leading-relaxed font-medium text-brand-navy">
            The goal is to make operational responsibilities easier to understand and coordinate,
            without introducing another complicated system for your team to maintain.
          </p>
        </div>

        <Reveal className="min-w-0">
          <TeamOperationsPreview />
        </Reveal>
      </div>
    </SectionContainer>
  )
}
