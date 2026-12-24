import { ArrowRight, Check } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import { PLAN_RECOMMENDATIONS } from './content'
import { DEMO_HREF } from './pricingCatalog'

/** Section 6 — which plan is right for your firm? */
export function PlanRecommendations() {
  return (
    <SectionContainer
      id="plan-fit"
      labelledBy="plan-fit-heading"
      className="scroll-mt-24 bg-surface-canvas"
    >
      <SectionHeading
        id="plan-fit-heading"
        eyebrow="Find your fit"
        title="Different firms have different operational needs."
        description="The right subscription depends on how your firm is structured, the number of clients you manage and the capacity your team needs."
      />

      <ul className="mt-10 grid gap-5 md:grid-cols-3">
        {PLAN_RECOMMENDATIONS.map((recommendation, index) => (
          <Reveal key={recommendation.planId} delay={index * 0.06} className="flex min-w-0">
            <div className="flex h-full w-full min-w-0 flex-col rounded-2xl border border-border bg-surface-default p-6">
              <h3 className="text-lg font-semibold tracking-tight text-brand-navy">
                {recommendation.name}
              </h3>
              <p className="mt-1 text-xs font-semibold tracking-[0.1em] text-brand-blue uppercase">
                A good fit if:
              </p>
              <ul className="mt-4 flex-1 space-y-2.5">
                {recommendation.fitPoints.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2 text-sm leading-relaxed text-text-secondary"
                  >
                    <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                      <Check className="size-2.5" aria-hidden="true" />
                    </span>
                    {point}
                  </li>
                ))}
              </ul>
              <Button asChild variant="outline" className="mt-6 w-full rounded-full">
                <Link to={recommendation.ctaHref}>{recommendation.ctaLabel}</Link>
              </Button>
            </div>
          </Reveal>
        ))}
      </ul>

      <p className="mt-7 text-center text-sm text-text-secondary">
        Not sure yet?{' '}
        <Link
          to={DEMO_HREF}
          className="inline-flex items-center gap-1 rounded-sm font-medium text-brand-blue underline underline-offset-4 hover:no-underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          Explore the live demo first
          <ArrowRight className="size-3.5" aria-hidden="true" />
        </Link>{' '}
        — no account required.
      </p>
    </SectionContainer>
  )
}
