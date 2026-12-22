import { Users } from 'lucide-react'

import { ModulePlaceholder } from '@/components/common/ModulePlaceholder'

export function TeamPage() {
  return (
    <ModulePlaceholder
      title="Team"
      description="Manage firm members, roles, invitations, and access status."
      icon={Users}
      note="Team and membership management arrives in Phase 3. No sample or fake records are shown here."
    />
  )
}
