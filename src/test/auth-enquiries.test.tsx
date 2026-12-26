import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { renderApp } from './render'

type TestUser = {
  uid: string
  email: string | null
  displayName: string | null
  emailVerified: boolean
}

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
  subscribeToAuthChanges: (callback: (user: TestUser | null) => void) => {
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

const enquiryMocks = vi.hoisted(() => ({ list: vi.fn() }))

vi.mock('@/features/enquiries/enquiriesService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/enquiries/enquiriesService')>()
  return { ...actual, listContactEnquiries: enquiryMocks.list }
})

const platformAdminMocks = vi.hoisted(() => ({ fetch: vi.fn() }))

vi.mock('@/lib/auth/platformAdminService', () => ({
  fetchPlatformAdminStatus: platformAdminMocks.fetch,
}))

const workspaceMocks = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('@/lib/workspace/workspaceService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/workspace/workspaceService')>()
  return { ...actual, fetchMyWorkspace: workspaceMocks.fetch }
})

import { mapSignInError, safeNextPath } from '@/features/auth/loginHelpers'

const ADMIN: TestUser = {
  uid: 'admin-1',
  email: 'admin@firmflow.test',
  displayName: null,
  emailVerified: true,
}
const MEMBER: TestUser = {
  uid: 'member-1',
  email: 'member@firmflow.test',
  displayName: null,
  emailVerified: true,
}

const ENQUIRY_1 = {
  id: 'msg-1',
  name: 'Avery Synthetic',
  workEmail: 'avery@example.invalid',
  firmName: 'Northwind Demo',
  enquiryType: 'product',
  message: 'Synthetic message one about onboarding workflows.',
  websiteUrl: 'https://example.invalid',
  status: 'new',
  createdAt: '2026-12-24T00:00:00.000Z',
}

const ENQUIRY_2 = {
  ...ENQUIRY_1,
  id: 'msg-2',
  name: 'Jordan Sample',
  workEmail: 'jordan@example.invalid',
  firmName: 'Harbor Demo',
  enquiryType: 'general',
  message: 'Second synthetic message.',
}

let currentUser: TestUser | null = null

