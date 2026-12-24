import type { ContactEnquiryData } from '@firmflow/shared'

export type ContactErrorKind = 'invalid' | 'rate-limited' | 'unavailable' | 'generic'

export interface ContactError {
  kind: ContactErrorKind
  message: string
}

/** Maps callable errors to safe, actionable messages (never raw internal errors). */
export function mapContactError(error: unknown): ContactError {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''

  if (code.includes('invalid-argument')) {
    return {
      kind: 'invalid',
      message: 'Please check the highlighted fields and try again.',
    }
  }
  if (code.includes('resource-exhausted')) {
    return {
      kind: 'rate-limited',
      message: 'Too many messages were sent recently. Please try again later.',
    }
  }
  if (code.includes('unavailable') || code.includes('deadline-exceeded')) {
    return {
      kind: 'unavailable',
      message: "We couldn't send your message right now. Check your connection and try again.",
    }
  }
  return {
    kind: 'generic',
    message: 'We could not receive your message right now. Please try again shortly.',
  }
}

export interface ContactSubmitResult {
  id: string
}

/** Calls the `submitContactEnquiry` Cloud Function. No email is sent — the message is stored. */
export async function submitContactEnquiry(
  payload: ContactEnquiryData,
): Promise<ContactSubmitResult> {
  const [{ getFirebase }, { httpsCallable }] = await Promise.all([
    import('@/lib/firebase/client'),
    import('firebase/functions'),
  ])
  const callable = httpsCallable<ContactEnquiryData, { ok?: boolean; id?: string }>(
    getFirebase().functions,
    'submitContactEnquiry',
  )
  const response = await callable(payload)
  if (!response.data?.ok) {
    throw Object.assign(new Error('Contact submission failed'), { code: 'functions/internal' })
  }
  return { id: response.data.id ?? '' }
}
