import { HOME_TITLE, usePageTitle } from '@/lib/seo'

import { AutomationSection } from './AutomationSection'
import { ClientPortalSection } from './ClientPortalSection'
import { FaqFinalCtaSection } from './FaqFinalCtaSection'
import { FirmWorkspaceSection } from './FirmWorkspaceSection'
import { HeroSection } from './HeroSection'
import { HowItWorksSection } from './HowItWorksSection'
import { ProblemSection } from './ProblemSection'
import { SecurityTrustSection } from './SecurityTrustSection'
import { SolutionSection } from './SolutionSection'
import { VisibilitySection } from './VisibilitySection'

/**
 * FirmFlow public homepage — exactly ten sections in the approved order
 * (Public Website Phase 1). Header and footer are shared site chrome.
 */
export function HomePage() {
  usePageTitle(HOME_TITLE)

  return (
    <>
      <HeroSection />
      <ProblemSection />
      <SolutionSection />
      <FirmWorkspaceSection />
      <ClientPortalSection />
      <AutomationSection />
      <VisibilitySection />
      <HowItWorksSection />
      <SecurityTrustSection />
      <FaqFinalCtaSection />
    </>
  )
}
