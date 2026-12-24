import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { DEMO_CTA } from '../layout/publicNav'
import { PageContainer } from '../shared/PageContainer'
import { ClientPortalDashboardPreview } from './visuals/ClientPortalDashboardPreview'
import { FirmWorkspaceDashboardPreview } from './visuals/FirmWorkspaceDashboardPreview'

const PRICING_CTA = { label: 'View Pricing', to: '/pricing' } as const

/**
 * Product page hero — editorial centered introduction followed by a product
 * showcase (Firm Workspace dominant, Client Portal as a connected secondary
 * preview). Distinct composition from the homepage split hero.
 */
export function ProductHero() {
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
      aria-labelledby="product-hero-heading"
      className="relative scroll-mt-24 overflow-hidden border-b border-border bg-surface-default"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(70%_55%_at_50%_0%,var(--brand-blue-tint),transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-32 right-[-8rem] size-[28rem] rounded-full bg-brand-blue-tint/70 blur-3xl"
      />

      <PageContainer className="relative pt-14 pb-12 sm:pt-20 sm:pb-16 lg:pt-24 lg:pb-20">
        <motion.div
          variants={container}
          initial="hidden"
          animate="visible"
          className="mx-auto max-w-4xl space-y-5 text-center"
        >
          <motion.p
            variants={item}
            className="inline-flex items-center gap-2 rounded-full border border-brand-blue-border bg-brand-blue-tint/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.16em] text-brand-blue uppercase"
          >
            <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
            Introducing FirmFlow
          </motion.p>

          <motion.h1
            variants={item}
            id="product-hero-heading"
            className="mx-auto max-w-4xl text-[36px] leading-[1.06] font-bold tracking-tight text-brand-navy sm:text-[50px] lg:text-[58px]"
          >
            Everything your accounting firm needs to stay{' '}
            <span className="text-brand-blue">organised, connected and in control.</span>
          </motion.h1>

          <motion.div
            variants={item}
            className="mx-auto max-w-2xl space-y-3 text-base leading-relaxed text-text-secondary sm:text-[17px]"
          >
            <p>
              FirmFlow brings your leads, client onboarding, documents, follow-ups and daily
              operations together in one connected platform.
            </p>
            <p>
              Give your team a clearer way to manage work and give your clients a better experience
              from the moment they engage your firm.
            </p>
          </motion.div>

          <motion.div
            variants={item}
            className="flex flex-col items-center justify-center gap-3 pt-2 sm:flex-row"
          >
            <Button
              asChild
              size="lg"
              className="group h-12 rounded-full px-7 text-[15px] shadow-lg shadow-brand-blue/20"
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
              className="h-12 rounded-full border-border-strong px-7 text-[15px]"
            >
              <Link to={PRICING_CTA.to}>{PRICING_CTA.label}</Link>
            </Button>
          </motion.div>

          <motion.p
            variants={item}
            className="mx-auto max-w-xl text-xs leading-relaxed text-text-muted"
          >
            Explore the live product experience without creating an account. The public demo uses
            illustrative sample data.
          </motion.p>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 24, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            reduceMotion ? { duration: 0 } : { duration: 0.6, ease: 'easeOut', delay: 0.16 }
          }
          className="relative mx-auto mt-12 max-w-5xl sm:mt-14"
        >
          <div
            aria-hidden="true"
            className="absolute -inset-6 -z-10 rounded-[2.5rem] bg-[radial-gradient(60%_60%_at_60%_15%,var(--brand-blue-tint),transparent_72%)] blur-2xl"
          />
          <div className="relative rounded-[1.5rem] border border-brand-blue-border/70 bg-surface-default/75 p-2.5 shadow-[0_40px_80px_-42px_rgba(3,16,41,0.45)] backdrop-blur-sm sm:p-4">
            <div className="flex flex-wrap items-center justify-between gap-2 px-1 pb-3">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-canvas px-2.5 py-1 text-[11px] font-medium text-text-secondary">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
                Firm Workspace — your team
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface-canvas px-2.5 py-1 text-[11px] font-medium text-text-secondary">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-state-success" />
                Client Portal — your clients
              </span>
            </div>

            <FirmWorkspaceDashboardPreview />

            <motion.div
              className="relative z-10 mt-4 lg:-mt-4 lg:ml-auto lg:w-[54%]"
              initial={reduceMotion ? false : { opacity: 0, y: 22, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={
                reduceMotion ? { duration: 0 } : { duration: 0.55, ease: 'easeOut', delay: 0.3 }
              }
            >
              <ClientPortalDashboardPreview className="w-full lg:shadow-xl" />
            </motion.div>
          </div>
        </motion.div>
      </PageContainer>
    </section>
  )
}
