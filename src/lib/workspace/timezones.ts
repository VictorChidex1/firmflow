const FALLBACK_TIMEZONES = [
  'UTC',
  'America/New_York',
  'America/Chicago',
  'America/Denver',
  'America/Los_Angeles',
  'Europe/London',
  'Europe/Berlin',
  'Africa/Lagos',
  'Asia/Dubai',
  'Asia/Singapore',
  'Australia/Sydney',
]

export function defaultTimeZone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  } catch {
    return 'UTC'
  }
}

export function getTimeZoneOptions(selected?: string): string[] {
  const intl = Intl as typeof Intl & { supportedValuesOf?: (key: string) => string[] }
  let zones: string[]
  try {
    zones = typeof intl.supportedValuesOf === 'function' ? intl.supportedValuesOf('timeZone') : []
  } catch {
    zones = []
  }
  const set = new Set<string>(['UTC', ...(zones.length > 0 ? zones : FALLBACK_TIMEZONES)])
  const current = selected?.trim() || defaultTimeZone()
  set.add(current)
  return [...set].sort((a, b) => a.localeCompare(b))
}

export function formatTimeZoneLabel(zone: string): string {
  return zone.replace(/_/g, ' ')
}
