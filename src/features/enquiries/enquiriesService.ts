export interface ContactEnquiryItem {
  id: string
  name: string
  workEmail: string
  firmName: string
  enquiryType: string
  message: string
  websiteUrl: string
  status: string
  createdAt: string | null
}

export interface ContactEnquiryPage {
  items: ContactEnquiryItem[]
  nextCursor: string | null
}

export type EnquiryErrorKind = 'permission-denied' | 'unauthenticated' | 'generic'

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback
}

/** Defensively normalises the callable response shape. */
export function parseEnquiryPage(raw: unknown): ContactEnquiryPage {
  if (typeof raw !== 'object' || raw === null) {
    return { items: [], nextCursor: null }
  }
  const data = raw as Record<string, unknown>
  const rawItems = Array.isArray(data.items) ? data.items : []
  const items = rawItems
    .filter(
      (entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null,
    )
    .map((entry) => ({
      id: asString(entry.id),
      name: asString(entry.name),
      workEmail: asString(entry.workEmail),
      firmName: asString(entry.firmName),
      enquiryType: asString(entry.enquiryType, 'general'),
      message: asString(entry.message),
      websiteUrl: asString(entry.websiteUrl),
      status: asString(entry.status, 'new'),
      createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : null,
    }))
    .filter((item) => item.id.length > 0)

  return {
    items,
    nextCursor:
      typeof data.nextCursor === 'string' && data.nextCursor.length > 0 ? data.nextCursor : null,
  }
}

export function getEnquiryErrorKind(error: unknown): EnquiryErrorKind {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''
  if (code.includes('permission-denied')) return 'permission-denied'
  if (code.includes('unauthenticated')) return 'unauthenticated'
  return 'generic'
}

/**
 * Lists contact enquiries through the platform-admin-gated callable.
 * The server verifies authentication + `platformAdmins/{uid}` on every call.
 */
export async function listContactEnquiries(
  input: { limit?: number; cursor?: string } = {},
): Promise<ContactEnquiryPage> {
  const [{ getFirebase }, { httpsCallable }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/functions'),
  ])
  const callable = httpsCallable<{ limit?: number; cursor?: string }, unknown>(
    getFirebase().functions,
    'listContactEnquiries',
  )
  const response = await callable(input)
  return parseEnquiryPage(response.data)
}
