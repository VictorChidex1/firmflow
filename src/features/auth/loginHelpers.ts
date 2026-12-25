/** Allows only internal, non-login/non-verification paths as post-auth destinations. */
export function safeNextPath(value: unknown): string {
  if (
    typeof value === 'string' &&
    value.startsWith('/') &&
    !value.startsWith('//') &&
    !value.startsWith('/login') &&
    !value.startsWith('/verify-email')
  ) {
    return value
  }
  return '/app'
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
  if (/user-disabled/.test(code)) {
    return 'This account has been disabled. Contact your firm administrator.'
  }
  if (/too-many-requests/.test(code)) {
    return 'Too many attempts. Please wait a moment and try again.'
  }
  if (/network|unavailable/.test(code)) {
    return "We couldn't sign you in. Check your connection and try again."
  }
  return 'We could not sign you in. Please try again.'
}

export function mapSignUpError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''

  if (/email-already-in-use/.test(code)) {
    return 'An account with this email already exists. Sign in instead.'
  }
  if (/weak-password/.test(code)) {
    return 'Choose a stronger password (at least 8 characters).'
  }
  if (/invalid-email/.test(code)) {
    return 'Enter a valid email address.'
  }
  if (/operation-not-allowed/.test(code)) {
    return 'Email sign-up is not enabled right now.'
  }
  if (/network|unavailable/.test(code)) {
    return "We couldn't create your account. Check your connection and try again."
  }
  return 'We could not create your account. Please try again.'
}

export function mapPasswordResetError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code: unknown }).code)
      : ''
  if (/too-many-requests/.test(code)) {
    return 'Too many attempts. Please wait a moment and try again.'
  }
  if (/network|unavailable/.test(code)) {
    return "We couldn't send the reset email. Check your connection and try again."
  }
  return 'We could not send the reset email. Please try again.'
}
