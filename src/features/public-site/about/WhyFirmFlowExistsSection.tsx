import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { OperationalProblemVisual } from './visuals/OperationalProblemVisual'

/** Section 2 — Why FirmFlow exists: the operational problem behind the product. */
export function WhyFirmFlowExistsSection() {
  return (
    <SectionContainer
      id="why-firmflow"
      labelledBy="why-firmflow-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="why-firmflow-heading"
            eyebrow="Why we exist"
            title="Running an accounting firm involves more than accounting."
          />

          <div className="mt-5 space-y-4 text-base leading-relaxed text-text-secondary">
            <p>Behind every client relationship is a collection of operational activities.</p>
            <p>
              An enquiry needs attention. A new client needs to be onboarded. Information needs to
              be collected. Documents need to be requested. Team members need to coordinate
              responsibilities. Outstanding activities need to be followed up.
            </p>
            <p>
              These processes are essential to how a firm operates, but they can become difficult to
              manage when they are scattered across spreadsheets, inboxes, messages and disconnected
              tools.
            </p>
            <p>We believe this part of running a firm deserves more thoughtful software.</p>
            <p>
              FirmFlow is being developed to bring those operational activities into a more
              structured and connected environment.
            </p>
          </div>

          <p className="mt-7 border-l-2 border-brand-blue pl-4 text-base leading-relaxed font-semibold text-brand-navy sm:text-lg">
            The problem isn&apos;t always the work itself. Sometimes, it&apos;s everything required
            to organise the work.
          </p>
        </div>

        <Reveal className="min-w-0 lg:pt-6">
          <OperationalProblemVisual />
        </Reveal>
      </div>
    </SectionContainer>
  )
}
