import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { DEMO_HREF, TRIAL_HREF } from './pricingCatalog'

/** Section 9 — final conversion CTA. */
export function PricingFinalCta() {
  return (
    <SectionContainer
      id="final-cta"
      labelledBy="pricing-final-cta-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <Reveal className="rounded-2xl bg-brand-navy px-6 py-12 text-center sm:px-12 sm:py-14 lg:py-16">
        <p className="text-xs font-semibold tracking-[0.14em] text-brand-blue-border uppercase">
          Ready to get organised?
        </p>
        <h2
          id="pricing-final-cta-heading"
          className="mx-auto mt-3 max-w-3xl text-[28px] leading-tight font-bold tracking-tight text-white sm:text-[36px]"
        >
          Give your firm a better way to manage its operations.
        </h2>
        <div className="mx-auto mt-4 max-w-2xl space-y-2 text-sm leading-relaxed text-white/75 sm:text-base">
          <p>
            Bring your leads, client onboarding, documents and daily operations together in one
            connected platform.
          </p>
          <p>Explore FirmFlow and find the subscription that fits the way your firm works.</p>
        </div>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="group h-11 rounded-full bg-white px-6 text-[15px] text-brand-navy hover:bg-brand-blue-tint"
          >
            <Link to={DEMO_HREF}>
              Explore Live Demo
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
            <Link to={TRIAL_HREF}>Start Free Trial</Link>
          </Button>
        </div>

        <p className="mt-4 text-xs text-white/65">
          No registration is required to explore the live demo.
        </p>
      </Reveal>
    </SectionContainer>
  )
}
