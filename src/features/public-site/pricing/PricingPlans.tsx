import { Check } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

import { Reveal } from '../shared/Reveal'
import { SectionContainer } from '../shared/SectionContainer'
import { SectionHeading } from '../shared/SectionHeading'
import {
  PRICING_PLANS,
  formatUsd,
  getAnnualMonthlyEquivalent,
  getPlanSavingsPercent,
  getStandardPlans,
  type BillingInterval,
  type PricingPlan,
} from './pricingCatalog'

interface PricingPlansProps {
  billing: BillingInterval
}

function PlanPrice({ plan, billing }: { plan: PricingPlan; billing: BillingInterval }) {
  const reduceMotion = useReducedMotion() ?? false

  if (plan.requiresContact || plan.priceNote) {
    return <p className="text-xl leading-snug font-semibold text-brand-navy">{plan.priceNote}</p>
  }

  const amount = billing === 'annual' ? plan.annualPrice : plan.monthlyPrice
  if (amount === null) return null
  const period = billing === 'annual' ? '/ year' : '/ month'
  const equivalent = getAnnualMonthlyEquivalent(plan)
  const savings = getPlanSavingsPercent(plan)

  return (
    <div>
      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
        <motion.span
          key={`${plan.id}-${billing}`}
          initial={reduceMotion ? false : { opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.2, ease: 'easeOut' }}
          className="text-[38px] leading-none font-bold tracking-tight text-brand-navy tabular-nums"
        >
          {formatUsd(amount)}
        </motion.span>
        <span className="text-sm font-medium text-text-secondary">{period}</span>
      </div>
      {billing === 'annual' && equivalent !== null ? (
        <p className="mt-2 text-xs leading-relaxed text-text-muted">
          Equivalent to {formatUsd(equivalent, true)}/month, billed annually.
          {savings !== null ? ` Save ${savings}% with annual billing.` : ''}
        </p>
      ) : (
        <p className="mt-2 text-xs leading-relaxed text-text-muted">Billed monthly in USD.</p>
      )}
    </div>
  )
}

function PlanCard({ plan, billing }: { plan: PricingPlan; billing: BillingInterval }) {
  const highlighted = Boolean(plan.highlighted)
  const items = plan.enterpriseAreas ?? plan.highlights

  return (
    <li
      data-testid={`plan-card-${plan.id}`}
      className={cn(
        'flex min-w-0 flex-col rounded-2xl border p-5 sm:p-6',
        highlighted
          ? 'border-brand-blue-border bg-surface-default shadow-lg shadow-brand-blue/10 ring-1 ring-brand-blue/15'
          : 'border-border bg-surface-default',
      )}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-semibold tracking-tight text-brand-navy">{plan.name}</h3>
        {plan.badge ? (
          <span className="rounded-full border border-brand-blue-border bg-brand-blue-tint px-2.5 py-0.5 text-[10px] font-semibold whitespace-nowrap text-brand-blue">
            {plan.badge}
          </span>
        ) : null}
      </div>

      <p className="mt-2 text-[11px] font-semibold tracking-[0.1em] text-brand-blue uppercase">
        {plan.positioning}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-text-secondary">{plan.description}</p>

      <div className="mt-5 border-t border-border pt-5">
        <PlanPrice plan={plan} billing={billing} />
      </div>

      <ul className="mt-5 flex-1 space-y-2.5">
        {plan.enterpriseAreas ? (
          <li className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">
            Potential discussion areas
          </li>
        ) : null}
        {items.map((item) => (
          <li
            key={item}
            className="flex items-start gap-2 text-[13px] leading-snug text-text-secondary"
          >
            <span className="mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
              <Check className="size-2.5" aria-hidden="true" />
            </span>
            <span>{item}</span>
          </li>
        ))}
      </ul>

      <Button
        asChild
        variant={highlighted ? 'default' : 'outline'}
        className="mt-6 h-10 w-full rounded-full"
      >
        <Link to={plan.ctaHref}>{plan.ctaLabel}</Link>
      </Button>
    </li>
  )
}

/** Section 3 — Subscription plan cards driven entirely by PRICING_PLANS. */
export function PricingPlans({ billing }: PricingPlansProps) {
  const standards = getStandardPlans()
  const portalIncluded = standards.every((plan) => plan.includesClientPortal)

  return (
    <SectionContainer
      id="plans"
      labelledBy="plans-heading"
      className="scroll-mt-24 bg-surface-default"
    >
      <SectionHeading
        id="plans-heading"
        align="center"
        eyebrow="FirmFlow subscriptions"
        title="Choose the plan that works for your firm."
        description="Every FirmFlow plan is designed to help your firm organise its client operations. Choose the capacity and capabilities that match the way your team works."
      />

      <ul className="mt-11 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {PRICING_PLANS.map((plan, index) => (
          <Reveal key={plan.id} delay={index * 0.06} className="flex min-w-0">
            <PlanCard plan={plan} billing={billing} />
          </Reveal>
        ))}
      </ul>

      {portalIncluded ? (
        <p className="mx-auto mt-7 max-w-2xl text-center text-xs leading-relaxed text-text-muted">
          Client Portal access is included in all standard plans. Your clients do not need separate
          FirmFlow subscriptions.
        </p>
      ) : null}
    </SectionContainer>
  )
}
