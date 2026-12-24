import { describe, expect, it } from 'vitest'

import { mapContactError } from '@/features/public-site/contact/contactService'

describe('mapContactError', () => {
  it('maps invalid-argument to a validation message', () => {
    const result = mapContactError({ code: 'functions/invalid-argument' })
    expect(result.kind).toBe('invalid')
    expect(result.message).toMatch(/check the highlighted fields/i)
  })

  it('maps resource-exhausted to a rate-limit message', () => {
    const result = mapContactError({ code: 'functions/resource-exhausted' })
    expect(result.kind).toBe('rate-limited')
    expect(result.message).toMatch(/too many messages/i)
  })

  it('maps unavailable and deadline-exceeded to a connection message', () => {
    expect(mapContactError({ code: 'functions/unavailable' }).kind).toBe('unavailable')
    expect(mapContactError({ code: 'functions/deadline-exceeded' }).kind).toBe('unavailable')
  })

  it('falls back to a generic safe message without leaking internals', () => {
    const result = mapContactError(new Error('raw internal stack trace'))
    expect(result.kind).toBe('generic')
    expect(result.message).not.toMatch(/stack|internal|error/i)
  })
})
