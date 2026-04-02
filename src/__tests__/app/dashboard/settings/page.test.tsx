import React from 'react'
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react'

// Mock heavy sub-components to keep the test focused on the delete-before-date feature
jest.mock('@/components/settings/optional-steps-settings', () => ({
  OptionalStepsSettings: () => null,
}))
jest.mock('@/components/settings/retry-strategy-settings', () => ({
  RetryStrategySettings: () => null,
}))
jest.mock('@/components/settings/seo-keywords-engine-settings', () => ({
  SEOKeywordsEngineSettings: () => null,
}))
jest.mock('@/components/settings/approval-settings', () => ({
  ApprovalSettings: () => null,
  getApprovalSettingsSaveFn: () => null,
}))
jest.mock('@/components/settings/config-versioning', () => ({
  ConfigVersioning: () => null,
}))
jest.mock('@/components/settings/provider-settings', () => ({
  ProviderSettings: () => null,
}))
jest.mock('@/components/settings/profound-settings', () => ({
  ProfoundSettings: () => null,
}))
jest.mock('@/lib/pipeline-settings', () => ({
  loadPipelineSettings: () => ({
    pipeline_config: {
      default_temperature: 0.7,
      default_max_retries: 2,
      step_configs: {},
      seo_keywords_engine_config: { default_engine: 'llm' },
    },
    optional_steps: ['suggested_links', 'design_kit'],
  }),
  savePipelineSettings: jest.fn(),
}))
jest.mock('@/lib/pipeline-config-versioning', () => ({
  savePipelineConfigVersion: jest.fn(),
}))
jest.mock('@/lib/toast-utils', () => ({
  showSuccessToast: jest.fn(),
  showErrorToast: jest.fn(),
}))

const mockMutateAsync = jest.fn()
const mockUseDeleteJobsBefore = jest.fn()
jest.mock('@/hooks/useApi', () => ({
  useDeleteJobsBefore: () => mockUseDeleteJobsBefore(),
  useUserSettings: () => ({ data: undefined, isLoading: false }),
  useUpdateUserSettings: () => ({ mutateAsync: jest.fn(), isPending: false }),
}))

const mockHasRole = jest.fn()
jest.mock('@/hooks/useAuth', () => ({
  useAuth: () => ({ hasRole: mockHasRole }),
}))

const mockGetPipelineSettings = jest.fn()
jest.mock('@/lib/api', () => ({
  api: {
    getPipelineSettings: (...args: unknown[]) => mockGetPipelineSettings(...args),
    savePipelineSettings: jest.fn(),
  },
}))

import SettingsPage from '@/app/(dashboard)/settings/page'

beforeEach(() => {
  jest.clearAllMocks()
  // isAdmin = true so the Analytics tab and delete UI are visible
  mockHasRole.mockImplementation((role: string) => role === 'admin')
  mockUseDeleteJobsBefore.mockReturnValue({
    isPending: false,
    mutateAsync: mockMutateAsync,
  })
  // Fail the API load so the component falls back to localStorage and finishes loading
  mockGetPipelineSettings.mockRejectedValue(new Error('network'))
})

async function renderAndOpenAnalyticsTab() {
  render(<SettingsPage />)
  // Wait for loading state to clear (API call fails, localStorage fallback runs)
  await screen.findByText('Pipeline Settings')
  fireEvent.click(screen.getByRole('tab', { name: 'Analytics' }))
}

describe('SettingsPage — delete jobs before date dialog', () => {
  it('"Delete Jobs" button is disabled when no date is entered', async () => {
    await renderAndOpenAnalyticsTab()
    // Only the tab-panel button is in the DOM (dialog is unmounted when closed)
    const button = screen.getByRole('button', { name: /delete jobs/i })
    expect(button).toBeDisabled()
  })

  it('entering a date enables the "Delete Jobs" button and clicking it opens the confirmation dialog', async () => {
    await renderAndOpenAnalyticsTab()
    const input = screen.getByLabelText(/delete jobs before/i)
    fireEvent.change(input, { target: { value: '2025-01-01T00:00' } })

    const button = screen.getByRole('button', { name: /delete jobs/i })
    expect(button).not.toBeDisabled()
    fireEvent.click(button)

    expect(screen.getByText('Confirm Bulk Job Deletion')).toBeInTheDocument()
  })

  it('Cancel closes the dialog without calling mutateAsync', async () => {
    await renderAndOpenAnalyticsTab()
    const input = screen.getByLabelText(/delete jobs before/i)
    fireEvent.change(input, { target: { value: '2025-03-01T12:00' } })

    fireEvent.click(screen.getByRole('button', { name: /delete jobs/i }))
    expect(screen.getByText('Confirm Bulk Job Deletion')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(mockMutateAsync).not.toHaveBeenCalled()
  })

  it('Confirm calls mutateAsync with an ISO date string derived from the input', async () => {
    mockMutateAsync.mockResolvedValue({
      data: { deleted_count: 5, approvals_rejected: 2, success: true, message: 'ok', before: '' },
    })

    await renderAndOpenAnalyticsTab()
    const input = screen.getByLabelText(/delete jobs before/i)
    fireEvent.change(input, { target: { value: '2025-01-01T00:00' } })

    // Open dialog
    fireEvent.click(screen.getByRole('button', { name: /delete jobs/i }))
    expect(screen.getByText('Confirm Bulk Job Deletion')).toBeInTheDocument()

    // Click the "Delete Jobs" button inside the dialog (DialogActions)
    const dialogActions = screen.getByText('Confirm Bulk Job Deletion').closest('[role="dialog"]')
    const confirmButton = dialogActions
      ? Array.from(dialogActions.querySelectorAll('button')).find(
          (b) => b.textContent === 'Delete Jobs'
        )
      : null
    fireEvent.click(confirmButton!)

    await waitFor(() => {
      expect(mockMutateAsync).toHaveBeenCalledTimes(1)
    })

    const isoArg: string = mockMutateAsync.mock.calls[0][0]
    expect(typeof isoArg).toBe('string')
    // Should be a valid ISO 8601 date string
    expect(isoArg).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
    expect(isNaN(new Date(isoArg).getTime())).toBe(false)
  })
})
