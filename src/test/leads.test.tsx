import { screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { fromDateTimeLocalValue, toDateTimeLocalValue } from '@/features/leads/leadFormat'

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

const leadMocks = vi.hoisted(() => ({
  list: vi.fn(),
  get: vi.fn(),
  listActivity: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  assign: vi.fn(),
  changeStatus: vi.fn(),
  addActivity: vi.fn(),
  findDuplicates: vi.fn(),
  summary: vi.fn(),
}))

vi.mock('@/features/leads/leadService', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/leads/leadService')>()
  return {
    ...actual,
    listLeads: leadMocks.list,
    getLead: leadMocks.get,
    listLeadActivity: leadMocks.listActivity,
    createLead: leadMocks.create,
    updateLead: leadMocks.update,
    assignLead: leadMocks.assign,
    changeLeadStatus: leadMocks.changeStatus,
    addLeadActivity: leadMocks.addActivity,
    findLeadDuplicateCandidates: leadMocks.findDuplicates,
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
  createdBy: 'owner-1',
  updatedBy: 'owner-1',
  createdAt: '2026-12-20T09:00:00.000Z',
  updatedAt: '2026-12-21T09:00:00.000Z',
  isOpen: true,
  nextActionState: 'overdue' as const,
}

const LEAD2 = {
  ...LEAD1,
  id: 'lead-2',
  displayName: 'Jordan Sample',
  companyName: 'Harbor Demo',
  email: 'jordan@example.com',
  status: 'new' as const,
  nextActionState: 'none' as const,
  nextFollowUpAt: null,
  assignedTo: null,
  assignedToLabel: '',
}

const NEW_LEAD = {
  ...LEAD1,
  id: 'lead-new',
  displayName: 'New Prospect',
  email: 'new@example.com',
  status: 'new' as const,
  assignedTo: null,
  assignedToLabel: '',
  nextActionState: 'none' as const,
  nextFollowUpAt: null,
}

const ACTIVITY1 = {
  id: 'act-1',
  type: 'lead_created',
  actorUid: 'owner-1',
  actorLabel: 'Firm Owner',
  summary: 'Lead created',
  note: '',
  metadata: {},
  createdAt: '2026-12-20T09:00:00.000Z',
}

const SUMMARY = {
  stageCounts: {
    new: 2,
    contacted: 1,
    qualified: 1,
    proposal: 0,
    won: 0,
    lost: 0,
    disqualified: 0,
  },
  followUps: { overdue: 1, dueToday: 1, noNextAction: 1 },
}

let currentUser: TestUser | null = OWNER

beforeEach(() => {
  currentUser = OWNER
  authMocks.subscribe.mockReset()
  authMocks.subscribe.mockImplementation((callback: (user: TestUser | null) => void) => {
    callback(currentUser)
    return () => {}
  })
  workspaceMocks.fetch.mockReset().mockResolvedValue(WORKSPACE)
  workspaceMocks.fetchTeam.mockReset().mockResolvedValue({
    callerRole: 'owner',
    members: MEMBERS,
    invitations: [],
  })
  platformAdminMocks.fetch.mockReset().mockResolvedValue(false)
  leadMocks.list.mockReset().mockResolvedValue({ items: [LEAD1], nextCursor: null })
  leadMocks.get.mockReset().mockResolvedValue({
    lead: LEAD1,
    activity: { items: [ACTIVITY1], nextCursor: null },
  })
  leadMocks.listActivity.mockReset().mockResolvedValue({ items: [], nextCursor: null })
  leadMocks.create.mockReset().mockResolvedValue(NEW_LEAD)
  leadMocks.update.mockReset().mockResolvedValue(LEAD1)
  leadMocks.assign.mockReset().mockResolvedValue(LEAD1)
  leadMocks.changeStatus.mockReset().mockResolvedValue(LEAD1)
  leadMocks.addActivity.mockReset().mockResolvedValue(ACTIVITY1)
  leadMocks.findDuplicates.mockReset().mockResolvedValue([])
  leadMocks.summary.mockReset().mockResolvedValue(SUMMARY)
  window.localStorage.clear()
})

describe('lead list, filters and cursor pagination', () => {
  it('renders bounded leads, summary counts, and applies search and filters', async () => {
    const user = userEvent.setup()
    renderApp('/app/leads')

    expect(await screen.findByRole('heading', { level: 1, name: 'Leads' })).toBeInTheDocument()
    expect((await screen.findAllByText('Avery Synthetic')).length).toBeGreaterThan(0)
    expect(screen.getAllByText('Northwind Demo LLC').length).toBeGreaterThan(0)
    expect(leadMocks.list).toHaveBeenCalledWith({ firmId: 'firm-1', limit: 25 })
    expect(await screen.findByRole('button', { name: /Qualified/ })).toHaveTextContent('1')

    await user.type(screen.getByLabelText('Search leads'), 'avery')
    await user.click(screen.getByRole('button', { name: 'Search' }))
    await waitFor(() => {
      expect(leadMocks.list).toHaveBeenCalledWith({
        firmId: 'firm-1',
        limit: 25,
        search: 'avery',
      })
    })

    await user.selectOptions(screen.getByLabelText('Filter by status'), 'contacted')
    await waitFor(() => {
      expect(leadMocks.list).toHaveBeenCalledWith({
        firmId: 'firm-1',
        limit: 25,
        search: 'avery',
        status: 'contacted',
      })
    })

    await user.click(screen.getByRole('button', { name: /^Overdue/ }))
    await waitFor(() => {
      expect(leadMocks.list).toHaveBeenCalledWith({
        firmId: 'firm-1',
        limit: 25,
        nextAction: 'overdue',
      })
    })
    expect(screen.getByLabelText('Search leads')).toBeDisabled()
  })

  it('loads the next page with a cursor and appends results without duplicates', async () => {
    const user = userEvent.setup()
    leadMocks.list
      .mockResolvedValueOnce({ items: [LEAD1], nextCursor: 'cursor-1' })
      .mockResolvedValueOnce({ items: [LEAD2], nextCursor: null })
    renderApp('/app/leads')

    expect((await screen.findAllByText('Avery Synthetic')).length).toBeGreaterThan(0)
    await user.click(screen.getByRole('button', { name: 'Load more leads' }))
    expect((await screen.findAllByText('Jordan Sample')).length).toBeGreaterThan(0)
    expect(leadMocks.list).toHaveBeenLastCalledWith({
      firmId: 'firm-1',
      limit: 25,
      cursor: 'cursor-1',
    })
    expect(screen.queryByRole('button', { name: 'Load more leads' })).not.toBeInTheDocument()
  })

  it('shows the honest empty state when there are no leads', async () => {
    leadMocks.list.mockResolvedValue({ items: [], nextCursor: null })
    renderApp('/app/leads')

    expect(await screen.findByText('No leads yet')).toBeInTheDocument()
  })
})

describe('lead creation and duplicate review', () => {
  it('requires duplicate review with explicit acknowledgement before creation', async () => {
    const user = userEvent.setup()
    leadMocks.list.mockResolvedValue({ items: [], nextCursor: null })
    leadMocks.findDuplicates.mockResolvedValue([
      {
        id: 'lead-1',
        displayName: 'Avery Synthetic',
        companyName: 'Northwind Demo LLC',
        email: 'avery@example.com',
        phone: '',
        status: 'qualified',
        reasons: ['email'],
      },
    ])
    leadMocks.get.mockResolvedValue({
      lead: NEW_LEAD,
      activity: { items: [ACTIVITY1], nextCursor: null },
    })
    renderApp('/app/leads')

    await screen.findByText('No leads yet')
    await user.click(screen.getAllByRole('button', { name: 'Add lead' })[0]!)
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/^Contact name/), 'New Prospect')
    await user.type(within(dialog).getByLabelText(/^Email/), 'new@example.com')
    await user.click(within(dialog).getByRole('button', { name: 'Create lead' }))

    expect(await screen.findByText('Possible duplicate lead found')).toBeInTheDocument()
    expect(screen.getByText('Email matches')).toBeInTheDocument()
    expect(within(dialog).getByText('Avery Synthetic')).toBeInTheDocument()
    expect(leadMocks.create).not.toHaveBeenCalled()

    await user.click(within(dialog).getByRole('button', { name: 'Create anyway' }))
    await waitFor(() => {
      expect(leadMocks.create).toHaveBeenCalledWith({
        firmId: 'firm-1',
        values: expect.objectContaining({
          displayName: 'New Prospect',
          email: 'new@example.com',
          source: 'referral',
        }),
        acknowledgedDuplicateIds: ['lead-1'],
      })
    })
    expect(
      await screen.findByRole('heading', { level: 1, name: 'New Prospect' }),
    ).toBeInTheDocument()
  })

  it('lets the user open an existing candidate instead of creating', async () => {
    const user = userEvent.setup()
    leadMocks.list.mockResolvedValue({ items: [], nextCursor: null })
    leadMocks.findDuplicates.mockResolvedValue([
      {
        id: 'lead-1',
        displayName: 'Avery Synthetic',
        companyName: 'Northwind Demo LLC',
        email: 'avery@example.com',
        phone: '',
        status: 'qualified',
        reasons: ['email'],
      },
    ])
    renderApp('/app/leads')

    await screen.findByText('No leads yet')
    await user.click(screen.getAllByRole('button', { name: 'Add lead' })[0]!)
    const dialog = await screen.findByRole('dialog')
    await user.type(within(dialog).getByLabelText(/^Contact name/), 'Avery Synthetic')
    await user.type(within(dialog).getByLabelText(/^Email/), 'avery@example.com')
    await user.click(within(dialog).getByRole('button', { name: 'Create lead' }))
    await screen.findByText('Possible duplicate lead found')

    await user.click(screen.getByRole('button', { name: 'Open existing lead' }))
    expect(leadMocks.create).not.toHaveBeenCalled()
    expect(
      await screen.findByRole('heading', { level: 1, name: 'Avery Synthetic' }),
    ).toBeInTheDocument()
  })
})

