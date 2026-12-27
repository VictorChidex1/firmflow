import { beforeEach, describe, expect, it, vi } from 'vitest'

const callableMocks = vi.hoisted(() => ({ invoke: vi.fn() }))

vi.mock('@/lib/firebase/client', () => ({
  getFirebase: () => ({ functions: {} }),
}))

vi.mock('firebase/functions', () => ({
  httpsCallable: (_functions: unknown, name: string) => async (data: unknown) => {
    callableMocks.invoke(name, data)
    return { data: { items: [], nextCursor: null, templates: [] } }
  },
}))

import {
  listClients,
  listOnboardings,
  listOnboardingTemplates,
} from '@/features/clients/clientService'

beforeEach(() => {
  callableMocks.invoke.mockClear()
})

describe('clientService callable serialization', () => {
  it('omits undefined optional filters instead of sending null', async () => {
    await listOnboardings({ firmId: 'firm-1', status: undefined, limit: 25 })
    await listClients({
      firmId: 'firm-1',
      status: undefined,
      assignedTo: undefined,
      search: undefined,
    })
    await listOnboardingTemplates('firm-1')

    expect(callableMocks.invoke).toHaveBeenNthCalledWith(1, 'listOnboardings', {
      firmId: 'firm-1',
      limit: 25,
    })
    const listClientsPayload = callableMocks.invoke.mock.calls[1]?.[1] as Record<string, unknown>
    expect(callableMocks.invoke).toHaveBeenNthCalledWith(2, 'listClients', { firmId: 'firm-1' })
    expect(Object.keys(listClientsPayload)).not.toContain('status')
    expect(Object.keys(listClientsPayload)).not.toContain('assignedTo')
    expect(Object.keys(listClientsPayload)).not.toContain('search')
    expect(callableMocks.invoke).toHaveBeenNthCalledWith(3, 'listOnboardingTemplates', {
      firmId: 'firm-1',
    })
  })
})
