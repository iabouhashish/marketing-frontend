import React from 'react'
import { render, screen } from '@testing-library/react'

const mockPush = jest.fn()

jest.mock('next/navigation', () => ({
  usePathname: jest.fn(),
  useRouter: jest.fn(() => ({ push: mockPush })),
}))

jest.mock('@/hooks/useApi', () => ({
  useGlobalPendingApprovals: jest.fn(),
}))

jest.mock('@/components/auth/UserProfile', () => ({
  UserProfile: () => <div data-testid="user-profile" />,
}))

import { usePathname } from 'next/navigation'
import { useGlobalPendingApprovals } from '@/hooks/useApi'
import { DashboardAppBar } from '@/components/layout/DashboardAppBar'

const mockUsePathname = usePathname as jest.MockedFunction<typeof usePathname>
const mockUseGlobalPendingApprovals = useGlobalPendingApprovals as jest.MockedFunction<typeof useGlobalPendingApprovals>

const NAV_LABELS = ['Jobs', 'Content', 'Pipeline', 'Approvals', 'Competitor', 'Brand Kit', 'Settings']
const REMOVED_NAV_LABELS = ['Upload', 'Internal Docs']

describe('DashboardAppBar', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUsePathname.mockReturnValue('/')
    mockUseGlobalPendingApprovals.mockReturnValue({ data: { data: { pending: 0 } } } as any)
  })

  it('renders all nav items', () => {
    render(<DashboardAppBar />)
    NAV_LABELS.forEach((label) => {
      expect(screen.getAllByText(label).length).toBeGreaterThanOrEqual(1)
    })
    REMOVED_NAV_LABELS.forEach((label) => {
      expect(screen.queryByText(label)).toBeNull()
    })
  })

  it('marks Jobs as active (aria-current=page) when on /results', () => {
    mockUsePathname.mockReturnValue('/results')
    render(<DashboardAppBar />)
    const jobsButtons = screen.getAllByRole('button', { name: 'Jobs' })
    const activeBtn = jobsButtons.find((el) => el.getAttribute('aria-current') === 'page')
    expect(activeBtn).toBeTruthy()
  })

  it('does not show pending badge when pendingCount is 0', () => {
    render(<DashboardAppBar />)
    expect(screen.queryByText(/^\d+$/)).toBeNull()
  })

  it('shows pending count badge on Approvals when pendingCount > 0', () => {
    mockUsePathname.mockReturnValue('/approvals')
    mockUseGlobalPendingApprovals.mockReturnValue({ data: { data: { pending: 3 } } } as any)
    render(<DashboardAppBar />)
    const badges = screen.getAllByText('3')
    expect(badges.length).toBeGreaterThanOrEqual(1)
  })
})
