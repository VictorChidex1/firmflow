import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { PHILOSOPHY_PRINCIPLES } from './content'
import { ProductPhilosophyVisual } from './visuals/ProductPhilosophyVisual'

/** Section 5 — Product philosophy: workflow-first thinking and numbered principles. */
export function ProductPhilosophySection() {
  return (
    <SectionContainer
      id="philosophy"
      labelledBy="philosophy-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <div className="grid items-start gap-10 lg:grid-cols-[minmax(0,0.95fr)_minmax(0,1.05fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="philosophy-heading"
            eyebrow="How we think about software"
            title="We believe useful software should make work clearer, not more complicated."
          />

          <div className="mt-5 space-y-4 text-base leading-relaxed text-text-secondary">
            <p>Building software is not simply about adding more features.</p>
            <p>
              A product can have dozens of capabilities and still make everyday work difficult if
              those capabilities do not connect to the way people actually operate.
            </p>
            <p>Our approach to FirmFlow starts with understanding the workflow.</p>
            <p>
              What information does the firm need? What should happen next? Who is responsible? What
              does the client need to provide? How should the team understand progress?
            </p>
            <p>
              These questions influence how we think about product structure, user experience and
              engineering decisions.
            </p>
            <p>
              We want FirmFlow to be practical, understandable and useful in the real operating
              environment of accounting and bookkeeping firms.
            </p>
          </div>

          <Reveal className="mt-7">
            <ProductPhilosophyVisual />
          </Reveal>
        </div>

        <ol className="min-w-0 divide-y divide-border border-y border-border">
          {PHILOSOPHY_PRINCIPLES.map((principle, index) => (
            <li key={principle.index}>
              <Reveal delay={index * 0.05} className="flex gap-5 py-5 sm:py-6">
                <span className="w-8 shrink-0 pt-0.5 text-xs font-semibold tracking-[0.08em] text-brand-blue tabular-nums">
                  {principle.index}
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-semibold text-brand-navy">{principle.title}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-text-secondary">
                    {principle.description}
                  </p>
                </div>
              </Reveal>
            </li>
          ))}
        </ol>
      </div>
    </SectionContainer>
  )
}
