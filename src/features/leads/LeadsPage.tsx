import { Target } from 'lucide-react'

import { ModulePlaceholder } from '@/components/common/ModulePlaceholder'

export function LeadsPage() {
  return (
    <ModulePlaceholder
      title="Leads"
      description="Track prospects from first contact to a qualified opportunity, with clear owners and next actions."
      icon={Target}
      note="Lead management arrives in Phase 4. No sample or fake records are shown here."
    />
  )
}
