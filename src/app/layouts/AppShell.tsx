import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'

import { PageSkeleton } from '@/components/feedback/LoadingState'
import { PlatformAdminProvider } from '@/lib/auth/PlatformAdminProvider'
import { useRouteScroll } from '@/lib/useRouteScroll'

import { SidebarNav } from './SidebarNav'
import { Topbar } from './Topbar'

/**
 * Firm Workspace frame (design §6.3): persistent white sidebar on desktop,
 * accessible navigation sheet on mobile, 64px top bar, and a bounded main
 * content area on the light canvas background.
 */
export function AppShell() {
  useRouteScroll()

  return (
    <PlatformAdminProvider>
      <div className="flex min-h-svh bg-surface-canvas">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface-default focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-blue focus:shadow-md focus:ring-2 focus:ring-ring/50"
        >
          Skip to main content
        </a>

        <aside className="hidden w-64 shrink-0 border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:flex lg:flex-col">
          <SidebarNav />
        </aside>

        <div className="flex min-w-0 flex-1 flex-col">
          <Topbar />
          <main
            id="main-content"
            tabIndex={-1}
            className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none md:px-6 lg:px-8 lg:py-8"
          >
            <Suspense fallback={<PageSkeleton />}>
              <Outlet />
            </Suspense>
          </main>
        </div>
      </div>
    </PlatformAdminProvider>
  )
}
