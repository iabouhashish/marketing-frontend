import { renderHook, act } from '@testing-library/react'
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const mockDeleteJobsBefore = jest.fn()
jest.mock('@/lib/api', () => ({
  api: {
    deleteJobsBefore: (...args: unknown[]) => mockDeleteJobsBefore(...args),
  },
}))

import { useDeleteJobsBefore } from '@/hooks/useApi'

function makeWrapper() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  const Wrapper = ({ children }: { children: React.ReactNode }) =>
    React.createElement(QueryClientProvider, { client: queryClient }, children)
  return { Wrapper, queryClient }
}

beforeEach(() => {
  jest.clearAllMocks()
})

describe('useDeleteJobsBefore', () => {
  it('calls api.deleteJobsBefore with the given ISO date string', async () => {
    const { Wrapper } = makeWrapper()
    mockDeleteJobsBefore.mockResolvedValue({
      data: { success: true, message: 'ok', deleted_count: 2, approvals_rejected: 0, before: '2025-01-01T00:00:00.000Z' },
    })

    const { result } = renderHook(() => useDeleteJobsBefore(), { wrapper: Wrapper })

    await act(async () => {
      await result.current.mutateAsync('2025-01-01T00:00:00.000Z')
    })

    expect(mockDeleteJobsBefore).toHaveBeenCalledWith('2025-01-01T00:00:00.000Z')
  })

  it('invalidates jobs, analytics, and approvals query keys on success', async () => {
    const { Wrapper, queryClient } = makeWrapper()
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries')

    mockDeleteJobsBefore.mockResolvedValue({
      data: { success: true, message: 'ok', deleted_count: 5, approvals_rejected: 2, before: '2025-03-01T00:00:00.000Z' },
    })

    const { result } = renderHook(() => useDeleteJobsBefore(), { wrapper: Wrapper })

    await act(async () => {
      await result.current.mutateAsync('2025-03-01T00:00:00.000Z')
    })

    const invalidatedKeys = invalidateSpy.mock.calls.map((call) => (call[0] as any)?.queryKey)
    expect(invalidatedKeys).toContainEqual(['jobs'])
    expect(invalidatedKeys).toContainEqual(['analytics'])
    expect(invalidatedKeys).toContainEqual(['approvals'])
  })

  it('does not call invalidateQueries when the mutation fails', async () => {
    const { Wrapper, queryClient } = makeWrapper()
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries')

    mockDeleteJobsBefore.mockRejectedValue(new Error('Network error'))

    const { result } = renderHook(() => useDeleteJobsBefore(), { wrapper: Wrapper })

    await act(async () => {
      try {
        await result.current.mutateAsync('2025-01-01T00:00:00.000Z')
      } catch {
        // expected
      }
    })

    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})
