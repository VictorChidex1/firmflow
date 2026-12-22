import { ClipboardList } from 'lucide-react'

import { ModulePlaceholder } from '@/components/common/ModulePlaceholder'

export function OnboardingPage() {
  return (
    <ModulePlaceholder
      title="Onboarding"
      description="Run repeatable onboarding checklists with required steps, owners, due dates, and blockers."
      icon={ClipboardList}
      note="Onboarding templates and checklists arrive in Phase 5. No sample or fake records are shown here."
    />
  )
}
