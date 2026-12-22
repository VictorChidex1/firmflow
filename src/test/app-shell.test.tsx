import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'

import { renderApp } from './render'

const EXPECTED_NAV_LABELS = [
  'Overview',
  'Leads',
  'Clients',
  'Onboarding',
  'Tasks',
  'Follow-ups',
  'Team',
  'Settings',
]

describe('Firm Workspace shell and routing (/app)', () => {
  it('renders the shell with every confirmed V1 navigation item', async () => {
    renderApp('/app')

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    for (const label of EXPECTED_NAV_LABELS) {
      expect(within(nav).getByRole('link', { name: label })).toBeInTheDocument()
    }
  })

  it('keeps Automation and Documents out of navigation until their phases exist', async () => {
    renderApp('/app')

    const nav = await screen.findByRole('navigation', { name: 'Primary navigation' })
    expect(within(nav).queryByRole('link', { name: /automation/i })).not.toBeInTheDocument()
    expect(within(nav).queryByRole('link', { name: /documents/i })).not.toBeInTheDocument()
  })

  it('navigates to a module placeholder and marks the link as current', async () => {
    const user = userEvent.setup()
    renderApp('/app')

    const nav = await screen.findByRole('navigation', { name: 'Primary navigation' })
    await user.click(within(nav).getByRole('link', { name: 'Leads' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Leads' })).toBeInTheDocument()
    expect(screen.getByText(/Lead management arrives in Phase 4\./)).toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Leads' })).toHaveAttribute('aria-current', 'page')
  })

  it('renders an honest placeholder for every module route', async () => {
    const routes: Array<[string, string]> = [
      ['/app/leads', 'Leads'],
      ['/app/clients', 'Clients'],
      ['/app/onboarding', 'Onboarding'],
      ['/app/tasks', 'Tasks'],
      ['/app/follow-ups', 'Follow-ups'],
      ['/app/team', 'Team'],
      ['/app/settings', 'Settings'],
    ]

    for (const [path, heading] of routes) {
      const { unmount } = renderApp(path)
      expect(await screen.findByRole('heading', { level: 1, name: heading })).toBeInTheDocument()
      expect(screen.getByText('Not implemented yet')).toBeInTheDocument()
      unmount()
    }
  })

  it('shows a not-found page for unknown app routes with a way back', async () => {
    renderApp('/app/does-not-exist')

    expect(await screen.findByText('Page not found')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/')
  })

  it('uses the brand logo and static firm context without exposing fake controls', async () => {
    renderApp('/app')

    expect(await screen.findByRole('img', { name: 'FirmFlow' })).toHaveAttribute(
      'src',
      '/images/firmflow-logo.png',
    )
    expect(screen.getByText('No firm selected')).toBeInTheDocument()
    // No account menu / firm switcher controls until Phase 3 implements them.
    expect(screen.queryByRole('button', { name: /account/i })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /no firm selected/i })).not.toBeInTheDocument()
  })

  it('leads the overview with attention items and shows no invented metrics', async () => {
    renderApp('/app')

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Needs attention' }),
    ).toBeInTheDocument()
    expect(
      screen.getByRole('heading', { level: 2, name: 'Operational snapshot' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Nothing needs attention yet')).toBeInTheDocument()
    expect(screen.getAllByText('—').length).toBeGreaterThan(0)
  })
})
