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

const authMocks = vi.hoisted(() => ({ subscribe: vi.fn(), signOut: vi.fn() }))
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

const clientMocks = vi.hoisted(() => ({
  listTemplates: vi.fn(),
  createTemplate: vi.fn(),
  updateTemplate: vi.fn(),
  convertLead: vi.fn(),
  listClients: vi.fn(),
  getClient: vi.fn(),
  updateClient: vi.fn(),
  listOnboardings: vi.fn(),
  updateStep: vi.fn(),
  setStepStatus: vi.fn(),
  pause: vi.fn(),
  resume: vi.fn(),
  cancel: vi.fn(),
}))
vi.mock('@/features/clients/clientService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/clients/clientService')>()
  return {
    ...actual,
    listOnboardingTemplates: clientMocks.listTemplates,
    createOnboardingTemplate: clientMocks.createTemplate,
    updateOnboardingTemplate: clientMocks.updateTemplate,
    convertLeadToClient: clientMocks.convertLead,
    listClients: clientMocks.listClients,
    getClient: clientMocks.getClient,
    updateClient: clientMocks.updateClient,
    listOnboardings: clientMocks.listOnboardings,
    updateOnboardingStep: clientMocks.updateStep,
    setOnboardingStepStatus: clientMocks.setStepStatus,
    pauseOnboarding: clientMocks.pause,
    resumeOnboarding: clientMocks.resume,
    cancelOnboarding: clientMocks.cancel,
  }
})

const leadMocks = vi.hoisted(() => ({
  get: vi.fn(),
  listActivity: vi.fn(),
  assign: vi.fn(),
  changeStatus: vi.fn(),
  addActivity: vi.fn(),
  update: vi.fn(),
  create: vi.fn(),
  findDuplicates: vi.fn(),
  list: vi.fn(),
  summary: vi.fn(),
}))
vi.mock('@/features/leads/leadService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/leads/leadService')>()
  return {
    ...actual,
    getLead: leadMocks.get,
    listLeadActivity: leadMocks.listActivity,
    assignLead: leadMocks.assign,
    changeLeadStatus: leadMocks.changeStatus,
    addLeadActivity: leadMocks.addActivity,
    updateLead: leadMocks.update,
    createLead: leadMocks.create,
    findLeadDuplicateCandidates: leadMocks.findDuplicates,
    listLeads: leadMocks.list,
    fetchLeadSummary: leadMocks.summary,
  }
})

const OWNER: TestUser = {
  uid: 'owner-1',
  email: 'owner@firmflow.test',
  displayName: 'Firm Owner',
  emailVerified: true,
}
const STAFF: TestUser = {
  uid: 'staff-1',
  email: 'staff@firmflow.test',
  displayName: 'Staff Member',
  emailVerified: true,
}

