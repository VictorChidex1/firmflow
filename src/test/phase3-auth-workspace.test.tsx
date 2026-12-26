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
  updateProfileName: vi.fn(),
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
  updateCurrentUserDisplayName: authMocks.updateProfileName,
}))

const workspaceMocks = vi.hoisted(() => ({
  fetch: vi.fn(),
  ensureProfile: vi.fn(),
  createFirm: vi.fn(),
  fetchTeam: vi.fn(),
  invite: vi.fn(),
  preview: vi.fn(),
  accept: vi.fn(),
  updateSettings: vi.fn(),
  fetchAudit: vi.fn(),
  revokeSessions: vi.fn(),
  leave: vi.fn(),
}))

vi.mock('@/lib/workspace/workspaceService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/workspace/workspaceService')>()
  return {
    ...actual,
    fetchMyWorkspace: workspaceMocks.fetch,
    ensureUserProfile: workspaceMocks.ensureProfile,
    createFirm: workspaceMocks.createFirm,
    fetchFirmTeam: workspaceMocks.fetchTeam,
    createFirmInvitation: workspaceMocks.invite,
    fetchInvitationPreview: workspaceMocks.preview,
    acceptFirmInvitation: workspaceMocks.accept,
    updateFirmSettings: workspaceMocks.updateSettings,
    fetchFirmAuditEvents: workspaceMocks.fetchAudit,
    revokeMySessions: workspaceMocks.revokeSessions,
    leaveFirm: workspaceMocks.leave,
  }
})

const platformAdminMocks = vi.hoisted(() => ({ fetch: vi.fn() }))
vi.mock('@/lib/auth/platformAdminService', () => ({
  fetchPlatformAdminStatus: platformAdminMocks.fetch,
}))

const VERIFIED: TestUser = {
  uid: 'user-1',
  email: 'owner@firmflow.test',
  displayName: 'Firm Owner',
  emailVerified: true,
}

const UNVERIFIED: TestUser = {
  uid: 'user-2',
  email: 'new@firmflow.test',
  displayName: 'New User',
  emailVerified: false,
}

const PROFILE = {
  uid: VERIFIED.uid,
  displayName: 'Firm Owner',
  email: VERIFIED.email!,
  photoURL: null,
  createdAt: null,
  updatedAt: null,
}

const CONTACT = {
  email: 'hello@northwind.test',
  phone: '+1 555 010 1000',
  website: 'https://northwind.test',
  addressLine1: '1 Market Street',
  addressLine2: '',
  city: 'New York',
  region: 'NY',
  postalCode: '10001',
  country: 'United States',
}

const FIRM = {
  id: 'firm-1',
  displayName: 'Northwind Demo Advisory',
  slug: 'northwind-demo-advisory',
  timezone: 'UTC',
  locale: 'en-US',
  contact: CONTACT,
  status: 'active',
  role: 'owner',
  createdAt: '2026-12-20T00:00:00.000Z',
}

const DEFAULT_TEAM = {
  callerRole: 'owner',
  members: [
    {
      uid: VERIFIED.uid,
      email: VERIFIED.email,
      displayName: 'Firm Owner',
      role: 'owner',
      status: 'active',
      joinedAt: '2026-12-20T00:00:00.000Z',
      createdAt: '2026-12-20T00:00:00.000Z',
      updatedAt: null,
    },
  ],
  invitations: [],
}

const WORKSPACE = { profile: PROFILE, firms: [FIRM] }
const EMPTY_WORKSPACE = { profile: PROFILE, firms: [] }

let currentUser: TestUser | null = null

