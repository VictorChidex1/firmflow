import { cn } from '@/lib/utils'

/**
 * Shared status families (design §12.4): neutral, in-progress (info),
 * success, attention (warning), critical (danger). Always rendered with text.
 */
export type StatusTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'border-border bg-surface-subtle text-text-secondary',
  info: 'border-state-info/20 bg-state-info-tint text-state-info',
  success: 'border-state-success/25 bg-state-success-tint text-state-success',
  warning: 'border-state-warning/25 bg-state-warning-tint text-state-warning',
  danger: 'border-state-danger/25 bg-state-danger-tint text-state-danger',
}

interface StatusBadgeProps {
  label: string
  tone?: StatusTone
  className?: string
}

/**
 * Status indicator that always pairs color with a text label (never color alone)
 * plus a leading dot for quick scanning.
 */
export function StatusBadge({ label, tone = 'neutral', className }: StatusBadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
        TONE_CLASSES[tone],
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-70" />
      {label}
    </span>
  )
}
