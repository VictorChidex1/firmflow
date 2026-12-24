/** Allows only internal, non-login paths as post-sign-in destinations. */
export function safeNextPath(value: unknown): string {
  if (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.startsWith('/login')
  ) {
    return value
  }
  return '/app/enquiries'
}

/** Maps Firebase Auth error codes to safe, non-enumerating messages. */
export function mapSignInError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''

  if (
    /invalid-credential|invalid-email|wrong-password|user-not-found|invalid-login-credentials/.test(
      code,
    )
  ) {
    return 'Email or password is incorrect.'
  }
  if (/too-many-requests/.test(code)) {
    return 'Too many attempts. Please wait a moment and try again.'
  }
  if (/network|unavailable/.test(code)) {
    return "We couldn't sign you in. Check your connection and try again."
  }
  return 'We could not sign you in. Please try again.'
}
