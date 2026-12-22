import { ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { ClientPortalPreview } from '../previews/ClientPortalPreview'
import { FirmWorkspacePreview } from '../previews/FirmWorkspacePreview'
import { PageContainer } from '../shared/PageContainer'
import { DEMO_CTA, TRIAL_CTA } from '../layout/publicNav'

/** Section 1 — Hero: proposition, audience, distinct primary/secondary CTAs, product preview. */
export function HeroSection() {
  return (
    <section
      id="hero"
      aria-labelledby="hero-heading"
      className="relative overflow-hidden border-b border-border bg-surface-default"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_85%_10%,var(--brand-blue-tint),transparent_70%)]"
      />
      <PageContainer className="relative py-14 sm:py-20 lg:py-24">
        <div className="grid items-center gap-10 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)] lg:gap-12">
          <div className="max-w-xl min-w-0 space-y-5">
            <p className="text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
              Operations software for accounting firms
            </p>
            <h1
              id="hero-heading"
              className="text-[36px] leading-[1.08] font-bold tracking-tight text-brand-navy sm:text-[46px] lg:text-[54px]"
            >
              Run your accounting firm with greater clarity and control.
            </h1>
            <p className="text-base leading-relaxed text-text-secondary sm:text-[17px]">
              Bring your leads, client onboarding, documents and daily operations together in one
              connected workspace. Give your team a better way to work and your clients a better
              experience.
            </p>
            <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center">
              <Button asChild size="lg" className="h-11 px-6 text-[15px]">
                <Link to={DEMO_CTA.to}>
                  {DEMO_CTA.label}
                  <ArrowRight className="size-4" aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline" className="h-11 px-6 text-[15px]">
                <Link to={TRIAL_CTA.to}>{TRIAL_CTA.label}</Link>
              </Button>
            </div>
            <p className="text-xs leading-relaxed text-text-muted">
              Explore the live demo without creating an account — sample data only. Product previews
              on this page are illustrative.
            </p>
          </div>

          <div className="relative min-w-0">
            <FirmWorkspacePreview />
            {/* Slight bottom-edge overlap only — the workspace dashboard stays fully readable. */}
            <ClientPortalPreview className="relative z-10 mt-4 w-full max-w-sm lg:-mt-6 lg:ml-auto lg:w-[66%] lg:max-w-none lg:shadow-lg" />
          </div>
        </div>
      </PageContainer>
    </section>
  )
}
