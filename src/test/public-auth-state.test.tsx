import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { ScrollToTopButton } from '@/components/common/ScrollToTopButton'

import { renderApp } from './render'

type TestUser = {
  uid: string
  email: string | null
  displayName: string | null
  emailVerified: boolean
  portalClient?: boolean
}

const authMocks = vi.hoisted(() => ({
  subscribe: vi.fn(),
  signOut: vi.fn(),
}))

vi.mock('@/lib/auth/authService', () => ({
  subscribeToAuthChanges: (callback: (user: TestUser | null) => void) => {
    authMocks.subscribe(callback)
    return () => {}
  },
  signInWithEmailPassword: vi.fn(),
  signOutCurrentUser: authMocks.signOut,
  signUpWithEmailPassword: vi.fn(),
  reloadCurrentUser: vi.fn(),
  resendVerificationEmail: vi.fn(),
  sendPasswordResetEmail: vi.fn(),
  updateCurrentUserDisplayName: vi.fn(),
}))

const workspaceMocks = vi.hoisted(() => ({ fetch: vi.fn(), fetchTeam: vi.fn() }))
vi.mock('@/lib/workspace/workspaceService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/workspace/workspaceService')>()
  return {
    ...actual,
    fetchMyWorkspace: workspaceMocks.fetch,
    fetchFirmTeam: workspaceMocks.fetchTeam,
  }
})

const platformAdminMocks = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('@/lib/auth/platformAdminService', () => ({
  fetchPlatformAdminStatus: platformAdminMocks.fetch,
}))

const OWNER: TestUser = {
  uid: 'owner-1',
  email: 'owner@firmflow.test',
  displayName: 'Firm Owner',
  emailVerified: true,
}

const PROFILE = {
  uid: OWNER.uid,
  displayName: 'Firm Owner',
  email: OWNER.email!,
  photoURL: null,
  createdAt: null,
  updatedAt: null,
}

const FIRM = {
  id: 'firm-1',
  displayName: 'Northwind Demo Advisory',
  slug: 'northwind-demo-advisory',
  timezone: 'UTC',
  locale: 'en-US',
  contact: {
    email: '',
    phone: '',
    website: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    region: '',
    postalCode: '',
    country: '',
  },
  status: 'active',
  role: 'owner',
  createdAt: null,
}

let currentUser: TestUser | null = null
let resolveAuth: ((user: TestUser | null) => void) | null = null
let holdAuth = false

beforeEach(() => {
  currentUser = null
  resolveAuth = null
  holdAuth = false
  authMocks.subscribe.mockReset()
  authMocks.subscribe.mockImplementation((callback: (user: TestUser | null) => void) => {
    resolveAuth = callback
    if (!holdAuth) callback(currentUser)
    return () => {}
  })
  authMocks.signOut.mockReset().mockResolvedValue(undefined)
  workspaceMocks.fetch.mockReset().mockResolvedValue({ profile: PROFILE, firms: [FIRM] })
  workspaceMocks.fetchTeam.mockReset().mockResolvedValue({
    callerRole: 'owner',
    members: [],
    invitations: [],
  })
  platformAdminMocks.fetch.mockReset().mockResolvedValue(false)
  Object.defineProperty(window, 'scrollY', { writable: true, configurable: true, value: 0 })
})

function setScrollY(value: number) {
  Object.defineProperty(window, 'scrollY', { writable: true, configurable: true, value })
  fireEvent.scroll(window)
}

