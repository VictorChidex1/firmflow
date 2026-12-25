import { ArrowLeftRight } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { VISION_PANELS } from './content'

/** Section 3 — Our vision: a more organised firm and a connected client experience. */
export function VisionSection() {
  return (
    <SectionContainer
      id="vision"
      labelledBy="vision-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="vision-heading"
        eyebrow="The vision"
        title="A more organised firm. A more connected client experience."
      />

      <div className="mt-5 max-w-3xl space-y-4 text-base leading-relaxed text-text-secondary">
        <p>
          We envision accounting and bookkeeping firms having a clearer way to manage the
          operational side of their businesses.
        </p>
        <p>
          A place where teams can understand what needs attention, where client relationships are
          organised, where onboarding follows a clear process and where document requests do not
          disappear into disconnected conversations.
        </p>
        <p>
          We also believe the experience should work for clients, not just the people inside the
          firm.
        </p>
        <p>
          That is why FirmFlow connects an internal Firm Workspace with a dedicated Client Portal.
        </p>
        <p>
          Our vision is to make the operational relationship between a firm and its clients more
          organised, more visible and easier to manage.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap items-center gap-2 text-xs font-semibold text-brand-navy">
        <span className="rounded-full border border-border bg-surface-canvas px-3 py-1.5">
          Firm Workspace
        </span>
        <ArrowLeftRight className="size-4 text-brand-blue" aria-hidden="true" />
        <span className="rounded-full border border-border bg-surface-canvas px-3 py-1.5">
          Client Portal
        </span>
      </div>

      <div className="mt-8 grid gap-5 md:grid-cols-3">
        {VISION_PANELS.map((panel, index) => (
          <Reveal key={panel.id} delay={index * 0.06} className="h-full">
            <div className="h-full rounded-2xl border border-border bg-surface-canvas p-6">
              <span className="text-[11px] font-semibold tracking-[0.12em] text-brand-blue uppercase">
                0{index + 1}
              </span>
              <h3 className="mt-2 text-lg font-semibold text-brand-navy">{panel.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                {panel.description}
              </p>
            </div>
          </Reveal>
        ))}
      </div>
    </SectionContainer>
  )
}
