import { FIRM_ROLE_LABELS, type FirmRole } from '@firmflow/shared'
import { Building2, Check, Home, LogOut, Menu } from 'lucide-react'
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
import { useWorkspace } from '@/lib/workspace/workspaceContext'

import { SidebarNav } from './SidebarNav'

function roleLabel(role: FirmRole | null): string {
  return role ? (FIRM_ROLE_LABELS[role] ?? role) : ''
}

/**
 * Firm Workspace top bar: active-firm selector, account menu with sign out,
 * and mobile navigation sheet.
 */
export function Topbar() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const { user, signOut } = useAuth()
  const { status, firms, activeFirm, activeRole, switchFirm } = useWorkspace()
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
        <Button
          asChild
          variant="ghost"
          size="sm"
          className="h-9 gap-2 rounded-lg px-2.5 text-text-secondary hover:text-brand-navy"
        >
          <Link to="/" aria-label="Back to home">
            <Home className="size-[18px]" aria-hidden="true" />
            <span className="hidden sm:inline">Back to home</span>
          </Link>
        </Button>

        <EnvBadge />

        {activeFirm ? (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                size="sm"
                className="h-9 max-w-[15rem] gap-2 rounded-lg px-2.5"
                aria-label="Active firm context"
              >
                <Building2 className="size-[18px] text-text-muted" aria-hidden="true" />
                <span className="truncate text-sm font-medium text-brand-navy">
                  {activeFirm.displayName}
                </span>
                <span className="hidden shrink-0 text-xs font-normal text-text-muted sm:inline">
                  {roleLabel(activeRole)}
                </span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-72">
              <DropdownMenuLabel className="text-xs font-normal text-text-muted">
                Active firm
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              {firms.map((firm) => (
                <DropdownMenuItem
                  key={firm.id}
                  onSelect={() => switchFirm(firm.id)}
                  className="flex items-center justify-between gap-3"
                >
                  <span className="min-w-0 truncate">{firm.displayName}</span>
                  <span className="flex shrink-0 items-center gap-1.5 text-xs text-text-muted">
                    {roleLabel(firm.role)}
                    {firm.id === activeFirm.id ? (
                      <Check className="size-3.5 text-brand-blue" aria-hidden="true" />
                    ) : null}
                  </span>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        ) : (
          <div
            className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-text-secondary"
            aria-label="Active firm context"
          >
            <Building2 className="size-[18px] text-text-muted" aria-hidden="true" />
            <span className="hidden sm:inline">
              {status === 'loading' ? 'Loading firm…' : 'No firm selected'}
            </span>
            <span className="sm:hidden">No firm</span>
          </div>
        )}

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
