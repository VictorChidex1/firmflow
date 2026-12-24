import { describe, expect, it } from 'vitest'

import { CONTACT_ENQUIRY_TYPES, contactEnquirySchema } from '@firmflow/shared'

import {
  CONTACT_ENQUIRY_TYPES as FUNCTIONS_TYPES,
  contactEnquirySchema as functionsContactSchema,
} from '../../functions/src/contact-schema'

const VALID = {
  name: '  Avery Synthetic  ',
  workEmail: '  avery@example.invalid ',
  firmName: 'Northwind Demo Accounting',
  enquiryType: 'product',
  message: 'Synthetic sample enquiry about onboarding workflows.',
  websiteUrl: 'https://example.invalid',
  hp: '',
}

const INVALID_FIXTURES: Array<Record<string, unknown>> = [
  { ...VALID, name: '' },
  { ...VALID, workEmail: 'not-an-email' },
  { ...VALID, firmName: 'x'.repeat(161) },
  { ...VALID, enquiryType: 'unknown-type' },
  { ...VALID, message: 'too short' },
  { ...VALID, message: 'x'.repeat(4001) },
  { ...VALID, websiteUrl: 'ftp://example.invalid' },
  { ...VALID, hp: 'bot-filled' },
]

describe('contact enquiry schema (shared)', () => {
  it('parses and trims a valid submission', () => {
    const parsed = contactEnquirySchema.parse(VALID)

    expect(parsed.name).toBe('Avery Synthetic')
    expect(parsed.workEmail).toBe('avery@example.invalid')
    expect(parsed.firmName).toBe('Northwind Demo Accounting')
    expect(parsed.enquiryType).toBe('product')
    expect(parsed.websiteUrl).toBe('https://example.invalid')
  })

  it('applies defaults for optional fields', () => {
    const parsed = contactEnquirySchema.parse({
      name: 'Avery Synthetic',
      workEmail: 'avery@example.invalid',
      enquiryType: 'general',
      message: 'A valid ten-character message.',
    })

    expect(parsed.firmName).toBe('')
    expect(parsed.websiteUrl).toBe('')
    expect(parsed.hp).toBe('')
  })

  it.each(INVALID_FIXTURES)('rejects invalid input (%#)', (fixture) => {
    expect(contactEnquirySchema.safeParse(fixture).success).toBe(false)
  })
})

describe('shared ↔ Functions schema drift check', () => {
  it('declares the same enquiry types', () => {
    expect(FUNCTIONS_TYPES).toEqual(CONTACT_ENQUIRY_TYPES)
  })

  it('accepts and rejects the same fixtures identically', () => {
    const fixtures = [VALID, ...INVALID_FIXTURES]
    for (const fixture of fixtures) {
      expect(functionsContactSchema.safeParse(fixture).success).toBe(
        contactEnquirySchema.safeParse(fixture).success,
      )
    }
  })
})
