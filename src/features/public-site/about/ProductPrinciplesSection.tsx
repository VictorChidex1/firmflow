import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { GUIDING_PRINCIPLES } from './content'

/** Section 8 — The principles that guide product decisions. */
export function ProductPrinciplesSection() {
  return (
    <SectionContainer
      id="principles"
      labelledBy="principles-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="principles-heading"
        eyebrow="What matters to us"
        title="The principles behind every product decision."
        description="The quality of a product is shaped by the decisions made while building it. These are the principles we want to carry into the development and evolution of FirmFlow."
      />

      <ol className="mt-10 grid gap-x-12 gap-y-9 md:grid-cols-2">
        {GUIDING_PRINCIPLES.map((principle, index) => (
          <li key={principle.index} className="border-t border-border pt-5">
            <Reveal delay={(index % 2) * 0.06}>
              <p className="text-[11px] font-semibold tracking-[0.12em] text-brand-blue uppercase">
                {principle.index}
              </p>
              <h3 className="mt-2 text-base font-semibold text-brand-navy">{principle.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                {principle.description}
              </p>
            </Reveal>
          </li>
        ))}
      </ol>
    </SectionContainer>
  )
}