beforeEach(() => {
  currentUser = null
  document.cookie = ''
  authMocks.subscribe.mockReset()
  authMocks.subscribe.mockImplementation((callback: (user: TestUser | null) => void) => {
    callback(currentUser)
    return () => {}
  })
  authMocks.signIn.mockReset()
  authMocks.signOut.mockReset().mockResolvedValue(undefined)
  authMocks.signUp.mockReset()
  authMocks.reload.mockReset()
  authMocks.resend.mockReset().mockResolvedValue(undefined)
  authMocks.reset.mockReset().mockResolvedValue(undefined)
  authMocks.updateProfileName.mockReset().mockResolvedValue(undefined)
  workspaceMocks.fetch.mockReset().mockResolvedValue(WORKSPACE)
  workspaceMocks.ensureProfile.mockReset().mockResolvedValue(PROFILE)
  workspaceMocks.createFirm.mockReset()
  workspaceMocks.fetchTeam.mockReset().mockResolvedValue(DEFAULT_TEAM)
  workspaceMocks.invite.mockReset()
  workspaceMocks.preview.mockReset()
  workspaceMocks.accept.mockReset()
  workspaceMocks.updateSettings.mockReset().mockResolvedValue(undefined)
  workspaceMocks.fetchAudit.mockReset().mockResolvedValue([])
  workspaceMocks.revokeSessions.mockReset().mockResolvedValue(undefined)
  workspaceMocks.leave.mockReset().mockResolvedValue(undefined)
  platformAdminMocks.fetch.mockReset().mockResolvedValue(false)
  window.localStorage.clear()
})

describe('Phase 3 auth flows', () => {
  it('validates registration and creates an account, profile, and verification redirect', async () => {
    const user = userEvent.setup()
    authMocks.signUp.mockResolvedValue(UNVERIFIED)
    renderApp('/register')
    await screen.findByRole('heading', { level: 1, name: 'Create your FirmFlow account' })

    await user.click(screen.getByRole('button', { name: 'Create account' }))
    expect(screen.getByText('Enter your full name.')).toBeInTheDocument()
    expect(screen.getByText('Choose a password.')).toBeInTheDocument()

    await user.type(screen.getByLabelText(/^Full name/), 'New User')
    await user.type(screen.getByLabelText(/^Email address/), 'new@firmflow.test')
    await user.type(screen.getByLabelText(/^Password/), 'StrongPass1!')
    await user.type(screen.getByLabelText(/^Confirm password/), 'StrongPass1!')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Verify your email address' }),
    ).toBeInTheDocument()
    expect(authMocks.signUp).toHaveBeenCalledWith('new@firmflow.test', 'StrongPass1!', 'New User')
    expect(workspaceMocks.ensureProfile).toHaveBeenCalledWith('New User')
  })

  it('sends a password reset email and shows a non-enumerating confirmation', async () => {
    const user = userEvent.setup()
    renderApp('/forgot-password')
    await screen.findByRole('heading', { level: 1, name: 'Reset your password' })

    await user.type(screen.getByLabelText(/^Email address/), 'owner@firmflow.test')
    await user.click(screen.getByRole('button', { name: 'Send reset instructions' }))

    expect(await screen.findByRole('status')).toHaveTextContent(
      'If an account exists for owner@firmflow.test',
    )
    expect(authMocks.reset).toHaveBeenCalledWith('owner@firmflow.test')
  })

  it('resends verification and refreshes into the workspace once verified', async () => {
    const user = userEvent.setup()
    currentUser = UNVERIFIED
    authMocks.reload.mockResolvedValue({ ...UNVERIFIED, emailVerified: true })
    renderApp('/verify-email')
    await screen.findByRole('heading', { level: 1, name: 'Verify your email address' })

    await user.click(screen.getByRole('button', { name: 'Resend verification email' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Verification email sent.')
    expect(authMocks.resend).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole('button', { name: "I've verified my email" }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
  })

  it('redirects an unverified signed-in user away from /app to verification', async () => {
    currentUser = UNVERIFIED
    const { router } = renderApp('/app')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Verify your email address' }),
    ).toBeInTheDocument()
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/verify-email')
    })
    expect(workspaceMocks.fetch).not.toHaveBeenCalled()
  })
})

