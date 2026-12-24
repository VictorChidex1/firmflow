import { usePageMeta } from '@/lib/seo'

import { ClientOnboardingSection } from './ClientOnboardingSection'
import { ClientPortalSection } from './ClientPortalSection'
import { ConnectedWorkspacesSection } from './ConnectedWorkspacesSection'
import { DocumentManagementSection } from './DocumentManagementSection'
import { FirmWorkspaceSection } from './FirmWorkspaceSection'
import { LeadManagementSection } from './LeadManagementSection'
import { OperationalVisibilitySection } from './OperationalVisibilitySection'
import { ProductFaqSection } from './ProductFaqSection'
import { ProductFinalCta } from './ProductFinalCta'
import { ProductHero } from './ProductHero'
import { SecuritySection } from './SecuritySection'
import { WorkflowAutomationSection } from './WorkflowAutomationSection'
import { PRODUCT_DESCRIPTION, PRODUCT_TITLE } from './content'

/**
 * FirmFlow public Product page (/product) — twelve sections in the approved
 * order telling the connected-platform story from hero to final CTA.
 */
export function ProductPage() {
  usePageMeta({ title: PRODUCT_TITLE, description: PRODUCT_DESCRIPTION })

  return (
    <>
      <ProductHero />
      <ConnectedWorkspacesSection />
      <FirmWorkspaceSection />
      <ClientPortalSection />
      <LeadManagementSection />
      <ClientOnboardingSection />
      <DocumentManagementSection />
      <WorkflowAutomationSection />
      <OperationalVisibilitySection />
      <SecuritySection />
      <ProductFaqSection />
      <ProductFinalCta />
    </>
  )
}
