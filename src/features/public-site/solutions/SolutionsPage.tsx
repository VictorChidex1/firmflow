import { usePageMeta } from '@/lib/seo'

import { AccountingSolutionsSection } from './AccountingSolutionsSection'
import { BookkeepingSolutionsSection } from './BookkeepingSolutionsSection'
import { ClientExperienceSection } from './ClientExperienceSection'
import { ClientLifecycleSection } from './ClientLifecycleSection'
import { ConnectedWorkflowSection } from './ConnectedWorkflowSection'
import { DocumentCollectionSection } from './DocumentCollectionSection'
import { OperationalChallengesSection } from './OperationalChallengesSection'
import { SolutionsFaqFinalCta } from './SolutionsFaqFinalCta'
import { SolutionsHero } from './SolutionsHero'
import { TeamOperationsSection } from './TeamOperationsSection'
import { SOLUTIONS_DESCRIPTION, SOLUTIONS_TITLE } from './content'

/**
 * FirmFlow public Solutions page (/solutions) — ten sections in the approved
 * order, focused on business situations, practice types and real workflows.
 */
export function SolutionsPage() {
  usePageMeta({ title: SOLUTIONS_TITLE, description: SOLUTIONS_DESCRIPTION })

  return (
    <>
      <SolutionsHero />
      <OperationalChallengesSection />
      <BookkeepingSolutionsSection />
      <AccountingSolutionsSection />
      <ClientLifecycleSection />
      <DocumentCollectionSection />
      <TeamOperationsSection />
      <ClientExperienceSection />
      <ConnectedWorkflowSection />
      <SolutionsFaqFinalCta />
    </>
  )
}
