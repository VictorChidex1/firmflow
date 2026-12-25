import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { CVDigitalsBrandVisual } from './visuals/CVDigitalsBrandVisual'

/**
 * Section 7 — Built by CV Digitals. The "Explore CV Digitals" CTA is omitted
 * because no verified CV Digitals destination exists in the repository.
 */
export function CVDigitalsSection() {
  return (
    <SectionContainer
      id="cv-digitals"
      labelledBy="cv-digitals-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,0.9fr)] lg:gap-14">
        <div className="min-w-0">
          <SectionHeading
            id="cv-digitals-heading"
            eyebrow="The company behind the product"
            title="FirmFlow is a product of CV Digitals."
          />

          <div className="mt-5 space-y-4 text-base leading-relaxed text-text-secondary">
            <p>CV Digitals is the software development company behind FirmFlow.</p>
            <p>
              We build digital products and custom software solutions around practical business
              needs.
            </p>
            <p>
              FirmFlow reflects our belief that technology should do more than provide a digital
              interface. It should help businesses organise their work, improve how processes
              connect and create better experiences for the people involved.
            </p>
            <p>
              We are developing FirmFlow with a clear focus: helping accounting and bookkeeping
              firms manage the operational side of their client relationships through a connected
              software platform.
            </p>
            <p>
              The product is part of our broader commitment to building technology that addresses
              real business challenges.
            </p>
          </div>

          <p className="mt-7 border-l-2 border-brand-blue pl-4 text-base leading-relaxed font-medium text-brand-navy sm:text-lg">
            We don&apos;t believe in building software simply because a feature can be built. We
            believe in understanding the problem that feature is supposed to solve.
          </p>
        </div>

        <Reveal className="min-w-0">
          <CVDigitalsBrandVisual />
        </Reveal>
      </div>
    </SectionContainer>
  )
}