describe('Phase 3 firm workspace and invitations', () => {
  it('creates a firm from the setup screen and activates the new workspace', async () => {
    const user = userEvent.setup()
    currentUser = VERIFIED
    workspaceMocks.fetch.mockResolvedValueOnce(EMPTY_WORKSPACE).mockResolvedValueOnce(WORKSPACE)
    workspaceMocks.createFirm.mockResolvedValue({
      firmId: FIRM.id,
      firm: { ...FIRM, role: 'owner' },
    })
    renderApp('/app')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Set up your firm' }),
    ).toBeInTheDocument()
    await user.type(screen.getByLabelText(/^Firm name/), 'Northwind Demo Advisory')
    await user.click(screen.getByRole('button', { name: 'Create firm workspace' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
    expect(workspaceMocks.createFirm).toHaveBeenCalledWith({
      displayName: 'Northwind Demo Advisory',
      timezone: expect.any(String),
    })
    expect(await screen.findByText('Northwind Demo Advisory')).toBeInTheDocument()
  })

  it('lets an owner create an invite link from the Team page', async () => {
    const user = userEvent.setup()
    currentUser = VERIFIED
    workspaceMocks.fetchTeam.mockResolvedValue({
      callerRole: 'owner',
      members: [
        {
          uid: VERIFIED.uid,
          email: VERIFIED.email,
          displayName: 'Firm Owner',
          role: 'owner',
          status: 'active',
          joinedAt: '2026-12-01T00:00:00.000Z',
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: null,
        },
      ],
      invitations: [],
    })
    workspaceMocks.invite.mockResolvedValue({
      invitation: {
        id: 'inv-1',
        invitedEmail: 'teammate@firmflow.test',
        role: 'staff',
        status: 'pending',
        expiresAt: '2027-01-01T00:00:00.000Z',
      },
      token: 'synthetic-token-1234567890',
    })
    renderApp('/app/team')

    expect(await screen.findByRole('heading', { level: 1, name: 'Team' })).toBeInTheDocument()
    await user.type(await screen.findByLabelText(/^Email address/), 'teammate@firmflow.test')
    await user.click(screen.getByRole('button', { name: 'Create invite link' }))

    const linkInput = await screen.findByLabelText('Invitation link')
    expect(linkInput).toHaveValue(
      `${window.location.origin}/accept-invite?token=synthetic-token-1234567890`,
    )
    expect(workspaceMocks.invite).toHaveBeenCalledWith({
      firmId: FIRM.id,
      email: 'teammate@firmflow.test',
      role: 'staff',
    })
    expect(screen.getByText(/Email delivery is not configured yet/)).toBeInTheDocument()
  })

  it('accepts an invitation for the matching signed-in email and enters the workspace', async () => {
    const user = userEvent.setup()
    currentUser = { ...VERIFIED, email: 'invitee@firmflow.test' }
    workspaceMocks.preview.mockResolvedValue({
      firmId: FIRM.id,
      firmDisplayName: 'Northwind Demo Advisory',
      role: 'manager',
      invitedEmail: 'invitee@firmflow.test',
      status: 'pending',
      expiresAt: '2027-01-01T00:00:00.000Z',
    })
    workspaceMocks.accept.mockResolvedValue({
      firmId: FIRM.id,
      firm: { ...FIRM, role: 'manager' },
      replayed: false,
    })
    renderApp('/accept-invite?token=abcdefghijklmnopqrstuvwxyz123456')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Join Northwind Demo Advisory' }),
    ).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Accept invitation' }))

    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()
    expect(workspaceMocks.accept).toHaveBeenCalledWith('abcdefghijklmnopqrstuvwxyz123456')
    expect(window.localStorage.getItem(`firmflow.activeFirm.${VERIFIED.uid}`)).toBe(FIRM.id)
  })

  it('blocks invitation acceptance when the signed-in email does not match', async () => {
    currentUser = { ...VERIFIED, email: 'different@firmflow.test' }
    workspaceMocks.preview.mockResolvedValue({
      firmId: FIRM.id,
      firmDisplayName: 'Northwind Demo Advisory',
      role: 'staff',
      invitedEmail: 'invited@firmflow.test',
      status: 'pending',
      expiresAt: '2027-01-01T00:00:00.000Z',
    })
    renderApp('/accept-invite?token=abcdefghijklmnopqrstuvwxyz123456')

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'This invitation was sent to invited@firmflow.test',
    )
    expect(screen.queryByRole('button', { name: 'Accept invitation' })).not.toBeInTheDocument()
  })

  it('shows a read-only Team directory for staff without admin controls', async () => {
    currentUser = {
      ...VERIFIED,
      uid: 'staff-1',
      email: 'staff@firmflow.test',
      displayName: 'Staff',
    }
    workspaceMocks.fetch.mockResolvedValue({
      profile: { ...PROFILE, uid: 'staff-1', email: 'staff@firmflow.test', displayName: 'Staff' },
      firms: [{ ...FIRM, role: 'staff' }],
    })
    workspaceMocks.fetchTeam.mockResolvedValue({
      callerRole: 'staff',
      members: [
        {
          uid: 'staff-1',
          email: 'staff@firmflow.test',
          displayName: 'Staff',
          role: 'staff',
          status: 'active',
          joinedAt: '2026-12-01T00:00:00.000Z',
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: null,
        },
      ],
      invitations: [],
    })
    renderApp('/app/team')

    expect(await screen.findByRole('heading', { level: 1, name: 'Team' })).toBeInTheDocument()
    expect(await screen.findByText('staff@firmflow.test')).toBeInTheDocument()
    expect(screen.getByText(/Only owners and admins can manage members/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Create invite link' })).not.toBeInTheDocument()
    expect(screen.queryByLabelText(/Role for/)).not.toBeInTheDocument()
    expect(
      within(document.querySelector('main') as HTMLElement).getByText('staff@firmflow.test'),
    ).toBeInTheDocument()
  })

  it('keeps /app/settings on the Settings page when no firm is active', async () => {
    currentUser = VERIFIED
    workspaceMocks.fetch.mockResolvedValue(EMPTY_WORKSPACE)
    const { router } = renderApp('/app/settings')

    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/app/settings')
    const main = screen.getByRole('main')
    expect(await within(main).findByText('No firm selected')).toBeInTheDocument()
    expect(within(main).getByRole('link', { name: 'Set up your firm' })).toHaveAttribute(
      'href',
      '/app',
    )
    expect(within(main).getByText('owner@firmflow.test')).toBeInTheDocument()
    expect(screen.queryByRole('heading', { level: 1, name: 'Overview' })).not.toBeInTheDocument()
  })

  it('renders the full Settings layout for an active firm without redirecting', async () => {
    currentUser = VERIFIED
    workspaceMocks.fetchAudit.mockResolvedValue([
      {
        id: 'evt-1',
        actorUid: VERIFIED.uid,
        actorLabel: 'Firm Owner',
        action: 'firm.created',
        resourceType: 'firm',
        resourceId: FIRM.id,
        result: 'success',
        createdAt: '2026-12-20T00:00:00.000Z',
      },
    ])
    const { router } = renderApp('/app/settings')

    expect(await screen.findByRole('heading', { level: 1, name: 'Settings' })).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/app/settings')
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Firm profile' }),
    ).toBeInTheDocument()
    expect(screen.getByLabelText(/^Firm name/)).toHaveValue('Northwind Demo Advisory')
    expect(screen.getByRole('button', { name: 'Save firm profile' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Contact details' })).toBeInTheDocument()
    expect(screen.getByLabelText(/^Business email/)).toHaveValue('hello@northwind.test')
    expect(screen.getByRole('heading', { level: 2, name: 'Account details' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Security' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: /Team & access/ })).toBeInTheDocument()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Recent administrative activity' }),
    ).toBeInTheDocument()
    expect(await screen.findByText('Firm workspace created')).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Danger zone' })).toBeInTheDocument()
    expect(screen.getByText('0', { selector: 'dd' })).toBeInTheDocument()
    const sectionsNav = screen.getByRole('navigation', { name: 'Settings sections' })
    expect(within(sectionsNav).getByRole('link', { name: 'Contact details' })).toHaveAttribute(
      'href',
      '#contact-details',
    )
    expect(within(sectionsNav).getByRole('link', { name: 'Recent activity' })).toHaveAttribute(
      'href',
      '#recent-activity',
    )
    expect(screen.queryByRole('heading', { level: 1, name: 'Overview' })).not.toBeInTheDocument()
  })

  it('saves firm contact details through the server settings callable', async () => {
    const user = userEvent.setup()
    currentUser = VERIFIED
    renderApp('/app/settings')
    await screen.findByRole('heading', { level: 2, name: 'Contact details' })

    const city = screen.getByLabelText(/^City/)
    await user.clear(city)
    await user.type(city, 'Boston')
    const email = screen.getByLabelText(/^Business email/)
    await user.clear(email)
    await user.type(email, 'office@northwind.test')
    await user.click(screen.getByRole('button', { name: 'Save contact details' }))

    expect(await screen.findByText('Contact details saved.')).toBeInTheDocument()
    expect(workspaceMocks.updateSettings).toHaveBeenCalledWith({
      firmId: FIRM.id,
      contact: { ...CONTACT, email: 'office@northwind.test', city: 'Boston' },
    })
  })

  it('shows owner activity and hides admin activity/read-only controls for staff', async () => {
    currentUser = {
      ...VERIFIED,
      uid: 'staff-1',
      email: 'staff@firmflow.test',
      displayName: 'Staff Member',
    }
    workspaceMocks.fetch.mockResolvedValue({
      profile: {
        ...PROFILE,
        uid: 'staff-1',
        email: 'staff@firmflow.test',
        displayName: 'Staff Member',
      },
      firms: [{ ...FIRM, role: 'staff' }],
    })
    workspaceMocks.fetchTeam.mockResolvedValue({
      callerRole: 'staff',
      members: [
        {
          uid: 'staff-1',
          email: 'staff@firmflow.test',
          displayName: 'Staff Member',
          role: 'staff',
          status: 'active',
          joinedAt: '2026-12-20T00:00:00.000Z',
          createdAt: '2026-12-20T00:00:00.000Z',
          updatedAt: null,
        },
      ],
      invitations: [],
    })
    renderApp('/app/settings')

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Firm profile' }),
    ).toBeInTheDocument()
    expect(screen.getByText(/You have read-only access to firm settings/)).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save firm profile' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Save contact details' })).not.toBeInTheDocument()
    expect(
      screen.queryByRole('heading', { level: 2, name: 'Recent administrative activity' }),
    ).not.toBeInTheDocument()
    expect(workspaceMocks.fetchAudit).not.toHaveBeenCalled()
  })

  it('lets a non-owner leave the firm from the danger zone', async () => {
    const user = userEvent.setup()
    currentUser = {
      ...VERIFIED,
      uid: 'staff-1',
      email: 'staff@firmflow.test',
      displayName: 'Staff Member',
    }
    workspaceMocks.fetch.mockResolvedValue({
      profile: {
        ...PROFILE,
        uid: 'staff-1',
        email: 'staff@firmflow.test',
        displayName: 'Staff Member',
      },
      firms: [{ ...FIRM, role: 'staff' }],
    })
    workspaceMocks.fetchTeam.mockResolvedValue({
      callerRole: 'staff',
      members: [
        {
          uid: 'staff-1',
          email: 'staff@firmflow.test',
          displayName: 'Staff Member',
          role: 'staff',
          status: 'active',
          joinedAt: '2026-12-20T00:00:00.000Z',
          createdAt: '2026-12-20T00:00:00.000Z',
          updatedAt: null,
        },
      ],
      invitations: [],
    })
    renderApp('/app/settings')
    await screen.findByRole('heading', { level: 2, name: 'Danger zone' })

    await user.click(screen.getByRole('button', { name: 'Leave firm' }))
    const dialog = await screen.findByRole('dialog')
    await user.click(within(dialog).getByRole('button', { name: 'Leave firm' }))

    await waitFor(() => {
      expect(workspaceMocks.leave).toHaveBeenCalledWith(FIRM.id)
    })
  })
})
