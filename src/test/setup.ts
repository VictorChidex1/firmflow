import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

import { clearQueryCache } from '@/lib/data/queryCache'

// jsdom does not implement scrolling APIs. Route scroll management runs in
// component tests, so provide resettable no-op mocks by default.
Object.defineProperty(window, 'scrollTo', {
  writable: true,
  configurable: true,
  value: vi.fn(),
})
Object.defineProperty(Element.prototype, 'scrollIntoView', {
  writable: true,
  configurable: true,
  value: vi.fn(),
})

// Vitest runs without globals here, so Testing Library's automatic cleanup is
// hooked explicitly after every test.
afterEach(() => {
  cleanup()
  clearQueryCache()
  vi.clearAllMocks()
})
