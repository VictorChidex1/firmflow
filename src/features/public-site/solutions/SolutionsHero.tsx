import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { DEMO_CTA } from '../layout/publicNav'
import { PageContainer } from '../shared/PageContainer'
import { SolutionsHeroPreview } from './visuals/SolutionsHeroPreview'

const PRICING_CTA = { label: 'View Pricing', to: '/pricing' } as const

/** Section 1 — Solutions hero (split-screen editorial + operational workflow composition). */
export function SolutionsHero() {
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
      aria-labelledby="solutions-hero-heading"
      className="relative scroll-mt-24 overflow-hidden border-b border-border bg-surface-default"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(65%_60%_at_82%_10%,var(--brand-blue-tint),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-24 size-[26rem] rounded-full bg-brand-blue-tint/70 blur-3xl"
      />

      <PageContainer className="relative py-14 sm:py-20 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12">
          <motion.div
            variants={container}
            initial="hidden"
            animate="visible"
            className="max-w-xl min-w-0"
          >
            <motion.div variants={item}>
              <p className="inline-flex items-center gap-2 rounded-full border border-brand-blue-border bg-brand-blue-tint/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-brand-blue uppercase">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
                Built for accounting &amp; bookkeeping firms
              </p>
            </motion.div>

            <motion.h1
              variants={item}
              id="solutions-hero-heading"
              className="mt-5 text-[36px] leading-[1.07] font-bold tracking-tight text-brand-navy sm:text-[46px] lg:text-[52px]"
            >
              Run a more organised firm,{' '}
              <span className="text-brand-blue">
                from the first enquiry to every client interaction.
              </span>
            </motion.h1>

            <motion.div
              variants={item}
              className="mt-5 max-w-lg space-y-3 text-base leading-relaxed text-text-secondary sm:text-[17px]"
            >
              <p>
                Managing an accounting or bookkeeping firm involves more than delivering financial
                services.
              </p>
              <p>
                Your team needs to attract and manage prospects, onboard new clients, collect
                documents, coordinate follow-ups and keep daily operations moving.
              </p>
              <p>
                FirmFlow brings these activities into one connected operational platform, giving
                your team a clearer way to work and your clients a better experience.
              </p>
            </motion.div>

            <motion.div
              variants={item}
              className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center"
            >
              <Button
                asChild
                size="lg"
                className="group h-12 rounded-full px-6 text-[15px] shadow-lg shadow-brand-blue/20"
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
                className="h-12 rounded-full border-border-strong px-6 text-[15px]"
              >
                <Link to={PRICING_CTA.to}>{PRICING_CTA.label}</Link>
              </Button>
            </motion.div>

            <motion.p variants={item} className="mt-6 text-xs leading-relaxed text-text-muted">
              Explore the live demo without creating an account. Sample data only.
            </motion.p>
          </motion.div>

          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 20, scale: 0.985 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            transition={
              reduceMotion ? { duration: 0 } : { duration: 0.6, ease: 'easeOut', delay: 0.14 }
            }
            className="relative min-w-0"
          >
            <div
              aria-hidden="true"
              className="absolute -inset-5 -z-10 rounded-[2.5rem] bg-[radial-gradient(60%_60%_at_65%_20%,var(--brand-blue-tint),transparent_72%)] blur-2xl"
            />
            <SolutionsHeroPreview />
          </motion.div>
        </div>
      </PageContainer>
    </section>
  )
}
