import { beforeEach, describe, expect, it, vi } from 'vitest'

const callableMocks = vi.hoisted(() => ({ invoke: vi.fn() }))

vi.mock('@/lib/firebase/client', () => ({
  getFirebase: () => ({ functions: {} }),
}))

vi.mock('firebase/functions', () => ({
  httpsCallable: (_functions: unknown, name: string) => async (data: unknown) => {
    callableMocks.invoke(name, data)
    return {
      data: {
        items: [],
        nextCursor: null,
        lead: {},
        activity: { items: [], nextCursor: null },
      },
    }
  },
}))

import { assignLead, listLeads } from '@/features/leads/leadService'

beforeEach(() => {
  callableMocks.invoke.mockClear()
})

describe('leadService callable serialization', () => {
  it('omits undefined optional filters instead of sending null', async () => {
    await listLeads({
      firmId: 'firm-1',
      limit: 25,
      search: undefined,
      status: undefined,
      assignedTo: undefined,
      source: undefined,
      nextAction: undefined,
    })

    expect(callableMocks.invoke).toHaveBeenNthCalledWith(1, 'listLeads', {
      firmId: 'firm-1',
      limit: 25,
    })
  })

  it('preserves explicit null values such as unassigning a lead', async () => {
    await assignLead({ firmId: 'firm-1', leadId: 'lead-1', assignedTo: null })
    expect(callableMocks.invoke).toHaveBeenCalledWith('assignLead', {
      firmId: 'firm-1',
      leadId: 'lead-1',
      assignedTo: null,
    })
  })
})
