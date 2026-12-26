import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'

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

import { beforeEach } from 'vitest'

beforeEach(() => {
  authMocks.subscribe.mockReset()
  authMocks.subscribe.mockImplementation((callback: (user: unknown) => void) => {
    callback({
      uid: 'user-1',
      email: 'owner@firmflow.test',
      displayName: 'Firm Owner',
      emailVerified: true,
    })
    return () => {}
  })
  platformAdminMocks.fetch.mockReset().mockResolvedValue(false)
  workspaceMocks.fetch.mockReset().mockResolvedValue({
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
  })
})

const PAGE_TOP = { top: 0, left: 0, behavior: 'instant' } as const
const ANCHOR = { block: 'start', behavior: 'instant' } as const

describe('route navigation scroll management', () => {
  it('starts at the top of the newly opened page for public navigation', async () => {
    const user = userEvent.setup()
    renderApp('/')
    await screen.findByRole('heading', { level: 1 })
    expect(window.scrollTo).not.toHaveBeenCalled()

    const header = screen.getByRole('banner')
    await user.click(within(header).getByRole('link', { name: 'Product' }))
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Everything your accounting firm needs to stay organised/,
      }),
    ).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalledWith(PAGE_TOP)
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()

    vi.mocked(window.scrollTo).mockClear()
    await user.click(within(header).getByRole('link', { name: 'About' }))
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /We're building a better way for accounting firms/,
      }),
    ).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalledWith(PAGE_TOP)
  })

  it('starts at the top of the newly opened page for Firm Workspace navigation', async () => {
    const user = userEvent.setup()
    renderApp('/app')
    await screen.findByRole('heading', { level: 1, name: 'Overview' })
    expect(window.scrollTo).not.toHaveBeenCalled()

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    await user.click(within(nav).getByRole('link', { name: 'Leads' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Leads' })).toBeInTheDocument()
    expect(window.scrollTo).toHaveBeenCalledWith(PAGE_TOP)
  })

  it('does not force a scroll on the initial page load', async () => {
    renderApp('/about')
    await screen.findByRole('heading', { level: 1, name: /We're building a better way/ })
    expect(window.scrollTo).not.toHaveBeenCalled()
    expect(Element.prototype.scrollIntoView).not.toHaveBeenCalled()
  })

  it('scrolls to the section for a cross-page hash destination instead of the top', async () => {
    const user = userEvent.setup()
    renderApp('/about')
    await screen.findByRole('heading', { level: 1, name: /We're building a better way/ })

    await user.click(screen.getByRole('link', { name: 'Discover the Client Portal' }))
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Everything your accounting firm needs/,
      }),
    ).toBeInTheDocument()
    expect(document.getElementById('client-portal')).toBeInTheDocument()

    await waitFor(() => {
      expect(Element.prototype.scrollIntoView).toHaveBeenCalledWith(ANCHOR)
    })
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('resolves the hash target on a direct deep link', async () => {
    renderApp('/product#client-portal')
    const target = document.getElementById('client-portal') as HTMLElement
    const targetScroll = vi.fn()
    target.scrollIntoView = targetScroll

    await waitFor(() => {
      expect(targetScroll).toHaveBeenCalledWith(ANCHOR)
    })
    expect(window.scrollTo).not.toHaveBeenCalled()
  })

  it('falls back to the page top when a pushed hash has no matching section', async () => {
    const { router } = renderApp('/about')
    await screen.findByRole('heading', { level: 1, name: /We're building a better way/ })

    await act(async () => {
      await router.navigate('/product#missing-section')
    })
    expect(
      await screen.findByRole('heading', { level: 1, name: /Everything your accounting firm/ }),
    ).toBeInTheDocument()

    await waitFor(() => {
      expect(window.scrollTo).toHaveBeenCalledWith(PAGE_TOP)
    })
  })

  it('leaves browser back/forward scroll restoration alone', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/')
    await screen.findByRole('heading', { level: 1 })

    const header = screen.getByRole('banner')
    await user.click(within(header).getByRole('link', { name: 'Product' }))
    await screen.findByRole('heading', {
      level: 1,
      name: /Everything your accounting firm needs/,
    })
    expect(window.scrollTo).toHaveBeenCalledTimes(1)

    vi.mocked(window.scrollTo).mockClear()
    await act(async () => {
      await router.navigate(-1)
    })
    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: /Run your accounting firm with greater clarity and control/,
      }),
    ).toBeInTheDocument()
    expect(window.scrollTo).not.toHaveBeenCalled()
  })
})