describe('lead detail, permissions and activity', () => {
  it('updates next action, assignment, notes, and allowed status transitions', async () => {
    const user = userEvent.setup()
    renderApp('/app/leads/lead-1')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Avery Synthetic' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Interested in monthly bookkeeping.')).toBeInTheDocument()
    expect(await screen.findByText('Lead created')).toBeInTheDocument()

    const nextActionInput = screen.getByLabelText(/Next action date & time/)
    await user.clear(nextActionInput)
    await user.type(nextActionInput, '2027-01-05T10:30')
    await user.click(screen.getByRole('button', { name: 'Save next action' }))
    await waitFor(() => {
      expect(leadMocks.update).toHaveBeenCalledWith(
        expect.objectContaining({
          firmId: 'firm-1',
          leadId: 'lead-1',
          values: { nextFollowUpAt: expect.any(String) },
        }),
      )
    })

    await user.type(screen.getByLabelText('Add a note'), 'Called and confirmed interest.')
    await user.click(screen.getByRole('button', { name: 'Add note' }))
    await waitFor(() => {
      expect(leadMocks.addActivity).toHaveBeenCalledWith({
        firmId: 'firm-1',
        leadId: 'lead-1',
        note: 'Called and confirmed interest.',
      })
    })

    await user.selectOptions(screen.getByLabelText('Assigned owner'), '')
    await user.click(screen.getByRole('button', { name: 'Save owner' }))
    await waitFor(() => {
      expect(leadMocks.assign).toHaveBeenCalledWith({
        firmId: 'firm-1',
        leadId: 'lead-1',
        assignedTo: null,
      })
    })

    await user.click(screen.getByRole('button', { name: 'Move to Proposal' }))
    await waitFor(() => {
      expect(leadMocks.changeStatus).toHaveBeenCalledWith({
        firmId: 'firm-1',
        leadId: 'lead-1',
        status: 'proposal',
        closedReason: '',
      })
    })
  })

  it('requires a closed reason before marking a lead lost', async () => {
    const user = userEvent.setup()
    const lostLead = {
      ...LEAD1,
      status: 'lost' as const,
      isOpen: false,
      nextActionState: 'closed' as const,
      nextFollowUpAt: null,
      closedReason: 'Chose another provider',
      closedAt: '2026-12-26T10:00:00.000Z',
    }
    leadMocks.get
      .mockResolvedValueOnce({ lead: LEAD1, activity: { items: [ACTIVITY1], nextCursor: null } })
      .mockResolvedValue({ lead: lostLead, activity: { items: [ACTIVITY1], nextCursor: null } })
    renderApp('/app/leads/lead-1')

    await screen.findByRole('heading', { level: 1, name: 'Avery Synthetic' })
    await user.click(screen.getByRole('button', { name: 'Move to Lost' }))
    const dialog = await screen.findByRole('dialog')
    const confirm = within(dialog).getByRole('button', { name: 'Mark Lost' })
    expect(confirm).toBeDisabled()
    await user.type(within(dialog).getByLabelText(/Reason for closing/), 'Chose another provider')
    await user.click(confirm)

    await waitFor(() => {
      expect(leadMocks.changeStatus).toHaveBeenCalledWith({
        firmId: 'firm-1',
        leadId: 'lead-1',
        status: 'lost',
        closedReason: 'Chose another provider',
      })
    })
    expect(await screen.findByText(/Closed leads are terminal in Phase 4/)).toBeInTheDocument()
  })

  it('hides edit, transition, note, and assignment controls from unassigned staff', async () => {
    currentUser = STAFF
    workspaceMocks.fetch.mockResolvedValue({
      profile: {
        ...PROFILE,
        uid: 'staff-1',
        email: 'staff@firmflow.test',
        displayName: 'Staff Member',
      },
      firms: [{ ...FIRM, role: 'staff' }],
    })
    leadMocks.get.mockResolvedValue({
      lead: { ...LEAD1, assignedTo: 'owner-1', assignedToLabel: 'Firm Owner' },
      activity: { items: [ACTIVITY1], nextCursor: null },
    })
    renderApp('/app/leads/lead-1')

    await screen.findByRole('heading', { level: 1, name: 'Avery Synthetic' })
    expect(screen.queryByRole('button', { name: 'Edit lead' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Add note' })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Move to/ })).not.toBeInTheDocument()
    expect(screen.queryByLabelText('Assigned owner')).not.toBeInTheDocument()
    expect(
      screen.getByText(
        /Only managers, admins, owners, or the assigned staff member can change this/,
      ),
    ).toBeInTheDocument()
  })

  it('round-trips firm-timezone datetime-local values for next actions', () => {
    const iso = '2027-01-05T10:30:00.000Z'
    expect(toDateTimeLocalValue(iso, 'UTC')).toBe('2027-01-05T10:30')
    expect(toDateTimeLocalValue(iso, 'Africa/Lagos')).toBe('2027-01-05T11:30')
    expect(fromDateTimeLocalValue('2027-01-05T11:30', 'Africa/Lagos')).toBe(iso)
    expect(fromDateTimeLocalValue('', 'UTC')).toBeNull()
  })
})

describe('workspace tab cache', () => {
  it('renders cached leads immediately when returning to the tab within the fresh window', async () => {
    const user = userEvent.setup()
    renderApp('/app/leads')

    expect((await screen.findAllByText('Avery Synthetic')).length).toBeGreaterThan(0)
    expect(leadMocks.list).toHaveBeenCalledTimes(1)
    expect(leadMocks.summary).toHaveBeenCalledTimes(1)

    const nav = screen.getByRole('navigation', { name: 'Primary navigation' })
    await user.click(within(nav).getByRole('link', { name: 'Overview' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Overview' })).toBeInTheDocument()

    await user.click(within(nav).getByRole('link', { name: 'Leads' }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Leads' })).toBeInTheDocument()
    expect((await screen.findAllByText('Avery Synthetic')).length).toBeGreaterThan(0)
    expect(screen.queryByText('Loading leads…')).not.toBeInTheDocument()
    expect(leadMocks.list).toHaveBeenCalledTimes(1)
    expect(leadMocks.summary).toHaveBeenCalledTimes(1)
  })
})

describe('lead row actions and edit modal', () => {
  it('opens a lead when clicking the row body, not only the name link', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/app/leads')

    await screen.findAllByText('Avery Synthetic')
    const row = screen
      .getAllByRole('row')
      .find((candidate) => candidate.textContent?.includes('Avery Synthetic'))
    expect(row).toBeTruthy()

    await user.click(within(row as HTMLElement).getByText('Northwind Demo LLC'))

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Avery Synthetic' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/app/leads/lead-1')
  })

  it('supports keyboard opening of a focused lead row', async () => {
    const user = userEvent.setup()
    const { router } = renderApp('/app/leads')

    await screen.findAllByText('Avery Synthetic')
    const row = screen
      .getAllByRole('row')
      .find((candidate) => candidate.textContent?.includes('Avery Synthetic')) as HTMLElement
    row.focus()
    await user.keyboard('{Enter}')

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Avery Synthetic' }),
    ).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/app/leads/lead-1')
  })

  it('opens the edit modal directly from a row and saves changes', async () => {
    const user = userEvent.setup()
    const updatedLead = { ...LEAD1, displayName: 'Avery Updated' }
    leadMocks.update.mockResolvedValue(updatedLead)
    leadMocks.list
      .mockResolvedValueOnce({ items: [LEAD1], nextCursor: null })
      .mockResolvedValue({ items: [updatedLead], nextCursor: null })
    renderApp('/app/leads')

    await screen.findAllByText('Avery Synthetic')
    const row = screen
      .getAllByRole('row')
      .find((candidate) => candidate.textContent?.includes('Avery Synthetic'))
    expect(row).toBeTruthy()

    await user.click(within(row as HTMLElement).getByRole('button', { name: 'Edit' }))
    const dialog = await screen.findByRole('dialog')
    expect(within(dialog).getByRole('heading', { name: 'Edit lead' })).toBeInTheDocument()

    const nameInput = within(dialog).getByLabelText(/^Contact name/)
    await user.clear(nameInput)
    await user.type(nameInput, 'Avery Updated')
    await user.click(within(dialog).getByRole('button', { name: 'Save changes' }))

    await waitFor(() => {
      expect(leadMocks.update).toHaveBeenCalledWith(
        expect.objectContaining({
          firmId: 'firm-1',
          leadId: 'lead-1',
          values: expect.objectContaining({ displayName: 'Avery Updated' }),
        }),
      )
    })
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect((await screen.findAllByText('Avery Updated')).length).toBeGreaterThan(0)
  })

  it('shows row Edit only for leads the signed-in staff member may edit', async () => {
    currentUser = STAFF
    workspaceMocks.fetch.mockResolvedValue({
      profile: {
        ...PROFILE,
        uid: 'staff-1',
        email: 'staff@firmflow.test',
        displayName: 'Staff Member',
      },
      firms: [{ ...FIRM, role: 'staff' }],
    })
    leadMocks.list.mockResolvedValue({ items: [LEAD1, LEAD2], nextCursor: null })
    renderApp('/app/leads')

    await screen.findAllByText('Avery Synthetic')
    const assignedRow = screen
      .getAllByRole('row')
      .find((candidate) => candidate.textContent?.includes('Avery Synthetic')) as HTMLElement
    const unassignedRow = screen
      .getAllByRole('row')
      .find((candidate) => candidate.textContent?.includes('Jordan Sample')) as HTMLElement

    expect(within(assignedRow).getByRole('button', { name: 'Edit' })).toBeInTheDocument()
    expect(within(unassignedRow).queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument()
    expect(within(unassignedRow).getByRole('link', { name: 'Open' })).toBeInTheDocument()
  })
})
