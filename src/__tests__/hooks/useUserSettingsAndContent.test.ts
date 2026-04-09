import { renderHook, act } from '@testing-library/react'
import React from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

const mockGetUserSettings = jest.fn()
const mockUpdateUserSettings = jest.fn()
const mockDeleteContentItem = jest.fn()

jest.mock('@/lib/api', () => ({
  api: {
    getUserSettings: (...args: unknown[]) => mockGetUserSettings(...args),
    updateUserSettings: (...args: unknown[]) => mockUpdateUserSettings(...args),
    deleteContentItem: (...args: unknown[]) => mockDeleteContentItem(...args),
  },
}))

import { useUserSettings, useUpdateUserSettings, useDeleteContentItem } from '@/hooks/useApi'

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

describe('useUserSettings', () => {
  it('calls api.getUserSettings', async () => {
    mockGetUserSettings.mockResolvedValue({
      data: { user_id: 'u1', require_approval: true, created_at: '', updated_at: '' },
    })
    const { Wrapper } = makeWrapper()
    renderHook(() => useUserSettings(), { wrapper: Wrapper })
    // Wait for query to resolve
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0))
    })
    expect(mockGetUserSettings).toHaveBeenCalledTimes(1)
  })

  it('does not retry on 404 (retry: false)', async () => {
    mockGetUserSettings.mockRejectedValue(new Error('Not found'))
    const { Wrapper } = makeWrapper()
    renderHook(() => useUserSettings(), { wrapper: Wrapper })
    await act(async () => {
      await new Promise((r) => setTimeout(r, 50))
    })
    // retry:false means it only calls once
    expect(mockGetUserSettings).toHaveBeenCalledTimes(1)
  })
})

describe('useUpdateUserSettings', () => {
  it('calls api.updateUserSettings with the provided payload', async () => {
    mockUpdateUserSettings.mockResolvedValue({
      data: { user_id: 'u1', require_approval: false, created_at: '', updated_at: '' },
    })
    const { Wrapper } = makeWrapper()
    const { result } = renderHook(() => useUpdateUserSettings(), { wrapper: Wrapper })

    await act(async () => {
      await result.current.mutateAsync({ require_approval: false })
    })

    expect(mockUpdateUserSettings).toHaveBeenCalledWith({ require_approval: false })
  })

  it('invalidates the user-settings query on success', async () => {
    mockUpdateUserSettings.mockResolvedValue({
      data: { user_id: 'u1', require_approval: null, created_at: '', updated_at: '' },
    })
    const { Wrapper, queryClient } = makeWrapper()
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useUpdateUserSettings(), { wrapper: Wrapper })

    await act(async () => {
      await result.current.mutateAsync({ require_approval: null })
    })

    const keys = invalidateSpy.mock.calls.map((call) => (call[0] as any)?.queryKey)
    expect(keys).toContainEqual(['user-settings', 'me'])
  })

  it('does not invalidate when mutation fails', async () => {
    mockUpdateUserSettings.mockRejectedValue(new Error('Server error'))
    const { Wrapper, queryClient } = makeWrapper()
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useUpdateUserSettings(), { wrapper: Wrapper })

    await act(async () => {
      try {
        await result.current.mutateAsync({ require_approval: true })
      } catch {
        // expected
      }
    })

    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})

describe('useDeleteContentItem', () => {
  it('calls api.deleteContentItem with contentType and fileId', async () => {
    mockDeleteContentItem.mockResolvedValue({
      data: { message: 'Deleted', file_id: 'abc-123' },
    })
    const { Wrapper } = makeWrapper()
    const { result } = renderHook(() => useDeleteContentItem(), { wrapper: Wrapper })

    await act(async () => {
      await result.current.mutateAsync({ contentType: 'blog_post', fileId: 'abc-123' })
    })

    expect(mockDeleteContentItem).toHaveBeenCalledWith('blog_post', 'abc-123')
  })

  it('invalidates content-sources query on success', async () => {
    mockDeleteContentItem.mockResolvedValue({
      data: { message: 'Deleted', file_id: 'xyz-789' },
    })
    const { Wrapper, queryClient } = makeWrapper()
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useDeleteContentItem(), { wrapper: Wrapper })

    await act(async () => {
      await result.current.mutateAsync({ contentType: 'transcript', fileId: 'xyz-789' })
    })

    const keys = invalidateSpy.mock.calls.map((call) => (call[0] as any)?.queryKey)
    expect(keys).toContainEqual(['content-sources'])
  })

  it('does not invalidate when deletion fails', async () => {
    mockDeleteContentItem.mockRejectedValue(new Error('Not found'))
    const { Wrapper, queryClient } = makeWrapper()
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useDeleteContentItem(), { wrapper: Wrapper })

    await act(async () => {
      try {
        await result.current.mutateAsync({ contentType: 'blog_post', fileId: 'bad-id' })
      } catch {
        // expected
      }
    })

    expect(invalidateSpy).not.toHaveBeenCalled()
  })
})
