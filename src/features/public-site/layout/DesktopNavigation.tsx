import { motion, useReducedMotion } from 'motion/react'
import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'

import { cn } from '@/lib/utils'

import { PRIMARY_PUBLIC_NAV } from './publicNav'

/**
 * Desktop public navigation with a shared-layout hover/focus highlight.
 * Falls back to an instant state change when the user prefers reduced motion.
 */
export function DesktopNavigation() {
  const { pathname } = useLocation()
  const reduceMotion = useReducedMotion() ?? false
  const [hovered, setHovered] = useState<string | null>(null)

  const activeTo =
    PRIMARY_PUBLIC_NAV.find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
      ?.to ?? null

  const highlighted = hovered ?? activeTo

  return (
    <nav aria-label="Public site" className="hidden lg:block">
      <ul
        className="flex items-center gap-0.5 rounded-full border border-border/80 bg-surface-canvas/80 p-1.5"
        onMouseLeave={() => setHovered(null)}
      >
        {PRIMARY_PUBLIC_NAV.map((item) => {
          const active = activeTo === item.to
          const isHighlighted = highlighted === item.to

          return (
            <li key={item.to} className="relative">
              <Link
                to={item.to}
                onMouseEnter={() => setHovered(item.to)}
                onFocus={() => setHovered(item.to)}
                onBlur={() => setHovered((current) => (current === item.to ? null : current))}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'relative inline-flex items-center rounded-full px-3.5 py-2 text-sm font-medium transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none',
                  active
                    ? 'text-brand-blue'
                    : isHighlighted
                      ? 'text-brand-navy'
                      : 'text-text-secondary',
                )}
              >
                {isHighlighted ? (
                  <motion.span
                    layoutId="public-nav-highlight"
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full bg-surface-default shadow-xs ring-1 ring-border/80"
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34, mass: 0.7 }
                    }
                  />
                ) : null}
                <span className="relative z-10">{item.label}</span>
              </Link>
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
