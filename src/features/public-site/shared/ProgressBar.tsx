import { motion, useReducedMotion } from 'motion/react'

import { cn } from '@/lib/utils'

interface ProgressBarProps {
  /** Fill percentage (0–100). */
  value: number
  className?: string
  barClassName?: string
  /** Accessible label for the decorative preview progress indicator. */
  label?: string
}

/**
 * Thin progress indicator used in illustrative previews. Fills once when
 * scrolled into view in real browsers; renders a static bar for reduced
 * motion or when IntersectionObserver is unavailable.
 */
export function ProgressBar({ value, className, barClassName, label }: ProgressBarProps) {
  const reduceMotion = useReducedMotion() ?? false
  const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window
  const width = `${Math.max(0, Math.min(100, value))}%`

  return (
    <div
      role={label ? 'progressbar' : undefined}
      aria-label={label}
      aria-valuenow={label ? Math.round(value) : undefined}
      aria-valuemin={label ? 0 : undefined}
      aria-valuemax={label ? 100 : undefined}
      className={cn('h-1.5 w-full overflow-hidden rounded-full bg-surface-subtle', className)}
    >
      {reduceMotion || !canObserve ? (
        <div className={cn('h-full rounded-full bg-brand-blue', barClassName)} style={{ width }} />
      ) : (
        <motion.div
          className={cn('h-full rounded-full bg-brand-blue', barClassName)}
          initial={{ width: 0 }}
          whileInView={{ width }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
        />
      )}
    </div>
  )
}
