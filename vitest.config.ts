import { defineConfig, mergeConfig } from 'vitest/config'

import viteConfig from './vite.config.ts'

// Test-only configuration merges the Vite config so aliases and plugins stay in sync.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      include: ['src/**/*.test.{ts,tsx}', 'packages/**/*.test.ts'],
      restoreMocks: true,
      css: false,
    },
  }),
)
