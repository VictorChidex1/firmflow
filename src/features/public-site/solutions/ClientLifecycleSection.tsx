import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { ClientLifecycleDiagram } from './visuals/ClientLifecycleDiagram'

/** Section 5 — the complete client lifecycle workflow. */
export function ClientLifecycleSection() {
  return (
    <SectionContainer
      id="client-lifecycle"
      labelledBy="client-lifecycle-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="client-lifecycle-heading"
        align="center"
        eyebrow="From first enquiry to ongoing client work"
        title="Connect the stages of your client relationships in one operational workflow."
        description="A client relationship does not begin when work is delivered. It starts with an enquiry and continues through onboarding, document collection, communication and ongoing service activities. FirmFlow helps your firm organise the operational stages surrounding that relationship."
      />

      <Reveal className="mt-12">
        <ClientLifecycleDiagram />
      </Reveal>

      <p className="mx-auto mt-10 max-w-2xl text-center text-base leading-relaxed font-medium text-brand-navy">
        From the first conversation to ongoing client coordination, FirmFlow helps your team
        maintain a more connected operational process.
      </p>
    </SectionContainer>
  )
}