describe('auth-aware public site and dashboard navigation', () => {
  it('keeps signed-out public links unchanged', async () => {
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })

    const header = screen.getByRole('banner')
    expect(within(header).getByRole('link', { name: 'Sign In' })).toHaveAttribute('href', '/login')
    expect(within(header).getByRole('link', { name: 'Client Login' })).toHaveAttribute(
      'href',
      '/client/login',
    )
    expect(within(header).getAllByRole('link', { name: 'Start Free Trial' })[0]).toHaveAttribute(
      'href',
      '/register',
    )
  })

  it('does not flash signed-out links while auth is still loading', async () => {
    holdAuth = true
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })

    const header = screen.getByRole('banner')
    expect(within(header).queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
    expect(within(header).queryByRole('link', { name: 'Client Login' })).not.toBeInTheDocument()

    currentUser = OWNER
    resolveAuth?.(OWNER)
    expect(await within(header).findByRole('button', { name: 'Account menu' })).toBeInTheDocument()
    expect(within(header).queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
    expect(within(header).queryByRole('link', { name: 'Client Login' })).not.toBeInTheDocument()
  })

  it('shows signed-in actions instead of Sign In and Client Login on public pages', async () => {
    currentUser = OWNER
    const user = userEvent.setup()
    const { router } = renderApp('/')
    await screen.findByRole('heading', { level: 1 })

    const header = screen.getByRole('banner')
    expect(within(header).queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
    expect(within(header).queryByRole('link', { name: 'Client Login' })).not.toBeInTheDocument()
    expect(within(header).queryByRole('link', { name: 'Start Free Trial' })).not.toBeInTheDocument()
    const headerDashboardLinks = within(header).getAllByRole('link', { name: 'Open Dashboard' })
    expect(headerDashboardLinks.length).toBeGreaterThan(0)
    for (const link of headerDashboardLinks) expect(link).toHaveAttribute('href', '/app')
    expect(within(header).getByRole('button', { name: 'Account menu' })).toBeInTheDocument()

    const footer = screen.getByRole('contentinfo')
    expect(within(footer).queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
    expect(within(footer).queryByRole('link', { name: 'Client Login' })).not.toBeInTheDocument()
    expect(within(footer).getByRole('link', { name: 'Open Dashboard' })).toHaveAttribute(
      'href',
      '/app',
    )

    await user.click(within(header).getByRole('button', { name: 'Account menu' }))
    expect(await screen.findByRole('menuitem', { name: /Open Dashboard/ })).toBeInTheDocument()
    await user.click(screen.getByRole('menuitem', { name: /Sign out/ }))
    expect(authMocks.signOut).toHaveBeenCalledTimes(1)
    expect(router.state.location.pathname).toBe('/')
  })

  it('replaces signed-out links in the mobile menu for a signed-in user', async () => {
    currentUser = OWNER
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })

    await user.click(screen.getByRole('button', { name: 'Open menu' }))
    const mobileNav = await screen.findByRole('navigation', { name: 'Mobile navigation' })
    expect(within(mobileNav).queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
    expect(within(mobileNav).queryByRole('link', { name: 'Client Login' })).not.toBeInTheDocument()
    expect(within(mobileNav).getAllByRole('link', { name: 'Open Dashboard' })[0]).toHaveAttribute(
      'href',
      '/app',
    )
    expect(within(mobileNav).getByRole('button', { name: 'Sign out' })).toBeInTheDocument()
  })

  it('navigates from dashboard to home and back while keeping the signed-in session', async () => {
    currentUser = OWNER
    const user = userEvent.setup()
    const { router } = renderApp('/app')

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
    const appHeader = screen.getByRole('banner')
    await user.click(within(appHeader).getByRole('link', { name: 'Back to home' }))
    await waitFor(() => expect(router.state.location.pathname).toBe('/'))
    await screen.findByRole('heading', { level: 1 })

    const publicHeader = screen.getByRole('banner')
    expect(within(publicHeader).queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
    expect(
      within(publicHeader).queryByRole('link', { name: 'Client Login' }),
    ).not.toBeInTheDocument()
    const publicDashboardLinks = within(publicHeader).getAllByRole('link', {
      name: 'Open Dashboard',
    })
    expect(publicDashboardLinks.length).toBeGreaterThan(0)
    for (const link of publicDashboardLinks) expect(link).toHaveAttribute('href', '/app')

    await user.click(publicDashboardLinks[0]!)
    await waitFor(() => expect(router.state.location.pathname).toBe('/app'))
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
    expect(authMocks.signOut).not.toHaveBeenCalled()
  })

  it('shows the scroll-to-top control after scrolling and scrolls back to top', async () => {
    currentUser = OWNER
    const user = userEvent.setup()
    renderApp('/app')
    await screen.findByRole('heading', { level: 1, name: 'Overview' })
    expect(screen.queryByRole('button', { name: 'Scroll to top' })).not.toBeInTheDocument()

    setScrollY(650)
    const button = await screen.findByRole('button', { name: 'Scroll to top' })
    await user.click(button)
    expect(window.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 0, left: 0 }))

    setScrollY(0)
    await waitFor(() =>
      expect(screen.queryByRole('button', { name: 'Scroll to top' })).not.toBeInTheDocument(),
    )
  })

  it('renders the scroll-to-top control on public pages too', async () => {
    render(<ScrollToTopButton />)
    expect(screen.queryByRole('button', { name: 'Scroll to top' })).not.toBeInTheDocument()
    setScrollY(500)
    expect(await screen.findByRole('button', { name: 'Scroll to top' })).toBeInTheDocument()
  })

  it('renders the scroll-to-top button inside the public layout', async () => {
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })
    setScrollY(700)
    expect(await screen.findByRole('button', { name: 'Scroll to top' })).toBeInTheDocument()
  })
})

describe('Client Portal routes and client-account public header', () => {
  it('redirects signed-out visitors from /client to the Client Portal sign-in page', async () => {
    renderApp('/client')
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in to your Client Portal' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Email address/)).toBeInTheDocument()
  })

  it('shows Open Client Portal instead of Open Dashboard for a portal-client account', async () => {
    currentUser = { ...OWNER, portalClient: true }
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })
    const header = screen.getByRole('banner')
    const links = within(header).getAllByRole('link', { name: 'Open Client Portal' })
    expect(links.length).toBeGreaterThan(0)
    for (const link of links) expect(link).toHaveAttribute('href', '/client')
    expect(within(header).queryByRole('link', { name: 'Open Dashboard' })).not.toBeInTheDocument()
    expect(within(header).queryByRole('link', { name: 'Sign In' })).not.toBeInTheDocument()
    expect(within(header).queryByRole('link', { name: 'Client Login' })).not.toBeInTheDocument()
  })
})
