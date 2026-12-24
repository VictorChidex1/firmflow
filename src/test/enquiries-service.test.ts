import { describe, expect, it } from 'vitest'

import { getEnquiryErrorKind, parseEnquiryPage } from '@/features/enquiries/enquiriesService'

describe('parseEnquiryPage', () => {
  it('normalises a valid callable response', () => {
    const page = parseEnquiryPage({
      items: [
        {
          id: 'msg-1',
          name: 'Avery Synthetic',
          workEmail: 'avery@example.invalid',
          firmName: 'Northwind Demo',
          enquiryType: 'product',
          message: 'Synthetic message.',
          websiteUrl: '',
          status: 'new',
          createdAt: '2026-12-24T00:00:00.000Z',
        },
      ],
      nextCursor: 'msg-1',
    })

    expect(page.items).toHaveLength(1)
    expect(page.items[0]).toMatchObject({ id: 'msg-1', name: 'Avery Synthetic' })
    expect(page.nextCursor).toBe('msg-1')
  })

  it('drops malformed items and falls back to safe defaults', () => {
    const page = parseEnquiryPage({
      items: [{ id: 'msg-2', name: 'Jordan Sample' }, null, { name: 'no id' }],
      nextCursor: '',
    })

    expect(page.items).toHaveLength(1)
    expect(page.items[0]).toMatchObject({
      id: 'msg-2',
      enquiryType: 'general',
      status: 'new',
      createdAt: null,
      message: '',
    })
    expect(page.nextCursor).toBeNull()
  })

  it('tolerates non-object payloads', () => {
    expect(parseEnquiryPage(null)).toEqual({ items: [], nextCursor: null })
    expect(parseEnquiryPage('nope')).toEqual({ items: [], nextCursor: null })
  })
})

describe('getEnquiryErrorKind', () => {
  it('classifies permission and authentication errors', () => {
    expect(getEnquiryErrorKind({ code: 'functions/permission-denied' })).toBe('permission-denied')
    expect(getEnquiryErrorKind({ code: 'functions/unauthenticated' })).toBe('unauthenticated')
    expect(getEnquiryErrorKind({ code: 'functions/internal' })).toBe('generic')
    expect(getEnquiryErrorKind(new Error('boom'))).toBe('generic')
  })
})
