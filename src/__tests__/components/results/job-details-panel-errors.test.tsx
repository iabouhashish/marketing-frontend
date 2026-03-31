'use client'

import React from 'react'
import { render, screen } from '@testing-library/react'
import { JobDetailsPanel } from '@/components/results/job-details-panel'
import type { JobResults } from '@/types/results'

// Mock heavy sub-components so we only exercise the error banner logic
jest.mock('@/components/results/job-header', () => ({
  JobHeader: () => null,
}))
jest.mock('@/components/results/job-steps-list', () => ({
  JobStepsList: () => null,
}))
jest.mock('@/components/results/final-result-viewer', () => ({
  FinalResultViewer: () => null,
}))
jest.mock('@/components/results/quality-warnings-display', () => ({
  QualityWarningsDisplay: () => null,
}))
jest.mock('@/components/results/inline-approval-panel', () => ({
  InlineApprovalPanel: () => null,
}))
jest.mock('@/lib/api', () => ({
  apiClient: { get: jest.fn() },
}))
jest.mock('@/lib/toast-utils', () => ({
  showSuccessToast: jest.fn(),
  showErrorToast: jest.fn(),
}))
jest.mock('@/components/shared/AccordionSection', () => ({
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  AccordionSection: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}))
jest.mock('@/components/shared/JsonDisplay', () => ({
  JsonDisplay: () => null,
}))
jest.mock('@/components/shared/CopyButton', () => ({
  CopyButton: () => <button type="button">Copy</button>,
}))

function makeJob(overrides: Partial<JobResults['metadata']> = {}): JobResults {
  return {
    job_id: 'test-job-id',
    metadata: {
      job_id: 'test-job-id',
      content_type: 'blog',
      content_id: 'c1',
      started_at: '2024-01-01T00:00:00Z',
      completed_at: '2024-01-01T00:01:00Z',
      status: 'completed',
      ...overrides,
    },
    steps: [],
    total_steps: 0,
  }
}

const baseProps = {
  finalResult: null,
  loadingFinalResult: false,
  onViewStepIO: jest.fn(),
}

describe('JobDetailsPanel — error banner', () => {
  it('renders the banner and message when status=failed and error_message is set', () => {
    const job = makeJob({ status: 'failed', error_message: 'Worker exception: KeyError' })
    render(<JobDetailsPanel selectedJob={job} {...baseProps} />)

    expect(screen.getByText('⚠ Job Failed')).toBeInTheDocument()
    expect(screen.getByText('Worker exception: KeyError')).toBeInTheDocument()
  })

  it('does not render the banner when status=failed but error_message is absent', () => {
    const job = makeJob({ status: 'failed' })
    render(<JobDetailsPanel selectedJob={job} {...baseProps} />)

    expect(screen.queryByText('⚠ Job Failed')).not.toBeInTheDocument()
  })

  it('does not render the banner when status=completed even with an error_message present', () => {
    const job = makeJob({ status: 'completed', error_message: 'stale error text' })
    render(<JobDetailsPanel selectedJob={job} {...baseProps} />)

    expect(screen.queryByText('⚠ Job Failed')).not.toBeInTheDocument()
    expect(screen.queryByText('stale error text')).not.toBeInTheDocument()
  })

  it('renders the full error message including long stack-trace-style text', () => {
    const msg = 'KeyError: "topic" not found in context at step generate_outline (attempt 1/3)'
    const job = makeJob({ status: 'failed', error_message: msg })
    render(<JobDetailsPanel selectedJob={job} {...baseProps} />)

    expect(screen.getByText(msg)).toBeInTheDocument()
  })
})
