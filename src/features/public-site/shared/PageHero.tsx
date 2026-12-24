import type { ReactNode } from 'react'

import { PageContainer } from './PageContainer'

interface PageHeroProps {
  eyebrow?: string
  title: string
  description?: ReactNode
  children?: ReactNode
}

/** Shared inner-page hero for supporting public pages (matches the homepage visual language). */
export function PageHero({ eyebrow, title, description, children }: PageHeroProps) {
  return (
    <section className="relative overflow-hidden border-b border-border bg-surface-default">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(60%_60%_at_80%_0%,var(--brand-blue-tint),transparent_70%)]"
      />
      <PageContainer className="relative py-14 sm:py-16 lg:py-20">
        <div className="max-w-3xl space-y-4">
          {eyebrow ? (
            <p className="text-xs font-semibold tracking-[0.14em] text-brand-blue uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="text-[32px] leading-tight font-bold tracking-tight text-brand-navy sm:text-[42px] lg:text-[46px]">
            {title}
          </h1>
          {description ? (
            <p className="max-w-2xl text-base leading-relaxed text-text-secondary sm:text-[17px]">
              {description}
            </p>
          ) : null}
          {children}
        </div>
      </PageContainer>
    </section>
  )
}
