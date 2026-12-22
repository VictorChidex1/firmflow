import { Building2, Menu } from 'lucide-react'
import { useState } from 'react'

import { EnvBadge } from '@/components/common/EnvBadge'
import { Button } from '@/components/ui/button'
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/sheet'

import { SidebarNav } from './SidebarNav'

/**
 * Firm Workspace top bar (design §6.3, target height 64px). Firm switching,
 * search, notifications, help, and the user menu are NOT rendered yet — only
 * static context is shown, because controls for unimplemented features must
 * not be exposed (design §1.3 rule 6).
 */
export function Topbar() {
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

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

      <div className="ml-auto flex items-center gap-3">
        <EnvBadge />
        <div
          className="flex items-center gap-2 rounded-lg border border-border bg-surface-subtle px-3 py-1.5 text-sm text-text-secondary"
          aria-label="Active firm context"
        >
          <Building2 className="size-[18px] text-text-muted" aria-hidden="true" />
          <span className="hidden sm:inline">No firm selected</span>
          <span className="sm:hidden">No firm</span>
        </div>
      </div>
    </header>
  )
}
