import { ListChecks } from 'lucide-react'

import { ModulePlaceholder } from '@/components/common/ModulePlaceholder'

export function TasksPage() {
  return (
    <ModulePlaceholder
      title="Tasks"
      description="Track internal work, owners, priority, and due dates."
      icon={ListChecks}
      note="Task management arrives in Phase 6. No sample or fake records are shown here."
    />
  )
}
