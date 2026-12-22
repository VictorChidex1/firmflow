import { Clock } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import { usePageTitle } from '@/lib/seo'

import { PageContainer } from './PageContainer'

interface UpcomingPageProps {
  title: string
  description: string
}

/**
 * Honest interim destination for public routes and entry points that belong to
 * later phases. It is a real, navigable page — never a dead link or a fake
 * implementation of the feature.
 */
export function UpcomingPage({ title, description }: UpcomingPageProps) {
  usePageTitle(`${title} — FirmFlow`)

  return (
    <PageContainer className="flex min-h-[60vh] flex-col items-start justify-center gap-5 py-16 sm:py-24">
      <span className="inline-flex items-center gap-2 rounded-full border border-brand-blue-border bg-brand-blue-tint px-3 py-1 text-xs font-semibold text-brand-blue">
        <Clock className="size-3.5" aria-hidden="true" />
        Coming in a later phase
      </span>
      <h1 className="text-[32px] leading-tight font-bold tracking-tight text-brand-navy sm:text-[40px]">
        {title}
      </h1>
      <p className="max-w-2xl text-base leading-relaxed text-text-secondary sm:text-[17px]">
        {description}
      </p>
      <p className="max-w-2xl text-sm leading-relaxed text-text-muted">
        This page is not available yet. The homepage is the first public website milestone; this
        page and its journey are released in a later phase.
      </p>
      <Button asChild size="lg">
        <Link to="/">Back to homepage</Link>
      </Button>
    </PageContainer>
  )
}
