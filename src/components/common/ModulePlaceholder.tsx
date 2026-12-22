import type { LucideIcon } from 'lucide-react'

import { EmptyState } from '@/components/feedback/EmptyState'
import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent } from '@/components/ui/card'

interface ModulePlaceholderProps {
  title: string
  description: string
  icon: LucideIcon
  note: string
}

/** Honest placeholder for a module that is not implemented yet — no fake records. */
export function ModulePlaceholder({ title, description, icon, note }: ModulePlaceholderProps) {
  return (
    <div className="space-y-6">
      <PageHeader title={title} description={description} />
      <Card>
        <CardContent>
          <EmptyState icon={icon} title="Not implemented yet" description={note} />
        </CardContent>
      </Card>
    </div>
  )
}
