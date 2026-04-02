import '@testing-library/jest-dom'

// Mock better-auth client (used by useAuth, LoginButton, UserProfile, api.ts)
jest.mock('@/lib/auth-client', () => ({
  authClient: {
    useSession: jest.fn(() => ({ data: null, isPending: false })),
    signIn: {
      oauth2: jest.fn(),
    },
    signOut: jest.fn().mockResolvedValue(undefined),
    getSession: jest.fn().mockResolvedValue({ data: null, error: null }),
    getAccessToken: jest.fn().mockResolvedValue(null),
  },
}))

// Mock next/navigation
jest.mock('next/navigation', () => ({
  useRouter: () => ({
    push: jest.fn(),
    replace: jest.fn(),
    prefetch: jest.fn(),
  }),
  usePathname: () => '/',
  useSearchParams: () => new URLSearchParams(),
}))

// Suppress known jsdom limitations that produce noise in CI but aren't real failures
const originalWarn = console.warn.bind(console)
beforeAll(() => {
  console.warn = (...args: unknown[]) => {
    const msg = typeof args[0] === 'string' ? args[0] : ''
    // MUI Popover requires a laid-out DOM element as anchorEl; jsdom has no layout engine
    if (msg.includes('MUI: The `anchorEl` prop provided to the component is invalid')) return
    // Settings page intentionally falls back to localStorage when the API mock rejects
    if (msg.includes('Failed to load settings from backend, using localStorage')) return
    originalWarn(...args)
  }
})
afterAll(() => {
  console.warn = originalWarn
})

// Setup MSW if needed
if (typeof window !== 'undefined') {
  // Browser environment setup
}
