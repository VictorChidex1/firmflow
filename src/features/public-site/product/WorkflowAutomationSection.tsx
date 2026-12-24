import { Bell, Eye, ListChecks, Users } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { AUTOMATION_FEATURES } from './content'
import { FollowUpsPreview } from './visuals/FollowUpsPreview'

const FEATURE_ICONS = [Eye, Users, ListChecks, Bell]

/** Section 8 — Follow-ups and workflow automation. */
export function WorkflowAutomationSection() {
  return (
    <SectionContainer
      id="workflow-automation"
      labelledBy="workflow-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="workflow-heading"
            eyebrow="Keep important work moving"
            title="Make follow-ups and recurring operational activities easier to manage."
            description="An outstanding document request, an unanswered enquiry or an unfinished onboarding step should not depend entirely on someone's memory. FirmFlow is designed to help firms organise follow-ups and operational responsibilities so that important activities remain visible."
          />

          <ul className="mt-8 space-y-5">
            {AUTOMATION_FEATURES.map((feature, index) => {
              const Icon = FEATURE_ICONS[index] ?? Eye
              return (
                <li key={feature.title} className="flex gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-brand-navy">{feature.title}</h3>
                    <p className="text-[13px] leading-relaxed text-text-secondary">
                      {feature.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>
        </div>

        <Reveal className="min-w-0">
          <FollowUpsPreview />
        </Reveal>
      </div>
    </SectionContainer>
  )
}