const PROFILE = {
  uid: OWNER.uid,
  displayName: 'Firm Owner',
  email: OWNER.email,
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
const STAFF_WORKSPACE = {
  profile: PROFILE,
  firms: [{ ...FIRM, role: 'staff' }],
}
const WORKSPACE = { profile: PROFILE, firms: [FIRM] }

const MEMBERS = [
  {
    uid: 'owner-1',
    email: 'owner@firmflow.test',
    displayName: 'Firm Owner',
    role: 'owner',
    status: 'active',
    joinedAt: null,
    createdAt: null,
    updatedAt: null,
  },
  {
    uid: 'staff-1',
    email: 'staff@firmflow.test',
    displayName: 'Staff Member',
    role: 'staff',
    status: 'active',
    joinedAt: null,
    createdAt: null,
    updatedAt: null,
  },
]
const TEAM = { callerRole: 'owner', members: MEMBERS, invitations: [] }

const CLIENT1 = {
  id: 'client-1',
  displayName: 'Northwind Demo LLC',
  clientType: 'business' as const,
  primaryContactName: 'Avery Synthetic',
  email: 'avery@example.com',
  phone: '+1 555 010 1000',
  status: 'onboarding' as const,
  relationshipOwnerUid: 'owner-1',
  relationshipOwnerLabel: 'Firm Owner',
  sourceLeadId: 'lead-1',
  onboardingId: 'onboarding-1',
  serviceCategories: ['Bookkeeping'],
  startDate: null,
  internalNotes: 'Converted from qualified lead.',
  createdBy: 'owner-1',
  updatedBy: 'owner-1',
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-21T09:00:00.000Z',
  onboarding: {
    id: 'onboarding-1',
    status: 'in_progress' as const,
    requiredStepCount: 2,
    completedRequiredCount: 1,
  },
}

const TEMPLATE = {
  id: 'template-1',
  name: 'Client Onboarding Checklist',
  description: 'Standard new-client onboarding.',
  status: 'active',
  steps: [
    {
      title: 'Collect signed engagement letter',
      description: 'Signed copy stored in firm records.',
      isRequired: true,
      sortOrder: 0,
    },
    { title: 'Confirm billing contact', description: '', isRequired: true, sortOrder: 1 },
  ],
  createdBy: 'owner-1',
  updatedBy: 'owner-1',
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-20T09:00:00.000Z',
}

const STEP1 = {
  id: 'step-1',
  onboardingId: 'onboarding-1',
  title: 'Collect signed engagement letter',
  description: 'Signed copy stored in firm records.',
  status: 'not_started' as const,
  isRequired: true,
  assignedTo: 'staff-1',
  assignedToLabel: 'Staff Member',
  dueAt: '2026-12-30T12:00:00.000Z',
  completedAt: null,
  completedBy: null,
  blockReason: null,
  waivedAt: null,
  waivedBy: null,
  waiverReason: null,
  sortOrder: 0,
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-20T09:00:00.000Z',
}
const STEP2 = {
  ...STEP1,
  id: 'step-2',
  title: 'Confirm billing contact',
  description: '',
  assignedTo: 'owner-1',
  assignedToLabel: 'Firm Owner',
  sortOrder: 1,
}

const ONBOARDING = {
  id: 'onboarding-1',
  clientId: 'client-1',
  templateId: 'template-1',
  templateName: 'Client Onboarding Checklist',
  status: 'in_progress' as const,
  assignedTo: 'owner-1',
  assignedToLabel: 'Firm Owner',
  startedAt: '2026-12-20T10:00:00.000Z',
  targetCompletionAt: null,
  completedAt: null,
  requiredStepCount: 2,
  completedRequiredCount: 0,
  totalStepCount: 3,
  pauseReason: null,
  pausedAt: null,
  cancelReason: null,
  cancelledAt: null,
  createdBy: 'owner-1',
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-21T09:00:00.000Z',
}

const CLIENT_DETAIL = {
  client: CLIENT1,
  onboarding: {
    ...ONBOARDING,
    steps: [
      STEP1,
      STEP2,
      {
        ...STEP1,
        id: 'step-3',
        title: 'Schedule kickoff call',
        isRequired: false,
        assignedTo: null,
        assignedToLabel: '',
        sortOrder: 2,
      },
    ],
  },
  sourceLead: {
    id: 'lead-1',
    displayName: 'Avery Synthetic',
    companyName: 'Northwind Demo LLC',
    status: 'won' as const,
  },
  tasks: [],
  followUps: [],
  activity: {
    items: [
      {
        id: 'act-1',
        type: 'client_created',
        actorUid: 'owner-1',
        actorLabel: 'Firm Owner',
        summary: 'Client created from lead conversion',
        metadata: {},
        createdAt: '2026-12-20T09:00:00.000Z',
      },
    ],
    nextCursor: null,
  },
}

const LEAD1 = {
  id: 'lead-1',
  displayName: 'Avery Synthetic',
  companyName: 'Northwind Demo LLC',
  email: 'avery@example.com',
  phone: '+1 555 010 1000',
  source: 'referral' as const,
  sourceDetail: '',
  serviceInterest: 'Bookkeeping',
  notes: 'Interested in monthly bookkeeping.',
  status: 'qualified' as const,
  assignedTo: 'staff-1',
  assignedToLabel: 'Staff Member',
  lastContactedAt: '2026-12-20T10:00:00.000Z',
  nextFollowUpAt: '2026-12-28T10:00:00.000Z',
  closedReason: null,
  closedAt: null,
  convertedClientId: null,
  onboardingId: null,
  createdBy: 'owner-1',
  updatedBy: 'owner-1',
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-21T09:00:00.000Z',
  isOpen: true,
  nextActionState: 'upcoming' as const,
}

let currentUser: TestUser | null = OWNER

beforeEach(() => {
  vi.clearAllMocks()
  currentUser = OWNER
  window.localStorage.clear()
  authMocks.subscribe.mockImplementation((callback: (user: TestUser | null) => void) => {
    callback(currentUser)
  })
  workspaceMocks.fetch.mockResolvedValue(WORKSPACE)
  workspaceMocks.fetchTeam.mockResolvedValue(TEAM)
  platformAdminMocks.fetch.mockResolvedValue({ isAdmin: false, role: null })
  clientMocks.listClients.mockResolvedValue({ items: [CLIENT1], nextCursor: null })
  clientMocks.getClient.mockResolvedValue(CLIENT_DETAIL)
  clientMocks.listOnboardings.mockResolvedValue({
    items: [{ ...ONBOARDING, clientName: 'Northwind Demo LLC' }],
    nextCursor: null,
  })
  clientMocks.listTemplates.mockResolvedValue([TEMPLATE])
  clientMocks.setStepStatus.mockResolvedValue(ONBOARDING)
  clientMocks.pause.mockResolvedValue({ ...ONBOARDING, status: 'paused' })
  clientMocks.convertLead.mockResolvedValue({
    clientId: 'client-new',
    onboardingId: 'onboarding-new',
    leadId: 'lead-1',
    replayed: false,
    client: {
      id: 'client-new',
      displayName: 'Northwind Demo LLC',
      clientType: 'business',
      status: 'onboarding',
      onboardingId: 'onboarding-new',
    },
  })
  leadMocks.get.mockResolvedValue({
    lead: LEAD1,
    activity: {
      items: [
        {
          id: 'lead-act-1',
          type: 'lead_created',
          actorUid: 'owner-1',
          actorLabel: 'Firm Owner',
          summary: 'Lead created',
          note: '',
          metadata: {},
          createdAt: '2026-12-20T09:00:00.000Z',
        },
      ],
      nextCursor: null,
    },
  })
})

describe('Phase 5 client and onboarding UI', () => {
  it('lists clients with onboarding progress, supports search, and links to detail', async () => {
    const user = userEvent.setup()
    renderApp('/app/clients')

    const link = await screen.findByRole('link', { name: 'Northwind Demo LLC' })
    expect(link.getAttribute('href')).toBe('/app/clients/client-1')
    expect(screen.getAllByText('1 / 2 required').length).toBeGreaterThan(0)

    await user.type(screen.getByLabelText('Search clients'), 'northwind')
    await user.click(screen.getByRole('button', { name: 'Search' }))

    await waitFor(() => {
      expect(clientMocks.listClients).toHaveBeenCalledWith(
        expect.objectContaining({ firmId: 'firm-1', search: 'northwind', limit: 25 }),
      )
    })
  })

  it('lets assigned staff complete only their own onboarding step', async () => {
    currentUser = STAFF
    workspaceMocks.fetch.mockResolvedValue(STAFF_WORKSPACE)
    const user = userEvent.setup()
    renderApp('/app/clients/client-1')

    const heading = await screen.findByRole('heading', { name: 'Northwind Demo LLC' })
    expect(heading).toBeTruthy()
    expect(screen.getByText(/1 of 2 required|0 of 2 required/)).toBeTruthy()

    const stepOne = screen.getByText('Collect signed engagement letter').closest('li')
    expect(stepOne).not.toBeNull()
    await user.click(within(stepOne as HTMLElement).getByRole('button', { name: /Mark complete/ }))

    await waitFor(() => {
      expect(clientMocks.setStepStatus).toHaveBeenCalledWith({
        firmId: 'firm-1',
        onboardingId: 'onboarding-1',
        stepId: 'step-1',
        status: 'completed',
        reason: '',
      })
    })

    const stepTwo = screen.getByText('Confirm billing contact').closest('li')
    expect(
      within(stepTwo as HTMLElement).queryByRole('button', { name: /Mark complete/ }),
    ).toBeNull()
    expect(screen.queryByRole('button', { name: /Pause onboarding/ })).toBeNull()
  })

  it('lets a manager pause onboarding with a recorded reason', async () => {
    const user = userEvent.setup()
    renderApp('/app/clients/client-1')

    await screen.findByRole('heading', { name: 'Northwind Demo LLC' })
    await user.click(screen.getByRole('button', { name: /Pause onboarding/ }))
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/Reason/), 'Waiting on signed letter')
    await user.click(within(dialog).getByRole('button', { name: 'Confirm' }))

    await waitFor(() => {
      expect(clientMocks.pause).toHaveBeenCalledWith({
        firmId: 'firm-1',
        onboardingId: 'onboarding-1',
        reason: 'Waiting on signed letter',
      })
    })
  })

  it('shows onboarding queue and owner-managed templates', async () => {
    const user = userEvent.setup()
    renderApp('/app/onboarding')

    await screen.findByRole('link', { name: 'Northwind Demo LLC' })
    await user.click(screen.getByRole('tab', { name: 'Templates' }))

    await screen.findByText('Client Onboarding Checklist')
    expect(screen.getByRole('button', { name: /New template/ })).toBeTruthy()
    expect(screen.getByRole('button', { name: /Archive/ })).toBeTruthy()
  })

  it('converts an eligible lead from the lead detail dialog and navigates to the client', async () => {
    const user = userEvent.setup()
    clientMocks.getClient.mockResolvedValue({
      ...CLIENT_DETAIL,
      client: { ...CLIENT1, id: 'client-new', displayName: 'Northwind Demo LLC' },
      onboarding: { ...CLIENT_DETAIL.onboarding, id: 'onboarding-new', clientId: 'client-new' },
    })
    const { router } = renderApp('/app/leads/lead-1')

    await screen.findByRole('heading', { name: 'Avery Synthetic' })
    const convertButtons = screen.getAllByRole('button', { name: 'Convert to client' })
    await user.click(convertButtons[0]!)

    const dialog = await screen.findByRole('dialog')
    await waitFor(() => {
      expect(
        within(dialog).getByRole('option', { name: /Client Onboarding Checklist/ }),
      ).toBeTruthy()
    })
    await user.click(within(dialog).getByRole('button', { name: 'Convert to client' }))

    await waitFor(() => {
      expect(clientMocks.convertLead).toHaveBeenCalledWith(
        expect.objectContaining({
          firmId: 'firm-1',
          leadId: 'lead-1',
          templateId: 'template-1',
          idempotencyKey: expect.stringMatching(/^conv-/),
          client: expect.objectContaining({
            displayName: 'Northwind Demo LLC',
            primaryContactName: 'Avery Synthetic',
            email: 'avery@example.com',
            relationshipOwnerUid: 'staff-1',
          }),
        }),
      )
    })
    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/app/clients/client-new')
    })
  })
})
