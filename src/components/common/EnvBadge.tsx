import { APP_ENV_LABELS, appEnv, type AppEnv } from '@/lib/env'
import { cn } from '@/lib/utils'

interface EnvBadgeProps {
  env?: AppEnv
  className?: string
}

/**
 * Visible non-production environment label (Project Overview §22). Renders
 * nothing in production so the production UI stays clean while dev/staging
 * builds are unmistakable.
 */
export function EnvBadge({ env = appEnv, className }: EnvBadgeProps) {
  if (env === 'production') return null

  const tone =
    env === 'staging'
      ? 'border-state-warning/25 bg-state-warning-tint text-state-warning'
      : 'border-brand-blue-border bg-brand-blue-tint text-brand-blue'

  return (
    <span
      data-testid="env-badge"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium',
        tone,
        className,
      )}
    >
      <span aria-hidden="true" className="size-1.5 rounded-full bg-current opacity-70" />
      {APP_ENV_LABELS[env]}
    </span>
  )
}
