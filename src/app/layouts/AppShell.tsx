import { Suspense, type ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'

import { ScrollToTopButton } from '@/components/common/ScrollToTopButton'
import { ErrorState } from '@/components/feedback/ErrorState'
import { LoadingState, PageSkeleton } from '@/components/feedback/LoadingState'
import { FirmSetupPage } from '@/features/firms/FirmSetupPage'
import { PlatformAdminProvider } from '@/lib/auth/PlatformAdminProvider'
import { useRouteScroll } from '@/lib/useRouteScroll'
import { WorkspaceProvider } from '@/lib/workspace/WorkspaceProvider'
import { useWorkspace } from '@/lib/workspace/workspaceContext'

import { SidebarNav } from './SidebarNav'
import { Topbar } from './Topbar'

/**
 * Firm Workspace frame (design §6.3): persistent sidebar, top bar with active
 * firm selector, and a route gate that requires an active firm for workspace
 * modules. `/app/enquiries` stays reachable for platform admins without a firm.
 */
export function AppShell() {
  useRouteScroll()

  return (
    <PlatformAdminProvider>
      <WorkspaceProvider>
        <AppShellFrame />
      </WorkspaceProvider>
    </PlatformAdminProvider>
  )
}

function AppShellFrame() {
  const workspace = useWorkspace()
  const location = useLocation()
  const isEnquiriesRoute = location.pathname === '/app/enquiries'
  const isSettingsRoute = location.pathname === '/app/settings'

  let content: ReactNode
  if (workspace.status === 'loading') {
    content = <LoadingState label="Loading your workspace…" />
  } else if (workspace.status === 'error') {
    content = (
      <ErrorState
        description="Could not load your workspace. Check your connection and try again."
        onRetry={() => void workspace.refresh()}
      />
    )
  } else if (workspace.activeFirm) {
    content = (
      <div key={workspace.activeFirm.id}>
        <Outlet />
      </div>
    )
  } else if (isEnquiriesRoute || isSettingsRoute) {
    content = <Outlet />
  } else if (location.pathname === '/app') {
    content = <FirmSetupPage />
  } else {
    content = <Navigate to="/app" replace />
  }

  return (
    <div className="flex min-h-svh bg-surface-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface-default focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-blue focus:shadow-md focus:ring-2 focus:ring-ring/50"
      >
        Skip to main content
      </a>

      <aside className="hidden border-r border-sidebar-border bg-sidebar text-sidebar-foreground lg:sticky lg:top-0 lg:flex lg:h-svh lg:w-64 lg:shrink-0 lg:self-start lg:flex-col">
        <SidebarNav />
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar />
        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 outline-none md:px-6 lg:px-8 lg:py-8"
        >
          <Suspense fallback={<PageSkeleton />}>{content}</Suspense>
        </main>
      </div>
      <ScrollToTopButton />
    </div>
  )
}
