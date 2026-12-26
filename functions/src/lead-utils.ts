import { Timestamp } from 'firebase-admin/firestore'

/** Lead normalization/search helpers. All lead writes stay firm-scoped. */

export function normalizeLeadText(value: string): string {
  return value
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ')
}

export function normalizeLeadEmail(value: string): string {
  return value.trim().toLowerCase()
}

export function normalizeLeadPhone(value: string): string {
  return value.replace(/\D/g, '')
}

/** Bounded search tokens: full words, prefixes, normalized phrase prefixes, email and phone digits. */
export function buildLeadSearchTokens(input: {
  displayName: string
  companyName: string
  email: string
  phone: string
}): string[] {
  const tokens = new Set<string>()

  const addPhraseTokens = (raw: string) => {
    const phrase = normalizeLeadText(raw)
    if (!phrase) return
    const words = phrase.split(' ').filter(Boolean).slice(0, 8)
    for (const word of words) {
      const capped = word.slice(0, 24)
      for (let index = 2; index <= capped.length; index += 1) {
        tokens.add(capped.slice(0, index))
      }
      tokens.add(capped)
    }
    for (let index = 2; index <= Math.min(phrase.length, 32); index += 1) {
      tokens.add(phrase.slice(0, index))
    }
  }

  addPhraseTokens(input.displayName)
  addPhraseTokens(input.companyName)
  addPhraseTokens(input.email)
  addPhraseTokens(input.email.split('@')[0] ?? '')
  const rawEmail = input.email.trim().toLowerCase()
  for (let index = 3; index <= Math.min(rawEmail.length, 40); index += 1) {
    tokens.add(rawEmail.slice(0, index))
  }
  const phoneDigits = normalizeLeadPhone(input.phone)
  for (let index = 3; index <= phoneDigits.length; index += 1) {
    tokens.add(phoneDigits.slice(0, index))
  }
  if (phoneDigits.length > 10) tokens.add(phoneDigits.slice(-10))
  if (tokens.size === 0) tokens.add('lead')
  return [...tokens].slice(0, 180)
}

export function normalizeSearchQuery(value: string): string {
  const trimmed = value.trim()
  if (/^[+\d()\-.\s]+$/.test(trimmed)) {
    return normalizeLeadPhone(trimmed)
  }
  if (trimmed.includes('@')) return normalizeLeadEmail(trimmed)
  const text = normalizeLeadText(trimmed)
  return text.slice(0, 40)
}

export function firmDateKey(date: Date, timeZone: string): string {
  try {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).formatToParts(date)
    const values: Record<string, string> = {}
    for (const part of parts) {
      if (part.type !== 'literal') values[part.type] = part.value
    }
    return `${values.year}-${values.month}-${values.day}`
  } catch {
    return date.toISOString().slice(0, 10)
  }
}

/** UTC instant at which "tomorrow" begins in the firm's IANA timezone. */
export function startOfTomorrowUtc(now: Date, timeZone: string): Date {
  const todayKey = firmDateKey(now, timeZone)
  // Probe minute-by-minute around the next 26 hours to find the first local date change.
  // This is bounded and avoids date-library dependencies.
  for (let minutes = 1; minutes <= 26 * 60; minutes += 5) {
    const probe = new Date(now.getTime() + minutes * 60_000)
    if (firmDateKey(probe, timeZone) !== todayKey) {
      return new Date(probe.getTime() - 5 * 60_000)
    }
  }
  return new Date(now.getTime() + 24 * 60 * 60 * 1000)
}

export function parseFollowUpTimestamp(value: string | null): Timestamp | null {
  if (!value) return null
  const millis = Date.parse(value)
  if (Number.isNaN(millis)) return null
  return Timestamp.fromMillis(millis)
}

export type LeadNextActionState = 'overdue' | 'due_today' | 'upcoming' | 'none' | 'closed'

export function nextActionState(input: {
  open: boolean
  nextFollowUpAt: Timestamp | null
  now: Date
  timeZone: string
}): LeadNextActionState {
  if (!input.open) return 'closed'
  if (!input.nextFollowUpAt) return 'none'
  const due = input.nextFollowUpAt.toDate()
  if (due.getTime() < input.now.getTime()) return 'overdue'
  if (firmDateKey(due, input.timeZone) === firmDateKey(input.now, input.timeZone)) {
    return 'due_today'
  }
  return 'upcoming'
}
