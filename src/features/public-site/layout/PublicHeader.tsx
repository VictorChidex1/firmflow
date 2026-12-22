import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { PageContainer } from '../shared/PageContainer'
import { MobileNavigation } from './MobileNavigation'
import { ACCOUNT_PUBLIC_NAV, DEMO_CTA, PRIMARY_PUBLIC_NAV, TRIAL_CTA } from './publicNav'

/** Shared public-site header: logo, primary navigation, account links and CTAs. */
export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-surface-default/95 backdrop-blur supports-[backdrop-filter]:bg-surface-default/85">
      <PageContainer className="flex h-16 items-center justify-between gap-4 lg:h-[72px]">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <img
            src="/images/firmflow-logo.png"
            alt="FirmFlow"
            width={2172}
            height={724}
            className="h-8 w-auto"
          />
        </Link>

        <nav aria-label="Public site" className="hidden items-center gap-1 lg:flex">
          {PRIMARY_PUBLIC_NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="rounded-md px-3 py-2 text-sm font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-subtle hover:text-brand-navy focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="hidden items-center gap-2 lg:flex">
          {ACCOUNT_PUBLIC_NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="hidden rounded-md px-2.5 py-2 text-sm font-medium text-text-secondary transition-colors duration-150 hover:text-brand-navy focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none xl:inline-flex"
            >
              {item.label}
            </Link>
          ))}
          <Button asChild variant="outline" size="sm">
            <Link to={DEMO_CTA.to}>{DEMO_CTA.label}</Link>
          </Button>
          <Button asChild size="sm">
            <Link to={TRIAL_CTA.to}>{TRIAL_CTA.label}</Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Button asChild size="sm" className="hidden sm:inline-flex">
            <Link to={TRIAL_CTA.to}>{TRIAL_CTA.label}</Link>
          </Button>
          <MobileNavigation />
        </div>
      </PageContainer>
    </header>
  )
}
