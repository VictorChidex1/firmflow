import { CircleAlert, RotateCcw } from 'lucide-react'
import type { ReactNode } from 'react'

import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface ErrorStateProps {
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
  action?: ReactNode
  className?: string
}

/**
 * Inline error panel for failed queries/operations. Never shows raw stack
 * traces, Firebase paths, or internal IDs (design §16.3).
 */
export function ErrorState({
  title = 'Something went wrong',
  description = 'The request could not be completed. Check your connection and try again.',
  onRetry,
  retryLabel = 'Try again',
  action,
  className,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={cn(
        'flex flex-col items-center justify-center gap-3 rounded-lg border border-state-danger/25 bg-state-danger-tint px-6 py-10 text-center',
        className,
      )}
    >
      <div className="flex size-12 items-center justify-center rounded-full bg-state-danger/10 text-state-danger">
        <CircleAlert className="size-6" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-base font-semibold text-brand-navy">{title}</p>
        <p className="mx-auto max-w-md text-sm leading-relaxed text-text-secondary">
          {description}
        </p>
      </div>
      {onRetry ? (
        <Button variant="outline" size="sm" onClick={onRetry}>
          <RotateCcw className="size-4" aria-hidden="true" />
          {retryLabel}
        </Button>
      ) : null}
      {action}
    </div>
  )
}
