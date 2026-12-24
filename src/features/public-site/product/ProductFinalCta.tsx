import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { DEMO_CTA } from '../layout/publicNav'
import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'

const PRICING_CTA = { label: 'View Pricing', to: '/pricing' } as const

/** Section 12 — final conversion CTA. */
export function ProductFinalCta() {
  return (
    <SectionContainer
      id="final-cta"
      labelledBy="final-cta-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <Reveal className="rounded-2xl bg-brand-navy px-6 py-12 text-center sm:px-12 sm:py-14 lg:py-16">
        <p className="text-xs font-semibold tracking-[0.14em] text-brand-blue-border uppercase">
          A better way to run your firm
        </p>
        <h2
          id="final-cta-heading"
          className="mx-auto mt-3 max-w-3xl text-[28px] leading-tight font-bold tracking-tight text-white sm:text-[36px]"
        >
          Bring your firm&apos;s operations and client experience together.
        </h2>
        <div className="mx-auto mt-4 max-w-2xl space-y-2 text-sm leading-relaxed text-white/75 sm:text-base">
          <p>
            Give your team a more organised way to manage work and give your clients a better
            experience at every stage of the relationship.
          </p>
          <p>
            Explore FirmFlow and see how a connected operational platform can support the way your
            accounting firm works.
          </p>
        </div>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="group h-11 rounded-full bg-white px-6 text-[15px] text-brand-navy hover:bg-brand-blue-tint"
          >
            <Link to={DEMO_CTA.to}>
              {DEMO_CTA.label}
              <ArrowRight
                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
            className="h-11 rounded-full border-white/40 bg-transparent px-6 text-[15px] text-white hover:bg-white/10 hover:text-white"
          >
            <Link to={PRICING_CTA.to}>{PRICING_CTA.label}</Link>
          </Button>
        </div>

        <p className="mt-4 text-xs text-white/65">
          No registration is required to explore the live demo.
        </p>
      </Reveal>
    </SectionContainer>
  )
}
