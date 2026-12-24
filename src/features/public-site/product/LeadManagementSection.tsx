import { ListChecks, Send, Target, UserPlus } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { LEAD_CAPABILITIES } from './content'
import { LeadPipelinePreview } from './visuals/LeadPipelinePreview'

const CAPABILITY_ICONS = [UserPlus, Target, Send, ListChecks]

/** Section 5 — Lead management. */
export function LeadManagementSection() {
  return (
    <SectionContainer
      id="lead-management"
      labelledBy="lead-management-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="lead-management-heading"
            eyebrow="From enquiry to client"
            title="Know where every opportunity stands and what should happen next."
            description="New business opportunities can become difficult to manage when enquiries arrive through different channels and follow-ups depend on someone remembering to check a spreadsheet or inbox. FirmFlow helps your team organise prospective clients and maintain visibility into their progress."
          />

          <ul className="mt-7 grid gap-4 sm:grid-cols-2">
            {LEAD_CAPABILITIES.map((capability, index) => {
              const Icon = CAPABILITY_ICONS[index] ?? Target
              return (
                <li key={capability.title} className="flex gap-3">
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-brand-navy">{capability.title}</h3>
                    <p className="text-[13px] leading-relaxed text-text-secondary">
                      {capability.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>

          <p className="mt-7 border-l-2 border-brand-blue-border pl-4 text-sm leading-relaxed font-medium text-brand-navy">
            From the first enquiry to the point a prospect becomes a client, FirmFlow helps your
            team maintain a clearer operational picture.
          </p>
        </div>

        <Reveal className="min-w-0 space-y-3">
          <LeadPipelinePreview />
          <p className="text-xs leading-relaxed text-text-muted">
            Illustrative workflow stages shown with sample data — your firm can define a pipeline
            that matches its own process.
          </p>
        </Reveal>
      </div>
    </SectionContainer>
  )
}
