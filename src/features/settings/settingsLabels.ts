export const FIRM_LOCALE_OPTIONS = [
  { value: 'en-US', label: 'English (United States)' },
  { value: 'en-GB', label: 'English (United Kingdom)' },
  { value: 'en-CA', label: 'English (Canada)' },
  { value: 'en-AU', label: 'English (Australia)' },
] as const

export function localeLabel(locale: string): string {
  return FIRM_LOCALE_OPTIONS.find((option) => option.value === locale)?.label ?? locale
}

const AUDIT_ACTION_LABELS: Record<string, string> = {
  'firm.created': 'Firm workspace created',
  'firm.settings_updated': 'Firm settings updated',
  'invitation.created': 'Invitation created',
  'invitation.accepted': 'Invitation accepted',
  'invitation.revoked': 'Invitation revoked',
  'member.role_updated': 'Member role updated',
  'member.suspended': 'Member suspended',
  'member.reactivated': 'Member reactivated',
  'member.removed': 'Member removed',
  'member.left': 'Member left the firm',
  'ownership.transferred': 'Ownership transferred',
}

export function auditActionLabel(action: string): string {
  return AUDIT_ACTION_LABELS[action] ?? action.replace(/[._]/g, ' ')
}

export function formatDateTime(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    date,
  )
}

export function formatDateOnly(iso: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(date)
}
