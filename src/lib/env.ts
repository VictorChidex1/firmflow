import { z } from 'zod'

export const APP_ENVS = ['development', 'staging', 'production'] as const
export type AppEnv = (typeof APP_ENVS)[number]

const appEnvSchema = z.enum(APP_ENVS)

export const APP_ENV_LABELS: Record<AppEnv, string> = {
  development: 'Development',
  staging: 'Staging',
  production: 'Production',
}

export interface ResolveAppEnvInput {
  /** Vite `import.meta.env.MODE` (development | staging | production | test). */
  mode: string
  /** Optional explicit `VITE_APP_ENV` override. */
  declared?: string
}

/**
 * Resolves the visible application environment.
 *
 * Precedence: explicit `VITE_APP_ENV` (validated) → Vite mode when it names a known
 * environment → `development` for anything else (e.g. Vitest's `test` mode).
 * An explicitly declared but invalid value throws so a bad env file is caught early.
 */
export function resolveAppEnv(input: ResolveAppEnvInput): AppEnv {
  const declared = input.declared?.trim()
  if (declared) {
    const parsed = appEnvSchema.safeParse(declared)
    if (!parsed.success) {
      throw new Error(
        `Invalid VITE_APP_ENV "${declared}". Expected one of: ${APP_ENVS.join(', ')}.`,
      )
    }
    return parsed.data
  }

  const fromMode = appEnvSchema.safeParse(input.mode)
  return fromMode.success ? fromMode.data : 'development'
}

function readVitestMode(): ResolveAppEnvInput {
  return {
    mode: import.meta.env.MODE,
    declared: import.meta.env.VITE_APP_ENV,
  }
}

export const appEnv: AppEnv = resolveAppEnv(readVitestMode())
export const isProduction = appEnv === 'production'
export const appEnvLabel = APP_ENV_LABELS[appEnv]
