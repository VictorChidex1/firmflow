import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Vitest runs without globals here, so Testing Library's automatic cleanup is
// hooked explicitly after every test.
afterEach(() => {
  cleanup()
})
