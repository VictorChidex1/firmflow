import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'

/** Section 10 — final about CTA. */
export function AboutFinalCta() {
  return (
    <SectionContainer
      id="final-cta"
      labelledBy="about-final-cta-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <Reveal className="rounded-2xl bg-brand-navy px-6 py-12 text-center sm:px-12 sm:py-14 lg:py-16">
        <p className="text-xs font-semibold tracking-[0.14em] text-brand-blue-border uppercase">
          Discover FirmFlow
        </p>
        <h2
          id="about-final-cta-heading"
          className="mx-auto mt-3 max-w-3xl text-[28px] leading-tight font-bold tracking-tight text-white sm:text-[36px]"
        >
          See what a more organised way of running your firm could look like.
        </h2>
        <p className="mx-auto mt-4 max-w-2xl text-sm leading-relaxed text-white/75 sm:text-base">
          Explore the platform, understand how the Firm Workspace and Client Portal work together,
          and discover how FirmFlow is designed to support accounting and bookkeeping firms.
        </p>

        <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row sm:items-center">
          <Button
            asChild
            size="lg"
            className="group h-11 rounded-full bg-white px-6 text-[15px] text-brand-navy hover:bg-brand-blue-tint"
          >
            <Link to="/demo">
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
            <Link to="/pricing">View Pricing</Link>
          </Button>
        </div>

        <p className="mt-4 text-xs text-white/65">
          Explore the live demo without creating an account. Sample data only.
        </p>
      </Reveal>
    </SectionContainer>
  )
}