beforeEach(() => {
  currentUser = null
  authMocks.subscribe.mockReset()
  authMocks.subscribe.mockImplementation((callback: (user: TestUser | null) => void) => {
    callback(currentUser)
    return () => {}
  })
  authMocks.signIn.mockReset()
  authMocks.signOut.mockReset().mockResolvedValue(undefined)
  enquiryMocks.list.mockReset()
  platformAdminMocks.fetch.mockReset()
  platformAdminMocks.fetch.mockImplementation(async () => currentUser?.uid === ADMIN.uid)
  workspaceMocks.fetch.mockReset().mockResolvedValue({
    profile: {
      uid: 'admin-1',
      displayName: 'Platform Admin',
      email: 'admin@firmflow.test',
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

async function fillCredentials(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^Email address/), 'admin@firmflow.test')
  await user.type(screen.getByLabelText(/^Password/), 'FirmFlow-Demo-2026!')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
}

describe('login and route protection', () => {
  it('redirects signed-out visitors away from /app/enquiries to the sign-in page', async () => {
    renderApp('/app/enquiries')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in to FirmFlow' }),
    ).toBeInTheDocument()
    expect(enquiryMocks.list).not.toHaveBeenCalled()
  })

  it('validates the sign-in form before calling auth', async () => {
    const user = userEvent.setup()
    renderApp('/login')
    await screen.findByRole('heading', { level: 1, name: 'Sign in to FirmFlow' })

    await user.click(screen.getByRole('button', { name: 'Sign in' }))

    expect(screen.getByText('Enter your email address.')).toBeInTheDocument()
    expect(screen.getByText('Enter your password.')).toBeInTheDocument()
    expect(authMocks.signIn).not.toHaveBeenCalled()
  })

  it('shows a safe error for invalid credentials and preserves the email', async () => {
    const user = userEvent.setup()
    authMocks.signIn.mockRejectedValueOnce({ code: 'auth/invalid-credential' })
    renderApp('/login')
    await screen.findByRole('heading', { level: 1, name: 'Sign in to FirmFlow' })

    await fillCredentials(user)

    expect(await screen.findByRole('alert')).toHaveTextContent('Email or password is incorrect.')
    expect(screen.getByLabelText(/^Email address/)).toHaveValue('admin@firmflow.test')
    expect(screen.getByLabelText(/^Password/)).toHaveValue('FirmFlow-Demo-2026!')
  })

  it('signs in an admin and redirects to the protected enquiries inbox', async () => {
    const user = userEvent.setup()
    authMocks.signIn.mockResolvedValue(ADMIN)
    platformAdminMocks.fetch.mockResolvedValue(true)
    enquiryMocks.list.mockResolvedValue({ items: [ENQUIRY_1], nextCursor: null })
    renderApp('/app/enquiries')
    await screen.findByRole('heading', { level: 1, name: 'Sign in to FirmFlow' })

    await fillCredentials(user)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contact enquiries' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Avery Synthetic')).toBeInTheDocument()
    expect(authMocks.signIn).toHaveBeenCalledWith('admin@firmflow.test', 'FirmFlow-Demo-2026!')
    expect(enquiryMocks.list).toHaveBeenCalledWith({ limit: 25 })
  })

  it('shows permission denied for a signed-in non-admin and lets them sign out', async () => {
    const user = userEvent.setup()
    currentUser = MEMBER
    enquiryMocks.list.mockRejectedValue({ code: 'functions/permission-denied' })
    renderApp('/app/enquiries')

    expect(
      await screen.findByText("You don't have access to contact enquiries"),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Sign out' }))

    expect(authMocks.signOut).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in to FirmFlow' }),
    ).toBeInTheDocument()
  })

  it('safely normalises post-login redirect paths with /app as the default landing', () => {
    expect(safeNextPath('/app/enquiries')).toBe('/app/enquiries')
    expect(safeNextPath('//evil.example')).toBe('/app')
    expect(safeNextPath('https://evil.example')).toBe('/app')
    expect(safeNextPath('/login?next=/app')).toBe('/app')
    expect(safeNextPath(undefined)).toBe('/app')
  })

  it('lands a default sign-in on the Overview dashboard', async () => {
    const user = userEvent.setup()
    authMocks.signIn.mockResolvedValue(ADMIN)
    platformAdminMocks.fetch.mockResolvedValue(true)
    enquiryMocks.list.mockResolvedValue({ items: [ENQUIRY_1], nextCursor: null })
    const { router } = renderApp('/login')
    await screen.findByRole('heading', { level: 1, name: 'Sign in to FirmFlow' })

    await fillCredentials(user)

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/app')
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Contact enquiries' }),
    ).toBeInTheDocument()
  })

  it('maps auth errors to safe messages', () => {
    expect(mapSignInError({ code: 'auth/invalid-credential' })).toMatch(
      /Email or password is incorrect/,
    )
    expect(mapSignInError({ code: 'auth/too-many-requests' })).toMatch(/Too many attempts/)
    expect(mapSignInError({ code: 'auth/network-request-failed' })).toMatch(/couldn't sign you in/)
    expect(mapSignInError(new Error('raw stack'))).not.toMatch(/raw stack/)
  })
})

