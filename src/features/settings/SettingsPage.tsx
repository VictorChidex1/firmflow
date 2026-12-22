import { Settings } from 'lucide-react'

import { ModulePlaceholder } from '@/components/common/ModulePlaceholder'

export function SettingsPage() {
  return (
    <ModulePlaceholder
      title="Settings"
      description="Manage firm details, timezone, data export, and account controls."
      icon={Settings}
      note="Firm settings arrive in Phase 3. No sample or fake records are shown here."
    />
  )
}
