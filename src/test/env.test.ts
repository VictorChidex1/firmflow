import { describe, expect, it } from 'vitest'

import { APP_ENV_LABELS, appEnv, isProduction, resolveAppEnv } from '@/lib/env'

describe('resolveAppEnv', () => {
  it('uses an explicit valid VITE_APP_ENV', () => {
    expect(resolveAppEnv({ mode: 'production', declared: 'staging' })).toBe('staging')
    expect(resolveAppEnv({ mode: 'development', declared: 'production' })).toBe('production')
  })

  it('falls back to the Vite mode when it names a known environment', () => {
    expect(resolveAppEnv({ mode: 'development' })).toBe('development')
    expect(resolveAppEnv({ mode: 'staging' })).toBe('staging')
    expect(resolveAppEnv({ mode: 'production' })).toBe('production')
  })

  it('treats unknown modes (e.g. Vitest "test") as development', () => {
    expect(resolveAppEnv({ mode: 'test' })).toBe('development')
    expect(resolveAppEnv({ mode: 'test', declared: '   ' })).toBe('development')
  })

  it('throws on an explicitly declared but invalid environment', () => {
    expect(() => resolveAppEnv({ mode: 'development', declared: 'prod' })).toThrow(
      /Invalid VITE_APP_ENV/,
    )
  })
})

describe('resolved environment', () => {
  it('is development under Vitest so non-production labels are visible', () => {
    expect(appEnv).toBe('development')
    expect(isProduction).toBe(false)
  })

  it('has a human-readable label for every environment', () => {
    expect(APP_ENV_LABELS).toEqual({
      development: 'Development',
      staging: 'Staging',
      production: 'Production',
    })
  })
})
