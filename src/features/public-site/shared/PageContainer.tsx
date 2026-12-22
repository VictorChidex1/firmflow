import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

/** Centered public-site container: max ~1280px, 16/20/24px gutters (design §6.2). */
export function PageContainer({
  children,
  className,
}: {
  children: ReactNode
  className?: string
}) {
  return (
    <div className={cn('mx-auto w-full max-w-[1280px] px-4 sm:px-5 lg:px-6', className)}>
      {children}
    </div>
  )
}
