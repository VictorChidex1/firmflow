import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'

import { ScrollToTopButton } from '@/components/common/ScrollToTopButton'
import { PageSkeleton } from '@/components/feedback/LoadingState'
import { useRouteScroll } from '@/lib/useRouteScroll'

import { PageContainer } from '../shared/PageContainer'
import { PublicFooter } from './PublicFooter'
import { PublicHeader } from './PublicHeader'

/** Shared public website shell: skip link, header, main landmark, footer. */
export function PublicLayout() {
  useRouteScroll()

  return (
    <div className="flex min-h-svh flex-col bg-surface-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-surface-default focus:px-3 focus:py-2 focus:text-sm focus:font-medium focus:text-brand-blue focus:shadow-md focus:ring-2 focus:ring-ring/50"
      >
        Skip to main content
      </a>
      <PublicHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Suspense
          fallback={
            <PageContainer className="py-16">
              <PageSkeleton />
            </PageContainer>
          }
        >
          <Outlet />
        </Suspense>
      </main>
      <PublicFooter />
      <ScrollToTopButton />
    </div>
  )
}
