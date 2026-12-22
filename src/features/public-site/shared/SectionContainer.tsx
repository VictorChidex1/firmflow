import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

import { PageContainer } from './PageContainer'

interface SectionContainerProps {
  id: string
  labelledBy?: string
  className?: string
  containerClassName?: string
  children: ReactNode
}

/** A major homepage section: semantic landmark target, consistent rhythm, container. */
export function SectionContainer({
  id,
  labelledBy,
  className,
  containerClassName,
  children,
}: SectionContainerProps) {
  return (
    <section
      id={id}
      aria-labelledby={labelledBy}
      className={cn('py-14 sm:py-20 lg:py-24', className)}
    >
      <PageContainer className={containerClassName}>{children}</PageContainer>
    </section>
  )
}