describe('protected enquiries inbox', () => {
  it('lists enquiries, opens a message, and paginates with a cursor', async () => {
    const user = userEvent.setup()
    currentUser = ADMIN
    enquiryMocks.list
      .mockResolvedValueOnce({ items: [ENQUIRY_1], nextCursor: 'msg-1' })
      .mockResolvedValueOnce({ items: [ENQUIRY_2], nextCursor: null })
    renderApp('/app/enquiries')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Contact enquiries' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Avery Synthetic')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Load more' }))
    expect(await screen.findByText('Jordan Sample')).toBeInTheDocument()
    expect(enquiryMocks.list).toHaveBeenNthCalledWith(2, { limit: 25, cursor: 'msg-1' })
    expect(screen.queryByRole('button', { name: 'Load more' })).not.toBeInTheDocument()

    await user.click(screen.getAllByRole('button', { name: 'View message' })[0]!)
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(ENQUIRY_1.message)).toBeInTheDocument()
    expect(within(dialog).getByRole('link', { name: 'avery@example.invalid' })).toHaveAttribute(
      'href',
      'mailto:avery@example.invalid',
    )
  })

  it('shows an honest empty state when there are no enquiries', async () => {
    currentUser = ADMIN
    enquiryMocks.list.mockResolvedValue({ items: [], nextCursor: null })
    renderApp('/app/enquiries')

    expect(await screen.findByText('No contact enquiries yet')).toBeInTheDocument()
  })

  it('shows an error state with retry for unexpected failures', async () => {
    const user = userEvent.setup()
    currentUser = ADMIN
    enquiryMocks.list
      .mockRejectedValueOnce({ code: 'functions/internal' })
      .mockResolvedValueOnce({ items: [ENQUIRY_1], nextCursor: null })
    renderApp('/app/enquiries')

    expect(
      await screen.findByText(
        'Could not load contact enquiries. Check your connection and try again.',
      ),
    ).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Avery Synthetic')).toBeInTheDocument()
  })

  it('shows the full enquiries inbox inside Overview for platform admins', async () => {
    const user = userEvent.setup()
    currentUser = ADMIN
    enquiryMocks.list
      .mockResolvedValueOnce({ items: [ENQUIRY_1], nextCursor: 'msg-1' })
      .mockResolvedValueOnce({ items: [ENQUIRY_2], nextCursor: null })
    renderApp('/app')

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Contact enquiries' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Avery Synthetic')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Open full inbox' })).toHaveAttribute(
      'href',
      '/app/enquiries',
    )
    expect(enquiryMocks.list).toHaveBeenNthCalledWith(1, { limit: 25 })

    await user.click(screen.getByRole('button', { name: 'Load more' }))
    expect(await screen.findByText('Jordan Sample')).toBeInTheDocument()
    expect(enquiryMocks.list).toHaveBeenNthCalledWith(2, { limit: 25, cursor: 'msg-1' })

    await user.click(screen.getAllByRole('button', { name: 'View message' })[0]!)
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByText(ENQUIRY_1.message)).toBeInTheDocument()
  })
})

describe('Firm Workspace navigation and account menu', () => {
  it('redirects signed-out visitors from /app to sign in without loading workspace data', async () => {
    renderApp('/app')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in to FirmFlow' }),
    ).toBeInTheDocument()
    expect(platformAdminMocks.fetch).not.toHaveBeenCalled()
    expect(workspaceMocks.fetch).not.toHaveBeenCalled()
    expect(enquiryMocks.list).not.toHaveBeenCalled()
  })

  it('shows the whole workspace navigation to platform admins and an account menu', async () => {
    const user = userEvent.setup()
    currentUser = ADMIN
    enquiryMocks.list.mockResolvedValue({ items: [], nextCursor: null })
    renderApp('/app')

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    for (const label of [
      'Overview',
      'Leads',
      'Clients',
      'Onboarding',
      'Tasks',
      'Follow-ups',
      'Enquiries',
      'Team',
      'Settings',
    ]) {
      expect(await within(nav).findByRole('link', { name: label })).toBeInTheDocument()
    }
    expect(within(nav).getByRole('link', { name: 'Enquiries' })).toHaveAttribute(
      'href',
      '/app/enquiries',
    )

    await user.click(screen.getByRole('button', { name: 'Account menu' }))
    await user.click(await screen.findByRole('menuitem', { name: /Sign out/i }))

    expect(authMocks.signOut).toHaveBeenCalledTimes(1)
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Sign in to FirmFlow' }),
    ).toBeInTheDocument()
  })

  it('hides Enquiries and the Overview inbox from signed-in non-admins', async () => {
    currentUser = MEMBER
    renderApp('/app')

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
    await waitFor(() => {
      expect(platformAdminMocks.fetch).toHaveBeenCalledTimes(1)
    })
    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    expect(within(nav).queryByRole('link', { name: 'Enquiries' })).not.toBeInTheDocument()
    expect(within(nav).getByRole('link', { name: 'Leads' })).toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Contact enquiries' }),
    ).not.toBeInTheDocument()
    expect(enquiryMocks.list).not.toHaveBeenCalled()
  })
})
