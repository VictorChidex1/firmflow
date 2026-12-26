import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderApp } from './render'

const authMocks = vi.hoisted(() => ({
  subscribe: vi.fn(),
  signIn: vi.fn(),
  signOut: vi.fn(),
  signUp: vi.fn(),
  reload: vi.fn(),
  resend: vi.fn(),
  reset: vi.fn(),
}))

vi.mock('@/lib/auth/authService', () => ({
  subscribeToAuthChanges: (callback: (user: unknown) => void) => {
    authMocks.subscribe(callback)
    return () => {}
  },
  signInWithEmailPassword: authMocks.signIn,
  signOutCurrentUser: authMocks.signOut,
  signUpWithEmailPassword: authMocks.signUp,
  reloadCurrentUser: authMocks.reload,
  resendVerificationEmail: authMocks.resend,
  sendPasswordResetEmail: authMocks.reset,
  updateCurrentUserDisplayName: vi.fn(),
}))

const workspaceMocks = vi.hoisted(() => ({ fetch: vi.fn() }))

vi.mock('@/lib/workspace/workspaceService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/workspace/workspaceService')>()
  return { ...actual, fetchMyWorkspace: workspaceMocks.fetch }
})

const platformAdminMocks = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('@/lib/auth/platformAdminService', () => ({
  fetchPlatformAdminStatus: platformAdminMocks.fetch,
}))

const SIGNED_IN_USER = {
  uid: 'user-1',
  email: 'owner@firmflow.test',
  displayName: 'Firm Owner',
  emailVerified: true,
}

const WORKSPACE = {
  profile: {
    uid: 'user-1',
    displayName: 'Firm Owner',
    email: 'owner@firmflow.test',
    photoURL: null,
    createdAt: null,
    updatedAt: null,
  },
  firms: [
    {
      id: 'firm-1',
      displayName: 'Northwind Demo Advisory',
      slug: 'northwind-demo-advisory',
      timezone: 'UTC',
      status: 'active',
      role: 'owner',
    },
  ],
}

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

beforeEach(() => {
  authMocks.subscribe.mockReset()
  authMocks.subscribe.mockImplementation((callback: (user: unknown) => void) => {
    callback(SIGNED_IN_USER)
    return () => {}
  })
  authMocks.signOut.mockReset().mockResolvedValue(undefined)
  workspaceMocks.fetch.mockReset().mockResolvedValue(WORKSPACE)
  platformAdminMocks.fetch.mockReset().mockResolvedValue(false)
})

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

  it('renders an honest placeholder for module routes still in later phases', async () => {
    const routes: Array<[string, string]> = [
      ['/app/leads', 'Leads'],
      ['/app/clients', 'Clients'],
      ['/app/onboarding', 'Onboarding'],
      ['/app/tasks', 'Tasks'],
      ['/app/follow-ups', 'Follow-ups'],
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

  it('uses the brand logo, active firm selector, and account menu without exposing fake controls', async () => {
    renderApp('/app')

    expect(await screen.findByRole('img', { name: 'FirmFlow' })).toHaveAttribute(
      'src',
      '/images/firmflow-logo.png',
    )
    expect(await screen.findByText('Northwind Demo Advisory')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Active firm context' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Account menu' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /no firm selected/i })).not.toBeInTheDocument()
  })

  it('keeps the desktop sidebar sticky to the viewport while content scrolls', async () => {
    renderApp('/app')
    await screen.findByRole('heading', { level: 1, name: 'Overview' })

    const aside = document.querySelector('aside')
    expect(aside).toHaveClass('lg:sticky', 'lg:top-0', 'lg:h-svh', 'lg:self-start')
    expect(
      within(aside as HTMLElement).getByRole('navigation', { name: 'Primary navigation' }),
    ).toBeInTheDocument()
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
