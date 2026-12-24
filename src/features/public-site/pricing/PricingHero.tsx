import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { PageContainer } from '../shared/PageContainer'
import { DEMO_HREF, PRICING_PLANS, TRIAL_HREF, getAnnualDiscountPercent } from './pricingCatalog'

/** Section 1 — Pricing hero (compact editorial header + subtle plan preview strip). */
export function PricingHero() {
  const reduceMotion = useReducedMotion() ?? false

  const container: Variants = reduceMotion
    ? { hidden: {}, visible: {} }
    : { hidden: {}, visible: { transition: { staggerChildren: 0.08, delayChildren: 0.04 } } }

  const item: Variants = reduceMotion
    ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } }
    : {
        hidden: { opacity: 0, y: 14 },
        visible: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
      }

  return (
    <section
      id="hero"
      aria-labelledby="pricing-hero-heading"
      className="relative scroll-mt-24 overflow-hidden border-b border-border bg-surface-default"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(65%_55%_at_50%_0%,var(--brand-blue-tint),transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-28 -left-24 size-[24rem] rounded-full bg-brand-blue-tint/70 blur-3xl"
      />

      <PageContainer className="relative pt-14 pb-12 sm:pt-18 sm:pb-14 lg:pt-20 lg:pb-16">
        <motion.div
          variants={container}
          initial="hidden"
          animate="visible"
          className="mx-auto max-w-3xl space-y-5 text-center"
        >
          <motion.p
            variants={item}
            className="inline-flex items-center gap-2 rounded-full border border-brand-blue-border bg-brand-blue-tint/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-brand-blue uppercase"
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
            Simple, transparent pricing
          </motion.p>

          <motion.h1
            variants={item}
            id="pricing-hero-heading"
            className="mx-auto max-w-3xl text-[34px] leading-[1.07] font-bold tracking-tight text-brand-navy sm:text-[46px] lg:text-[54px]"
          >
            The right tools to run your firm.{' '}
            <span className="text-brand-blue">A plan that fits the way you work.</span>
          </motion.h1>

          <motion.div
            variants={item}
            className="mx-auto max-w-2xl space-y-3 text-base leading-relaxed text-text-secondary sm:text-[17px]"
          >
            <p>
              Whether you&apos;re building a more organised bookkeeping practice or managing an
              established accounting firm, FirmFlow gives your team the tools to manage leads,
              onboard clients, coordinate documents and organise daily operations.
            </p>
            <p>
              Choose a subscription that fits your firm&apos;s needs and grow into more capacity as
              your operations evolve.
            </p>
          </motion.div>

          <motion.div
            variants={item}
            className="flex flex-col items-center justify-center gap-3 pt-1 sm:flex-row"
          >
            <Button
              asChild
              size="lg"
              className="group h-12 rounded-full px-7 text-[15px] shadow-lg shadow-brand-blue/20"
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
              className="h-12 rounded-full border-border-strong px-7 text-[15px]"
            >
              <Link to={TRIAL_HREF}>Start Free Trial</Link>
            </Button>
          </motion.div>

          <motion.p variants={item} className="text-sm font-medium text-text-secondary">
            Transparent USD pricing. Monthly and annual billing options.
          </motion.p>
          <motion.p variants={item} className="text-xs text-text-muted">
            Explore the live demo without creating an account. Sample data only.
          </motion.p>
        </motion.div>

        {/* Subtle product/pricing interface preview strip */}
        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            reduceMotion ? { duration: 0 } : { duration: 0.55, ease: 'easeOut', delay: 0.18 }
          }
          className="mx-auto mt-9 max-w-2xl"
        >
          <div className="flex flex-wrap items-center justify-center gap-x-2.5 gap-y-2 rounded-2xl border border-border bg-surface-canvas/80 px-4 py-2.5 shadow-xs backdrop-blur-sm">
            <span className="text-[11px] font-semibold tracking-wide text-text-muted uppercase">
              FirmFlow subscriptions · USD
            </span>
            <span aria-hidden="true" className="hidden h-4 w-px bg-border sm:block" />
            <ul className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1">
              {PRICING_PLANS.map((plan) => (
                <li
                  key={plan.id}
                  className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-default px-2.5 py-1 text-[11px] font-medium text-text-secondary"
                >
                  {plan.name}
                  {plan.highlighted ? (
                    <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
                  ) : null}
                </li>
              ))}
            </ul>
            <span className="w-full text-center text-[11px] text-text-muted sm:w-auto">
              Monthly &amp; annual billing · Save {getAnnualDiscountPercent()}% annually
            </span>
          </div>
        </motion.div>
      </PageContainer>
    </section>
  )
}
