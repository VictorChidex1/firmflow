import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { HOW_IT_WORKS_STEPS } from './content'

/** Section 8 — How FirmFlow Works: three-step journey. */
export function HowItWorksSection() {
  return (
    <SectionContainer
      id="how-it-works"
      labelledBy="how-it-works-heading"
      className="bg-surface-canvas"
    >
      <SectionHeading
        id="how-it-works-heading"
        align="center"
        eyebrow="How FirmFlow works"
        title="From firm setup to client collaboration in three steps."
        description="A simple sequence that mirrors how accounting and bookkeeping firms actually bring on and serve clients."
      />

      <ol className="mt-10 grid gap-5 md:grid-cols-3">
        {HOW_IT_WORKS_STEPS.map((step, index) => (
          <li key={step.title} className="rounded-xl border border-border bg-surface-default p-6">
            <span className="inline-flex items-center gap-2 rounded-full border border-brand-blue-border bg-brand-blue-tint px-2.5 py-1 text-xs font-semibold text-brand-blue">
              Step {index + 1}
            </span>
            <h3 className="mt-4 text-lg font-semibold text-brand-navy">{step.title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">{step.description}</p>
          </li>
        ))}
      </ol>
    </SectionContainer>
  )
}
