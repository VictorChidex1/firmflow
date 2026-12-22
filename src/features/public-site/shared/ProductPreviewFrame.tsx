import type { ReactNode } from 'react'

import { cn } from '@/lib/utils'

interface ProductPreviewFrameProps {
  /** Short title shown at the top of the frame. */
  title: string
  className?: string
  children: ReactNode
}

/**
 * Frame for illustrative product previews. Previews are coded mockups with
 * synthetic data — never screenshots of live customer data or invented
 * performance claims. The visible badge labels them as sample data, and the
 * decorative mock is hidden from assistive tech in favour of the caption.
 */
export function ProductPreviewFrame({ title, className, children }: ProductPreviewFrameProps) {
  return (
    <figure
      className={cn(
        'min-w-0 overflow-hidden rounded-xl border border-border bg-surface-default shadow-sm',
        className,
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 border-b border-border bg-surface-canvas px-3 py-2">
        <span className="min-w-0 truncate text-[11px] font-medium text-text-secondary">
          {title}
        </span>
        <span className="shrink-0 rounded-full border border-brand-blue-border bg-brand-blue-tint px-2 py-0.5 text-[10px] font-semibold whitespace-nowrap text-brand-blue">
          Illustrative preview · Sample data
        </span>
      </div>
      <div aria-hidden="true">{children}</div>
      <figcaption className="sr-only">
        {title}. Illustrative product preview built from fictional sample data — not live
        application data.
      </figcaption>
    </figure>
  )
}
