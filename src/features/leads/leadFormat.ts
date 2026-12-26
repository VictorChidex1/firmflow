import type { LeadNextActionState } from '@firmflow/shared'

import type { StatusTone } from '@/components/common/StatusBadge'

export function formatDateTimeInZone(iso: string | null, timeZone: string): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat(undefined, {
      timeZone,
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date)
  } catch {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
      date,
    )
  }
}

export function formatDateInZone(iso: string | null, timeZone: string): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  try {
    return new Intl.DateTimeFormat(undefined, { timeZone, dateStyle: 'medium' }).format(date)
  } catch {
    return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
  }
}

function zonedParts(date: Date, timeZone: string): Record<string, string> {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const values: Record<string, string> = {}
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = part.value
  }
  return values
}

/** Converts a UTC ISO timestamp into a `datetime-local` value in the firm's timezone. */
export function toDateTimeLocalValue(iso: string | null, timeZone: string): string {
  if (!iso) return ''
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  try {
    const parts = zonedParts(date, timeZone)
    return `${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}`
  } catch {
    const pad = (n: number) => String(n).padStart(2, '0')
    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
  }
}

function timeZoneOffsetMs(date: Date, timeZone: string): number {
  const parts = zonedParts(date, timeZone)
  const asUtc = Date.UTC(
    Number(parts.year),
    Number(parts.month) - 1,
    Number(parts.day),
    Number(parts.hour),
    Number(parts.minute),
  )
  return asUtc - date.getTime()
}

/** Converts a firm-timezone `datetime-local` value (`YYYY-MM-DDTHH:mm`) to a UTC ISO string. */
export function fromDateTimeLocalValue(value: string, timeZone: string): string | null {
  const trimmed = value.trim()
  if (!trimmed) return null
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(trimmed)
  if (!match) return null
  const [, year, month, day, hour, minute] = match
  const guessUtc = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
  )
  try {
    let offset = timeZoneOffsetMs(new Date(guessUtc), timeZone)
    let adjusted = guessUtc - offset
    offset = timeZoneOffsetMs(new Date(adjusted), timeZone)
    adjusted = guessUtc - offset
    return new Date(adjusted).toISOString()
  } catch {
    return new Date(guessUtc).toISOString()
  }
}

export function followUpIndicator(state: LeadNextActionState): {
  label: string
  tone: StatusTone
} {
  switch (state) {
    case 'overdue':
      return { label: 'Overdue', tone: 'danger' }
    case 'due_today':
      return { label: 'Due today', tone: 'warning' }
    case 'upcoming':
      return { label: 'Upcoming', tone: 'info' }
    case 'closed':
      return { label: 'Closed', tone: 'neutral' }
    default:
      return { label: 'No next action', tone: 'neutral' }
  }
}

export function formatLeadStatusLabel(status: string): string {
  if (!status) return ''
  return status.charAt(0).toUpperCase() + status.slice(1)
}
