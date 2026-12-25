import { ArrowRight } from 'lucide-react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { PageContainer } from '../shared/PageContainer'
import { AboutHeroVisual } from './visuals/AboutHeroVisual'

/** Section 1 — About hero: brand story, CTAs and connected-workspace composition. */
export function AboutHero() {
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
      aria-labelledby="about-hero-heading"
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
            About FirmFlow
          </motion.p>

          <motion.h1
            variants={item}
            id="about-hero-heading"
            className="mx-auto max-w-3xl text-[34px] leading-[1.07] font-bold tracking-tight text-brand-navy sm:text-[46px] lg:text-[52px]"
          >
            We&apos;re building a <span className="text-brand-blue">better way</span> for accounting
            firms to run their operations.
          </motion.h1>

          <motion.div
            variants={item}
            className="mx-auto max-w-2xl space-y-3 text-base leading-relaxed text-text-secondary sm:text-[17px]"
          >
            <p>
              FirmFlow was created around a simple idea: accounting and bookkeeping firms deserve
              better tools for managing the operational work that happens around every client
              relationship.
            </p>
            <p>
              From managing enquiries and onboarding new clients to collecting documents and
              coordinating daily activities, FirmFlow brings these processes into one connected
              environment.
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
              <Link to="/product">
                Explore the Product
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
              <Link to="/demo">Explore Live Demo</Link>
            </Button>
          </motion.div>

          <motion.p variants={item} className="text-xs text-text-muted sm:text-sm">
            Built by CV Digitals for the people behind accounting and bookkeeping firms.
          </motion.p>
        </motion.div>

        <motion.div
          initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={
            reduceMotion ? { duration: 0 } : { duration: 0.55, ease: 'easeOut', delay: 0.2 }
          }
          className="mx-auto mt-12 max-w-5xl"
        >
          <AboutHeroVisual />
        </motion.div>
      </PageContainer>
    </section>
  )
}
