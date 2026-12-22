import { ShieldAlert } from 'lucide-react'
import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface PermissionStateProps {
  title?: string
  description?: string
  action?: ReactNode
  className?: string
}

/**
 * Shown when the user is authenticated but not authorized for a record or
 * screen. Distinct from an empty state — never pretend there are no records.
 */
export function PermissionState({
  title = "You don't have access to this information",
  description = 'Contact your firm administrator if you think this is a mistake.',
  action,
  className,
}: PermissionStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-border bg-surface-default px-6 py-12 text-center',
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-surface-subtle text-text-secondary">
        <ShieldAlert className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-base font-semibold text-brand-navy">{title}</p>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-text-secondary">
          {description}
        </p>
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  )
}
