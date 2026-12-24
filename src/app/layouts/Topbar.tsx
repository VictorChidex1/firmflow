import { Building2, LogOut, Menu } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'

import { EnvBadge } from '@/components/common/EnvBadge'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'
import { useAuth } from '@/lib/auth/authContext'

import { SidebarNav } from './SidebarNav'

/**
 * Firm Workspace top bar (design §6.3, 64–76px). Firm switching, search and
 * notifications are not rendered yet. Auth state shows a Sign in link or the
 * signed-in account menu with Sign out.
 */
export function Topbar() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { user, signOut } = useAuth()
  const initial = (user?.email ?? user?.displayName ?? 'U').charAt(0).toUpperCase()

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-border bg-surface-default/95 px-4 backdrop-blur supports-[backdrop-filter]:bg-surface-default/80 md:px-6">
      <Button
        variant="ghost"
        size="icon"
        className="lg:hidden"
        aria-label="Open navigation"
        onClick={() => setMobileNavOpen(true)}
      >
        <Menu className="size-5" aria-hidden="true" />
      </Button>

      <Sheet open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
        <SheetContent side="left" className="w-72 p-0">
          <SheetTitle className="sr-only">Navigation</SheetTitle>
          <SheetDescription className="sr-only">Primary workspace navigation</SheetDescription>
          <SidebarNav onNavigate={() => setMobileNavOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="ml-auto flex items-center gap-2 sm:gap-3">
        <EnvBadge />
        <div
          className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-text-secondary"
          aria-label="Active firm context"
        >
          <Building2 className="size-[18px] text-text-muted" aria-hidden="true" />
          <span className="hidden sm:inline">No firm selected</span>
          <span className="sm:hidden">No firm</span>
        </div>

        {user ? (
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
                <p className="truncate text-sm font-medium text-brand-navy">
                  {user.email ?? 'Account'}
                </p>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => void signOut()}>
                <LogOut className="size-4" aria-hidden="true" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <Link
            to="/login"
            className="inline-flex h-9 items-center rounded-full px-3 text-sm font-medium text-brand-blue transition-colors hover:bg-brand-blue-tint focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
          >
            Sign in
          </Link>
        )}
      </div>
    </header>
  )
}
