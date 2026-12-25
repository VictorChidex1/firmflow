import { ArrowLeftRight, Building2, ListChecks } from 'lucide-react'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { FUTURE_FOCUS_AREAS } from './content'
import { FutureVisionVisual } from './visuals/FutureVisionVisual'

const FOCUS_ICONS = [ListChecks, Building2, ArrowLeftRight]

/** Section 9 — Where we're going: long-term direction without roadmap promises. */
export function FutureVisionSection() {
  return (
    <SectionContainer
      id="future-vision"
      labelledBy="future-vision-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="future-vision-heading"
        eyebrow="The road ahead"
        title="We're building towards a more connected way for firms and clients to work together."
        description={
          <>
            <span className="block">
              FirmFlow is being developed with a long-term product vision.
            </span>
            <span className="mt-2 block">
              We want to create an operational platform that supports the different stages of a
              firm&apos;s client relationships, from the first enquiry through onboarding and
              ongoing coordination.
            </span>
            <span className="mt-2 block">
              That means continuing to think carefully about how teams manage work, how clients
              interact with their firms and how the underlying technology supports those
              experiences.
            </span>
            <span className="mt-2 block">
              As the product evolves, our focus remains the same: practical capabilities, thoughtful
              user experiences and reliable software built around real operational needs.
            </span>
          </>
        }
      />

      <Reveal className="mt-10 max-w-4xl">
        <FutureVisionVisual />
      </Reveal>

      <ul className="mt-10 grid gap-6 md:grid-cols-3">
        {FUTURE_FOCUS_AREAS.map((area, index) => {
          const Icon = FOCUS_ICONS[index] ?? ListChecks
          return (
            <li key={area.id}>
              <Reveal delay={index * 0.06}>
                <span className="flex size-9 items-center justify-center rounded-lg bg-brand-blue-tint text-brand-blue">
                  <Icon className="size-4" aria-hidden="true" />
                </span>
                <h3 className="mt-3 text-base font-semibold text-brand-navy">{area.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                  {area.description}
                </p>
              </Reveal>
            </li>
          )
        })}
      </ul>

      <p className="mx-auto mt-10 max-w-3xl text-center text-base leading-relaxed font-semibold text-brand-navy sm:text-lg">
        We are not building another dashboard for firms to look at. We are building a better way to
        organise the work behind their client relationships.
      </p>
    </SectionContainer>
  )
}
