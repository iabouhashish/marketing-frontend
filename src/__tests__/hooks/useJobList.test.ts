import { renderHook, waitFor, act } from '@testing-library/react'

const mockListResultsJobs = jest.fn()
jest.mock('@/lib/api', () => ({
  api: {
    listResultsJobs: (...args: unknown[]) => mockListResultsJobs(...args),
  },
}))

const mockShowErrorToast = jest.fn()
jest.mock('@/lib/toast-utils', () => ({
  showErrorToast: (...args: unknown[]) => mockShowErrorToast(...args),
}))

import { useJobList } from '@/hooks/useJobList'

function makeJob(overrides: Record<string, unknown> = {}) {
  return {
    job_id: 'job-abc-123',
    content_type: 'blog',
    content_id: 'c1',
    status: 'processing',
    chain_status: 'processing',
    ...overrides,
  }
}

function mockResponse(jobs: unknown[]) {
  return { data: { jobs } }
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe('useJobList — transition toast', () => {
  it('fires showErrorToast when a job transitions from processing to failed', async () => {
    // First poll: job is processing
    mockListResultsJobs.mockResolvedValueOnce(
      mockResponse([makeJob({ status: 'processing' })])
    )
    // Second poll: job is now failed
    mockListResultsJobs.mockResolvedValueOnce(
      mockResponse([makeJob({ status: 'failed', error_message: 'Worker exception: KeyError' })])
    )

    const { result } = renderHook(() => useJobList())

    // Wait for initial load
    await waitFor(() => expect(result.current.loading).toBe(false))
    expect(mockShowErrorToast).not.toHaveBeenCalled()

    // Trigger a second fetch (simulating a poll cycle)
    await act(async () => {
      await result.current.refetch()
    })

    expect(mockShowErrorToast).toHaveBeenCalledTimes(1)
    expect(mockShowErrorToast).toHaveBeenCalledWith('Job Failed', 'Worker exception: KeyError')
  })

  it('does not fire a toast on initial load for an already-failed job', async () => {
    // Job arrives as failed on first load — no prior processing state known
    mockListResultsJobs.mockResolvedValueOnce(
      mockResponse([makeJob({ status: 'failed', error_message: 'pre-existing failure' })])
    )

    const { result } = renderHook(() => useJobList())

    await waitFor(() => expect(result.current.loading).toBe(false))

    expect(mockShowErrorToast).not.toHaveBeenCalled()
  })

  it('does not fire a toast when a job transitions from processing to completed', async () => {
    mockListResultsJobs.mockResolvedValueOnce(
      mockResponse([makeJob({ status: 'processing' })])
    )
    mockListResultsJobs.mockResolvedValueOnce(
      mockResponse([makeJob({ status: 'completed' })])
    )

    const { result } = renderHook(() => useJobList())

    await waitFor(() => expect(result.current.loading).toBe(false))

    await act(async () => {
      await result.current.refetch()
    })

    expect(mockShowErrorToast).not.toHaveBeenCalled()
  })
})
