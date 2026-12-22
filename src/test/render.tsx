import { render } from '@testing-library/react'
import type { ReactNode } from 'react'
import { createMemoryRouter, RouterProvider } from 'react-router-dom'

import { AppProviders } from '@/app/providers/AppProviders'
import { appRoutes } from '@/app/router/routes'

/** Render an arbitrary component inside the global providers. */
export function renderWithProviders(ui: ReactNode) {
  return render(<AppProviders>{ui}</AppProviders>)
}

/** Mount the real route table at a given path using an in-memory router. */
export function renderApp(initialPath = '/') {
  const router = createMemoryRouter(appRoutes, { initialEntries: [initialPath] })
  const result = render(
    <AppProviders>
      <RouterProvider router={router} />
    </AppProviders>,
  )
  return { router, ...result }
}
