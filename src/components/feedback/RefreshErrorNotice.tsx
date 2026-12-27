import { RefreshCw } from 'lucide-react'

import { Button } from '@/components/ui/button'

interface RefreshErrorNoticeProps {
  message?: string
  onRetry: () => void
}

/**
 * Non-blocking notice shown when cached data remains visible but a background
 * or manual refresh failed. Keeps the cached content instead of wiping the page.
 */
export function RefreshErrorNotice({
  message = 'Could not refresh this data. Showing the last loaded results.',
  onRetry,
}: RefreshErrorNoticeProps) {
  return (
    <div
      role="status"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-state-warning/25 bg-state-warning-tint px-3 py-2 text-sm text-state-warning"
    >
      <span>{message}</span>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="size-3.5" aria-hidden="true" />
        Try again
      </Button>
    </div>
  )
}
