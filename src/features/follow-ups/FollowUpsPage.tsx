import { Send } from 'lucide-react'

import { ModulePlaceholder } from '@/components/common/ModulePlaceholder'

export function FollowUpsPage() {
  return (
    <ModulePlaceholder
      title="Follow-ups"
      description="See when and how to next contact leads and clients, and record the outcome."
      icon={Send}
      note="Follow-up management arrives in Phase 6. No sample or fake records are shown here."
    />
  )
}
