import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface SectionHeadingProps {
  /** id applied to the h2 so sections can use aria-labelledby. */
  id?: string
  eyebrow?: string
  title: ReactNode
  description?: ReactNode
  align?: 'left' | 'center'
  className?: string
}

/** Shared section heading style for every public page (design §2.4). */
export function SectionHeading({
  id,
  eyebrow,
  title,
  description,
  align = 'left',
  className,
}: SectionHeadingProps) {
  return (
    <div
      className={cn('max-w-3xl space-y-3', align === 'center' && 'mx-auto text-center', className)}
    >
      {eyebrow ? (
        <p className="text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
          {eyebrow}
        </p>
      ) : null}
      <h2
        id={id}
        className="text-[26px] leading-tight font-bold tracking-tight text-brand-navy sm:text-[32px] lg:text-[36px]"
      >
        {title}
      </h2>
      {description ? (
        <p
          className={cn(
            'text-[15px] leading-relaxed text-text-secondary sm:text-base',
            align === 'center' ? 'mx-auto max-w-2xl' : 'max-w-2xl',
          )}
        >
          {description}
        </p>
      ) : null}
    </div>
  )
}
