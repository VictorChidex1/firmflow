import { Building2 } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'

import { PageContainer } from '../shared/PageContainer'
import { DesktopNavigation } from './DesktopNavigation'
import { MobileNavigation } from './MobileNavigation'
import { ACCOUNT_PUBLIC_NAV, DEMO_CTA, TRIAL_CTA } from './publicNav'

/**
 * Shared public-site header: translucent glass bar, trimmed brand lockup,
 * animated pill navigation, separated account links and action CTAs.
 */
export function PublicHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/80 bg-surface-default/80 shadow-[0_1px_2px_rgba(3,16,41,0.04)] backdrop-blur-xl supports-[backdrop-filter]:bg-surface-default/75">
      <PageContainer className="flex h-16 items-center justify-between gap-3 lg:h-[76px]">
        <Link
          to="/"
          className="inline-flex shrink-0 items-center rounded-md focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
        >
          <img
            src="/images/firmflow-logo-trimmed.png"
            alt="FirmFlow"
            width={1665}
            height={357}
            className="h-9 w-auto"
          />
        </Link>

        <DesktopNavigation />

        <div className="hidden items-center gap-2 lg:flex">
          <div className="hidden items-center gap-0.5 xl:flex">
            {ACCOUNT_PUBLIC_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="group inline-flex items-center gap-1.5 rounded-full px-3 py-2 text-sm font-medium text-text-secondary transition-colors duration-150 hover:bg-surface-subtle hover:text-brand-navy focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {item.label === 'Client Login' ? (
                  <Building2
                    className="size-3.5 text-text-muted transition-colors group-hover:text-brand-blue"
                    aria-hidden="true"
                  />
                ) : null}
                {item.label}
              </Link>
            ))}
          </div>

          <span aria-hidden="true" className="mx-0.5 hidden h-5 w-px bg-border xl:block" />

          <Button
            asChild
            variant="outline"
            size="sm"
            className="h-9 rounded-full border-border-strong px-4 shadow-xs"
          >
            <Link to={DEMO_CTA.to}>{DEMO_CTA.label}</Link>
          </Button>
          <Button
            asChild
            size="sm"
            className="h-9 rounded-full px-4 shadow-md shadow-brand-blue/20"
          >
            <Link to={TRIAL_CTA.to}>{TRIAL_CTA.label}</Link>
          </Button>
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <Button asChild size="sm" className="hidden h-9 rounded-full px-4 sm:inline-flex">
            <Link to={TRIAL_CTA.to}>{TRIAL_CTA.label}</Link>
          </Button>
          <MobileNavigation />
        </div>
      </PageContainer>
    </header>
  )
}
