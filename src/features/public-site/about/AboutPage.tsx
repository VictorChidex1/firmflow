import { usePageMeta } from '@/lib/seo'

import { AboutFinalCta } from './AboutFinalCta'
import { AboutHero } from './AboutHero'
import { CVDigitalsSection } from './CVDigitalsSection'
import { FutureVisionSection } from './FutureVisionSection'
import { ProductPhilosophySection } from './ProductPhilosophySection'
import { ProductPrinciplesSection } from './ProductPrinciplesSection'
import { VisionSection } from './VisionSection'
import { WhatWereBuildingSection } from './WhatWereBuildingSection'
import { WhoWeBuildForSection } from './WhoWeBuildForSection'
import { WhyFirmFlowExistsSection } from './WhyFirmFlowExistsSection'
import { ABOUT_DESCRIPTION, ABOUT_TITLE } from './content'

/**
 * FirmFlow public About page (/about) — ten sections in the approved order:
 * why FirmFlow exists, the vision, the connected workspaces, product
 * philosophy, audiences, CV Digitals, principles, direction and final CTA.
 */
export function AboutPage() {
  usePageMeta({ title: ABOUT_TITLE, description: ABOUT_DESCRIPTION })

  return (
    <>
      <AboutHero />
      <WhyFirmFlowExistsSection />
      <VisionSection />
      <WhatWereBuildingSection />
      <ProductPhilosophySection />
      <WhoWeBuildForSection />
      <CVDigitalsSection />
      <ProductPrinciplesSection />
      <FutureVisionSection />
      <AboutFinalCta />
    </>
  )
}
