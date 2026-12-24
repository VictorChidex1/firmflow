import { ClipboardList, FileText, ListChecks, Target } from 'lucide-react'

import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { OPERATIONAL_CHALLENGES } from './content'

const CHALLENGE_ICONS = [Target, ClipboardList, FileText, ListChecks]

/** Section 2 — the operational challenges (restrained editorial problem list). */
export function OperationalChallengesSection() {
  return (
    <SectionContainer
      id="challenges"
      labelledBy="challenges-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="challenges-heading"
        eyebrow="The reality of running a firm"
        title="Your client work is important. But managing everything around it takes time too."
        description="As an accounting or bookkeeping practice grows, the operational work surrounding each client relationship becomes more demanding. New enquiries arrive. Documents need to be collected. Clients need reminders. Team members need to coordinate responsibilities. Important activities need to be tracked. When these processes are spread across disconnected tools and informal workflows, it becomes harder to maintain a clear picture of what is happening."
      />

      <ol className="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2">
        {OPERATIONAL_CHALLENGES.map((challenge, index) => {
          const Icon = CHALLENGE_ICONS[index] ?? Target
          return (
            <li key={challenge.title} className="border-t border-border pt-5">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold tracking-[0.14em] text-brand-blue tabular-nums">
                  {String(index + 1).padStart(2, '0')}
                </span>
                <span className="flex size-8 items-center justify-center rounded-lg border border-border bg-surface-default text-brand-blue">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
              </div>
              <h3 className="mt-3 text-base font-semibold text-brand-navy">{challenge.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                {challenge.description}
              </p>
            </li>
          )
        })}
      </ol>

      <p className="mt-10 max-w-3xl border-l-2 border-brand-blue-border pl-4 text-base leading-relaxed font-medium text-brand-navy">
        The challenge is not simply having too many tasks. It is having too many important
        activities without one clear operational process connecting them.
      </p>
    </SectionContainer>
  )
}
