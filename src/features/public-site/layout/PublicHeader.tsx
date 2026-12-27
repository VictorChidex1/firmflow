import { Building2, LayoutDashboard, LogOut } from 'lucide-react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { useAuth } from '@/lib/auth/authContext'

import { PageContainer } from '../shared/PageContainer'
import { DesktopNavigation } from './DesktopNavigation'
import { MobileNavigation } from './MobileNavigation'
import { ACCOUNT_PUBLIC_NAV, DEMO_CTA, TRIAL_CTA } from './publicNav'

function PublicAccountMenu({
  email,
  initial,
  destination,
  onSignOut,
}: {
  email: string
  initial: string
  destination: { label: string; to: string }
  onSignOut: () => void
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="rounded-full bg-brand-blue-tint text-brand-blue hover:bg-brand-blue-tint/80"
          aria-label="Account menu"
        >
          <span className="text-sm font-semibold">{initial}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="font-normal">
          <p className="text-xs text-text-muted">Signed in as</p>
          <p className="truncate text-sm font-medium text-brand-navy">{email}</p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to={destination.to}>
            <LayoutDashboard className="size-4" aria-hidden="true" />
            {destination.label}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onSignOut}>
          <LogOut className="size-4" aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/**
 * Shared public-site header: translucent glass bar, trimmed brand lockup,
 * animated pill navigation, separated account links and action CTAs.
 * Account actions reflect the live auth state so signed-in workspace users
 * keep their session context on public pages.
 */
export function PublicHeader() {
  const { status: authStatus, user, signOut } = useAuth()
  const authLoading = authStatus === 'loading'
  const signedIn = authStatus === 'ready' && Boolean(user)
  const accountLabel = user?.email ?? user?.displayName ?? 'Account'
  const initial = (user?.email ?? user?.displayName ?? 'U').charAt(0).toUpperCase()
  const destination = user?.portalClient
    ? { label: 'Open Client Portal', to: '/client' }
    : { label: 'Open Dashboard', to: '/app' }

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
          {authLoading ? (
            <>
              <div
                aria-hidden="true"
                className="h-9 w-24 animate-pulse rounded-full bg-surface-subtle"
              />
              <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
              <Button
                asChild
                variant="outline"
                size="sm"
                className="h-9 rounded-full border-border-strong px-4 shadow-xs"
              >
                <Link to={DEMO_CTA.to}>{DEMO_CTA.label}</Link>
              </Button>
              <div
                aria-hidden="true"
                className="h-9 w-28 animate-pulse rounded-full bg-surface-subtle"
              />
            </>
          ) : signedIn ? (
            <>
              <PublicAccountMenu
                email={accountLabel}
                initial={initial}
                destination={destination}
                onSignOut={() => void signOut()}
              />
              <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-border" />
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
                <Link to={destination.to}>{destination.label}</Link>
              </Button>
            </>
          ) : (
            <>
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
            </>
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          {!authLoading ? (
            signedIn ? (
              <Button asChild size="sm" className="hidden h-9 rounded-full px-4 sm:inline-flex">
                <Link to={destination.to}>{destination.label}</Link>
              </Button>
            ) : (
              <Button asChild size="sm" className="hidden h-9 rounded-full px-4 sm:inline-flex">
                <Link to={TRIAL_CTA.to}>{TRIAL_CTA.label}</Link>
              </Button>
            )
          ) : null}
          <MobileNavigation />
        </div>
      </PageContainer>
    </header>
  )
}
