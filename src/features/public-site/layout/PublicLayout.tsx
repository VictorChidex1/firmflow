import { Suspense, useEffect } from 'react'
import { Outlet, useLocation } from 'react-router-dom'

import { PageSkeleton } from '@/components/feedback/LoadingState'

import { PageContainer } from '../shared/PageContainer'
import { PublicFooter } from './PublicFooter'
import { PublicHeader } from './PublicHeader'

/**
 * Shared public website shell: skip link, header, main landmark, footer.
 * Also scrolls to in-page anchors after client-side navigation (e.g. the
 * About page's link to /product#client-portal), which the data router does
 * not do on its own.
 */
export function PublicLayout() {
  const { pathname, hash } = useLocation()

  useEffect(() => {
    if (!hash) return
    let id = hash.slice(1)
    try {
      id = decodeURIComponent(id)
    } catch {
      // Keep the raw fragment if it is not valid percent-encoding.
    }
    const frame = window.requestAnimationFrame(() => {
      document.getElementById(id)?.scrollIntoView?.({ block: 'start' })
    })
    return () => window.cancelAnimationFrame(frame)
  }, [pathname, hash])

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
    </div>
  )
}
