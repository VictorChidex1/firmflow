/**
 * Firm membership roles (Projectoverview.md §4.2, §9.4).
 *
 * `read_only` is optional per the data model and must NOT be exposed as an assignable
 * role in the UI until customer interviews confirm a need.
 */
export const FIRM_ROLES = ['owner', 'admin', 'manager', 'staff', 'read_only'] as const

export type FirmRole = (typeof FIRM_ROLES)[number]

export const FIRM_ROLE_LABELS: Record<FirmRole, string> = {
  owner: 'Owner',
  admin: 'Admin',
  manager: 'Manager',
  staff: 'Staff',
  read_only: 'Read-only',
}
