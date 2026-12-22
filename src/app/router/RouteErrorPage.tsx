import { useRouteError } from 'react-router-dom'

import { ErrorState } from '@/components/feedback/ErrorState'

/** Route-level fallback. Raw error details stay out of the UI (dev logs only). */
export function RouteErrorPage() {
  // Marks the route error boundary; the returned error is intentionally not rendered.
  useRouteError()

  return (
    <div className="flex min-h-svh items-center justify-center bg-surface-canvas p-6">
      <ErrorState
        title="This page ran into a problem"
        description="Reload the page or return to the overview. If the problem continues, contact support."
        action={
          <a
            href="/"
            className="text-sm font-medium text-brand-blue underline underline-offset-4 hover:text-brand-blue-hover hover:no-underline"
          >
            Return to overview
          </a>
        }
        className="w-full max-w-lg"
      />
    </div>
  )
}
