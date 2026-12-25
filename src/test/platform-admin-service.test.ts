import { describe, expect, it } from 'vitest'

import { parsePlatformAdminStatus } from '@/lib/auth/platformAdminService'

describe('parsePlatformAdminStatus', () => {
  it('returns true only for an explicit true flag', () => {
    expect(parsePlatformAdminStatus({ isPlatformAdmin: true })).toBe(true)
  })

  it('returns false for non-admin, missing and malformed responses', () => {
    expect(parsePlatformAdminStatus({ isPlatformAdmin: false })).toBe(false)
    expect(parsePlatformAdminStatus({ isPlatformAdmin: 'true' })).toBe(false)
    expect(parsePlatformAdminStatus({})).toBe(false)
    expect(parsePlatformAdminStatus(null)).toBe(false)
    expect(parsePlatformAdminStatus('nope')).toBe(false)
  })
})
