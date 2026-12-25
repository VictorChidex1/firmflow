/** Shared conservative defaults for FirmFlow callable Cloud Functions. */
export const CALLABLE_OPTIONS = {
  region: 'us-central1',
  minInstances: 0,
  maxInstances: 5,
  timeoutSeconds: 30,
  memory: '256MiB' as const,
  // App Check enforcement is added in the security-readiness phase.
  enforceAppCheck: false,
}
