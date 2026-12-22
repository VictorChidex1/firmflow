import { Building2 } from 'lucide-react'

import { ModulePlaceholder } from '@/components/common/ModulePlaceholder'

export function ClientsPage() {
  return (
    <ModulePlaceholder
      title="Clients"
      description="Keep client records, relationship owners, and operational status in one place."
      icon={Building2}
      note="Client records and lead conversion arrive in Phase 5. No sample or fake records are shown here."
    />
  )
}
