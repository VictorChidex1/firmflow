import { Menu } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { Button } from '@/components/ui/button'
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet'
import { useAuth } from '@/lib/auth/authContext'

import { ACCOUNT_PUBLIC_NAV, DEMO_CTA, PRIMARY_PUBLIC_NAV, TRIAL_CTA } from './publicNav'

/**
 * Compact-screen navigation. Built on the Radix Dialog-based Sheet, which
 * provides focus trapping, Escape-to-close, focus restoration, and automatic
 * scroll unlocking on close.
 */
export function MobileNavigation() {
  const [open, setOpen] = useState(false)
  const { status: authStatus, user, signOut } = useAuth()
  const authLoading = authStatus === 'loading'
  const signedIn = authStatus === 'ready' && Boolean(user)
  const destination = user?.portalClient
    ? { label: 'Open Client Portal', to: '/client' }
    : { label: 'Open Dashboard', to: '/app' }
  const close = () => setOpen(false)

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="rounded-full" aria-label="Open menu">
          <Menu className="size-5" aria-hidden="true" />
        </Button>
      </SheetTrigger>
      <SheetContent side="right" className="w-[min(22rem,100vw)] gap-0 p-0 sm:max-w-sm">
        <div className="border-b border-border px-5 py-4 pr-12">
          <SheetTitle className="text-base font-semibold text-brand-navy">FirmFlow menu</SheetTitle>
          <SheetDescription className="sr-only">Public website navigation</SheetDescription>
        </div>
        <nav
          aria-label="Mobile navigation"
          className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4"
        >
          {PRIMARY_PUBLIC_NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              onClick={close}
              className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-text-primary transition-colors hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            >
              {item.label}
            </Link>
          ))}
          <div className="my-3 border-t border-border" />
          {authLoading ? (
            <p className="px-3 py-2.5 text-sm text-text-muted">Checking account…</p>
          ) : signedIn ? (
            <>
              <Link
                to={destination.to}
                onClick={close}
                className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-text-primary transition-colors hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {destination.label}
              </Link>
              <button
                type="button"
                onClick={() => {
                  close()
                  void signOut()
                }}
                className="rounded-lg px-3 py-2.5 text-left text-[15px] font-medium text-text-secondary transition-colors hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                Sign out
              </button>
            </>
          ) : (
            ACCOUNT_PUBLIC_NAV.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={close}
                className="rounded-lg px-3 py-2.5 text-[15px] font-medium text-text-secondary transition-colors hover:bg-surface-subtle focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
              >
                {item.label}
              </Link>
            ))
          )}
          <div className="mt-4 flex flex-col gap-2 px-1">
            <Button asChild variant="outline">
              <Link to={DEMO_CTA.to} onClick={close}>
                {DEMO_CTA.label}
              </Link>
            </Button>
            {authLoading ? null : signedIn ? (
              <Button asChild>
                <Link to={destination.to} onClick={close}>
                  {destination.label}
                </Link>
              </Button>
            ) : (
              <Button asChild>
                <Link to={TRIAL_CTA.to} onClick={close}>
                  {TRIAL_CTA.label}
                </Link>
              </Button>
            )}
          </div>
        </nav>
      </SheetContent>
    </Sheet>
  )
}
