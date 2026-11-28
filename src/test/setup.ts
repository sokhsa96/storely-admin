import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'

import '@/i18n'
import { i18n } from '@/i18n'

// Every test starts signed out. Tests that need a user call `mockSignedIn()`
// from `src/test/auth.ts`. Mocking the feature api (not Supabase internals)
// keeps tests independent of the network and of supabase-js.
vi.mock('@/features/auth/api', () => ({
  signIn: vi.fn(),
  signOut: vi.fn(() => Promise.resolve()),
  getSession: vi.fn(() => Promise.resolve(null)),
  onAuthStateChange: vi.fn(() => () => {}),
  getProfile: vi.fn(),
}))

vi.mock('@/features/orders/api', () => ({
  getPendingOrdersCount: vi.fn(() => Promise.resolve(0)),
}))

// jsdom lacks matchMedia (used by the theme and the sidebar's mobile check).
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: (query: string) => ({
    matches: false,
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  }),
})

// jsdom lacks pointer capture and scrollIntoView, which Radix Select uses.
Element.prototype.hasPointerCapture ??= () => false
Element.prototype.releasePointerCapture ??= () => {}
Element.prototype.scrollIntoView ??= () => {}

// jsdom lacks ResizeObserver, which Radix uses to measure some controls (Switch).
globalThis.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
}

// jsdom has no canvas. axe-core probes it (for icon fonts) and copes with null,
// but jsdom logs a "Not implemented" warning on every call without this stub.
HTMLCanvasElement.prototype.getContext = () => null

afterEach(async () => {
  cleanup()
  // Restores each vi.fn() to the default implementation above.
  vi.resetAllMocks()
  await i18n.changeLanguage('en')
})
