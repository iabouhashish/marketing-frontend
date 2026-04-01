import React from 'react'
import { render, screen, fireEvent } from '@testing-library/react'

const mockPush = jest.fn()

jest.mock('next/navigation', () => ({
  useRouter: jest.fn(() => ({ push: mockPush })),
}))

const mockUseQuery = jest.fn()
jest.mock('@tanstack/react-query', () => ({
  useQuery: (...args: unknown[]) => mockUseQuery(...args),
}))

const mockUseGlobalPendingApprovals = jest.fn()
jest.mock('@/hooks/useApi', () => ({
  useGlobalPendingApprovals: () => mockUseGlobalPendingApprovals(),
}))

import DashboardPage from '@/app/(dashboard)/page'

function makeJob(overrides: Record<string, unknown> = {}) {
  return {
    job_id: 'job-abc-123',
    content_type: 'blog_post',
    status: 'completed',
    ...overrides,
  }
}

beforeEach(() => {
  jest.clearAllMocks()
  mockUseGlobalPendingApprovals.mockReturnValue({ data: { data: { pending: 0 } } })
})

describe('DashboardPage — command center', () => {
  it('renders 5 skeleton rows while loading', () => {
    mockUseQuery.mockReturnValue({ isLoading: true, isError: false, data: undefined, refetch: jest.fn() })

    render(<DashboardPage />)

    // MUI Skeleton renders as a span with the animation class
    const skeletons = document.querySelectorAll('.MuiSkeleton-root')
    expect(skeletons.length).toBe(5)
  })

  it('renders nothing in status line when both running and pending are 0', () => {
    mockUseQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { data: { jobs: [makeJob({ status: 'completed' })] } },
      refetch: jest.fn(),
    })
    mockUseGlobalPendingApprovals.mockReturnValue({ data: { data: { pending: 0 } } })

    render(<DashboardPage />)

    expect(screen.queryByText(/running/)).toBeNull()
    expect(screen.queryByText(/needs approval/)).toBeNull()
  })

  it('renders "N running" status line when only processing jobs exist', () => {
    mockUseQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { data: { jobs: [makeJob({ status: 'processing' }), makeJob({ job_id: 'job-2', status: 'processing' })] } },
      refetch: jest.fn(),
    })
    mockUseGlobalPendingApprovals.mockReturnValue({ data: { data: { pending: 0 } } })

    render(<DashboardPage />)

    expect(screen.getByText('2 running')).toBeTruthy()
    expect(screen.queryByText(/needs approval/)).toBeNull()
  })

  it('renders "N needs approval" status line when only pending approvals exist', () => {
    mockUseQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { data: { jobs: [makeJob({ status: 'completed' })] } },
      refetch: jest.fn(),
    })
    mockUseGlobalPendingApprovals.mockReturnValue({ data: { data: { pending: 3 } } })

    render(<DashboardPage />)

    expect(screen.getByText('3 needs approval')).toBeTruthy()
    expect(screen.queryByText(/running/)).toBeNull()
  })

  it('renders both running and needs approval when both are non-zero', () => {
    mockUseQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { data: { jobs: [makeJob({ status: 'processing' })] } },
      refetch: jest.fn(),
    })
    mockUseGlobalPendingApprovals.mockReturnValue({ data: { data: { pending: 2 } } })

    render(<DashboardPage />)

    expect(screen.getByText('1 running')).toBeTruthy()
    expect(screen.getByText('2 needs approval')).toBeTruthy()
  })

  it('renders empty state when jobs list is empty', () => {
    mockUseQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { data: { jobs: [] } },
      refetch: jest.fn(),
    })

    render(<DashboardPage />)

    expect(screen.getByText('No jobs yet.')).toBeTruthy()
    expect(screen.getByText('Run your first pipeline to see results here.')).toBeTruthy()
  })

  it('"View all jobs →" navigates to /results', () => {
    mockUseQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      data: { data: { jobs: [makeJob()] } },
      refetch: jest.fn(),
    })

    render(<DashboardPage />)

    fireEvent.click(screen.getByText('View all jobs →'))
    expect(mockPush).toHaveBeenCalledWith('/results')
  })
})
