import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { AUDIENCES } from './content'

/** Section 6 — Who we build for: bookkeeping, accounting and growing teams. */
export function WhoWeBuildForSection() {
  return (
    <SectionContainer
      id="who-we-serve"
      labelledBy="who-we-serve-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="who-we-serve-heading"
        eyebrow="Who we serve"
        title="Built for the firms behind important client work."
        description={
          <>
            <span className="block">
              FirmFlow is designed primarily for accounting and bookkeeping firms that want a more
              organised way to manage their client operations.
            </span>
            <span className="mt-2 block">
              We understand that different practices may have different service models, team
              structures and workflows.
            </span>
            <span className="mt-2 block">
              Our focus is on supporting the operational activities that many of these firms share.
            </span>
          </>
        }
      />

      <div className="mt-10 grid gap-5 md:grid-cols-3">
        {AUDIENCES.map((audience, index) => (
          <Reveal key={audience.index} delay={index * 0.06} className="h-full">
            <div className="h-full rounded-2xl border border-border bg-surface-default p-6">
              <p className="text-[11px] font-semibold tracking-[0.12em] text-brand-blue uppercase">
                {audience.index}
              </p>
              <h3 className="mt-2 text-lg font-semibold text-brand-navy">{audience.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">
                {audience.description}
              </p>
            </div>
          </Reveal>
        ))}
      </div>

      <p className="mt-9 max-w-3xl border-l-2 border-brand-blue pl-4 text-base leading-relaxed font-medium text-brand-navy sm:text-lg">
        Our focus is not to replace the professional expertise accounting firms provide. It is to
        help organise the operational work that supports it.
      </p>
    </SectionContainer>
  )
}
