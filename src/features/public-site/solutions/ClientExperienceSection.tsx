import { ClipboardList, Eye, Lock, Upload } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { CLIENT_EXPERIENCE_AREAS } from './content'
import { ClientExperienceShowcase } from './visuals/ClientExperienceShowcase'

const EXPERIENCE_ICONS = [Lock, ClipboardList, Upload, Eye]

/** Section 8 — the client experience (Client Portal as the dominant visual). */
export function ClientExperienceSection() {
  return (
    <SectionContainer
      id="client-experience"
      labelledBy="client-experience-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="client-experience-heading"
        eyebrow="The client experience"
        title="Make working with your firm clearer and more organised for your clients."
        description="Your clients should understand what their firm needs from them and where to complete the relevant actions. When document requests and onboarding requirements are scattered across different communication channels, clients may find it difficult to know what remains outstanding. FirmFlow provides a dedicated Client Portal where authorised clients can access information and actions shared with them by their accounting firm."
      />

      <div className="mt-10 grid items-center gap-10 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)] lg:gap-12">
        <Reveal className="min-w-0">
          <ClientExperienceShowcase />
        </Reveal>

        <div className="min-w-0 space-y-6">
          <ul className="space-y-5">
            {CLIENT_EXPERIENCE_AREAS.map((area, index) => {
              const Icon = EXPERIENCE_ICONS[index] ?? Lock
              return (
                <li key={area.title} className="flex gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                    <Icon className="size-4" aria-hidden="true" />
                  </div>
                  <div className="space-y-0.5">
                    <h3 className="text-sm font-semibold text-brand-navy">{area.title}</h3>
                    <p className="text-[13px] leading-relaxed text-text-secondary">
                      {area.description}
                    </p>
                  </div>
                </li>
              )
            })}
          </ul>

          <p className="border-l-2 border-brand-blue-border pl-4 text-sm leading-relaxed font-medium text-brand-navy">
            A more organised client experience starts with making the next step clear.
          </p>
        </div>
      </div>
    </SectionContainer>
  )
}
