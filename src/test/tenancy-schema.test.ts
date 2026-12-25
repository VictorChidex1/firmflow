import { describe, expect, it } from 'vitest'

import {
  ASSIGNABLE_FIRM_ROLES,
  createFirmSchema,
  inviteMemberSchema,
  updateMemberRoleSchema,
} from '@firmflow/shared'

import {
  ASSIGNABLE_FIRM_ROLES as FUNCTIONS_ROLES,
  createFirmSchema as functionsCreateFirmSchema,
  inviteMemberSchema as functionsInviteSchema,
  updateMemberRoleSchema as functionsUpdateRoleSchema,
} from '../../functions/src/tenancy-schema'

describe('tenancy schema shared ↔ Functions drift check', () => {
  it('declares the same assignable roles', () => {
    expect(FUNCTIONS_ROLES).toEqual(ASSIGNABLE_FIRM_ROLES)
  })

  it('accepts and rejects firm creation fixtures identically', () => {
    const fixtures = [
      { displayName: 'Northwind Accounting', timezone: 'America/New_York' },
      { displayName: 'Northwind Accounting', timezone: 'UTC' },
      { displayName: 'A', timezone: 'UTC' },
      { displayName: 'Northwind', timezone: 'Mars/Olympus' },
      { displayName: '', timezone: 'UTC' },
    ]
    for (const fixture of fixtures) {
      const shared = createFirmSchema.safeParse(fixture).success
      expect(functionsCreateFirmSchema.safeParse(fixture).success).toBe(shared)
    }
  })

  it('rejects owner/read_only invitations and role changes in both copies', () => {
    const base = { firmId: 'firm-1', email: 'person@example.invalid' }
    for (const role of ['owner', 'read_only', 'admin', 'manager', 'staff', 'unknown']) {
      const invite = { ...base, role }
      expect(functionsInviteSchema.safeParse(invite).success).toBe(
        inviteMemberSchema.safeParse(invite).success,
      )
      const update = { firmId: 'firm-1', memberUid: 'user-1', role }
      expect(functionsUpdateRoleSchema.safeParse(update).success).toBe(
        updateMemberRoleSchema.safeParse(update).success,
      )
    }
  })
})
