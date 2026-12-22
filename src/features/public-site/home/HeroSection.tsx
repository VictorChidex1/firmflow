import { ArrowRight, Check } from 'lucide-react'
import { motion, useReducedMotion, type Variants } from 'motion/react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { DEMO_CTA, TRIAL_CTA } from '../layout/publicNav'
import { PageContainer } from '../shared/PageContainer'
import { HeroProductStage } from './HeroProductStage'

const HERO_HIGHLIGHTS = [
  'Live demo — no account needed',
  'Firm Workspace + Client Portal',
  'Firm-scoped access & roles',
] as const

/** Section 1 — Hero: proposition, audience, distinct CTAs, interactive product stage. */
export function HeroSection() {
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

  const stage: Variants = reduceMotion
    ? { hidden: { opacity: 1, y: 0 }, visible: { opacity: 1, y: 0 } }
    : {
        hidden: { opacity: 0, y: 18 },
        visible: {
          opacity: 1,
          y: 0,
          transition: { duration: 0.55, ease: 'easeOut', delay: 0.12 },
        },
      }

  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border bg-surface-default"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(65%_60%_at_82%_10%,var(--brand-blue-tint),transparent_70%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 -left-24 size-[26rem] rounded-full bg-brand-blue-tint/70 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--border-default) 1px, transparent 1px), linear-gradient(to bottom, var(--border-default) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 75% 65% at 50% 0%, black, transparent)',
          WebkitMaskImage: 'radial-gradient(ellipse 75% 65% at 50% 0%, black, transparent)',
        }}
      />

      <PageContainer className="relative py-14 sm:py-20 lg:py-20">
        <div className="grid items-center gap-12 lg:grid-cols-[minmax(0,0.94fr)_minmax(0,1.06fr)] lg:gap-12">
          <motion.div
            variants={container}
            initial="hidden"
            animate="visible"
            className="max-w-xl min-w-0"
          >
            <motion.div variants={item}>
              <p className="inline-flex items-center gap-2 rounded-full border border-brand-blue-border bg-brand-blue-tint/80 px-3.5 py-1.5 text-[11px] font-semibold tracking-[0.14em] text-brand-blue uppercase">
                <span aria-hidden="true" className="size-1.5 rounded-full bg-brand-blue" />
                Operations software for accounting firms
              </p>
            </motion.div>

            <motion.h1
              variants={item}
              id="hero-heading"
              className="mt-5 text-[36px] leading-[1.06] font-bold tracking-tight text-brand-navy sm:text-[48px] lg:text-[56px]"
            >
              Run your accounting firm with{' '}
              <span className="text-brand-blue">greater clarity and control.</span>
            </motion.h1>

            <motion.p
              variants={item}
              className="mt-5 max-w-lg text-base leading-relaxed text-text-secondary sm:text-[17px]"
            >
              Bring your leads, client onboarding, documents and daily operations together in one
              connected workspace. Give your team a better way to work and your clients a better
              experience.
            </motion.p>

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
                <Link to={TRIAL_CTA.to}>{TRIAL_CTA.label}</Link>
              </Button>
            </motion.div>

            <motion.ul
              variants={item}
              aria-label="Platform highlights"
              className="mt-7 flex flex-wrap gap-x-5 gap-y-2"
            >
              {HERO_HIGHLIGHTS.map((highlight) => (
                <li
                  key={highlight}
                  className="flex items-center gap-1.5 text-[13px] font-medium text-text-secondary"
                >
                  <span className="flex size-4 items-center justify-center rounded-full bg-brand-blue-tint text-brand-blue">
                    <Check className="size-2.5" aria-hidden="true" />
                  </span>
                  {highlight}
                </li>
              ))}
            </motion.ul>
          </motion.div>

          <motion.div
            variants={stage}
            initial="hidden"
            animate="visible"
            className="relative min-w-0"
          >
            <HeroProductStage />
          </motion.div>
        </div>
      </PageContainer>
    </section>
  )
}
