import { useState } from 'react'

import { usePageMeta } from '@/lib/seo'

import { BillingSelector } from './BillingSelector'
import { IncludedCapabilities } from './IncludedCapabilities'
import { PlanComparison } from './PlanComparison'
import { PlanRecommendations } from './PlanRecommendations'
import { PricingFaq } from './PricingFaq'
import { PricingFinalCta } from './PricingFinalCta'
import { PricingHero } from './PricingHero'
import { PricingHowItWorks } from './PricingHowItWorks'
import { PricingNotes } from './PricingNotes'
import { PricingPlans } from './PricingPlans'
import { PRICING_DESCRIPTION, PRICING_TITLE, type BillingInterval } from './pricingCatalog'

/**
 * FirmFlow public Pricing page (/pricing) — ten sections in the approved order,
 * driven by the single PRICING_PLANS catalog and a working monthly/annual selector.
 */
export function PricingPage() {
  usePageMeta({ title: PRICING_TITLE, description: PRICING_DESCRIPTION })
  const [billing, setBilling] = useState<BillingInterval>('monthly')

  return (
    <>
      <PricingHero />
      <BillingSelector billing={billing} onBillingChange={setBilling} />
      <PricingPlans billing={billing} />
      <PlanComparison />
      <PricingHowItWorks />
      <PlanRecommendations />
      <IncludedCapabilities />
      <PricingFaq />
      <PricingFinalCta />
      <PricingNotes />
    </>
  )
}
