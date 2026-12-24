import { motion, useReducedMotion } from 'motion/react'
import type { ReactNode } from 'react'

interface RevealProps {
  children: ReactNode
  className?: string
  /** Delay before the reveal starts (seconds). */
  delay?: number
  /** Initial vertical offset in px. */
  y?: number
}

/**
 * Subtle scroll-triggered entrance that plays once per element. Falls back to
 * a plain (fully visible) element when reduced motion is requested or when
 * IntersectionObserver is unavailable (e.g. unit tests / older browsers).
 */
export function Reveal({ children, className, delay = 0, y = 18 }: RevealProps) {
  const reduceMotion = useReducedMotion() ?? false
  const canObserve = typeof window !== 'undefined' && 'IntersectionObserver' in window

  if (reduceMotion || !canObserve) {
    return <div className={className}>{children}</div>
  }

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '0px 0px -80px 0px' }}
      transition={{ duration: 0.5, ease: 'easeOut', delay }}
    >
      {children}
    </motion.div>
  )
}
