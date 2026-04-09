import { describe, it, expect } from '@jest/globals'

// Extract the pure function for unit testing
function getJobTitle(job: {
  job_id: string
  metadata?: { title?: string }
  content_type?: string
}): string {
  if (job.metadata?.title) return job.metadata.title
  if (job.content_type)
    return job.content_type.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
  return `Job #${job.job_id.substring(0, 6)}`
}

// Mirror the tooltip title logic from job-list-panel.tsx
function getChainStatusTooltipTitle(job: {
  chain_status?: string
  error_message?: string
  metadata?: Record<string, unknown>
}): string {
  if (job.chain_status !== 'failed') return ''
  return (job.error_message || (job.metadata as Record<string, unknown>)?.error_message || '') as string
}

describe('getJobTitle', () => {
  it('returns metadata.title when present', () => {
    const job = { job_id: 'abc123xyz', metadata: { title: 'Q1 Product Launch' } }
    expect(getJobTitle(job)).toBe('Q1 Product Launch')
  })

  it('returns formatted content_type when no title', () => {
    const job = { job_id: 'abc123xyz', content_type: 'article_generation' }
    expect(getJobTitle(job)).toBe('Article Generation')
  })

  it('returns Job #<id> fallback when both title and content_type are missing', () => {
    const job = { job_id: 'abc123xyz789' }
    expect(getJobTitle(job)).toBe('Job #abc123')
  })

  it('does not use job_id when content_type is available', () => {
    const job = {
      job_id: 'abc123xyz',
      content_type: 'seo_blog_post',
      metadata: {},
    }
    expect(getJobTitle(job)).toBe('Seo Blog Post')
  })

  it('prefers metadata.title over content_type', () => {
    const job = {
      job_id: 'abc123xyz',
      metadata: { title: 'My Title' },
      content_type: 'article_generation',
    }
    expect(getJobTitle(job)).toBe('My Title')
  })
})

describe('getChainStatusTooltipTitle — error tooltip on failed chain', () => {
  it('returns empty string when chain_status is not failed', () => {
    expect(getChainStatusTooltipTitle({ chain_status: 'all_completed' })).toBe('')
    expect(getChainStatusTooltipTitle({ chain_status: 'in_progress' })).toBe('')
    expect(getChainStatusTooltipTitle({})).toBe('')
  })

  it('returns top-level error_message when chain_status is failed', () => {
    expect(
      getChainStatusTooltipTitle({
        chain_status: 'failed',
        error_message: 'Worker exception: KeyError',
      })
    ).toBe('Worker exception: KeyError')
  })

  it('falls back to metadata.error_message when top-level error_message is absent', () => {
    expect(
      getChainStatusTooltipTitle({
        chain_status: 'failed',
        metadata: { error_message: 'Metadata-level error' },
      })
    ).toBe('Metadata-level error')
  })

  it('returns empty string when chain_status=failed but no error_message anywhere', () => {
    expect(getChainStatusTooltipTitle({ chain_status: 'failed' })).toBe('')
  })

  it('prefers top-level error_message over metadata.error_message', () => {
    expect(
      getChainStatusTooltipTitle({
        chain_status: 'failed',
        error_message: 'top-level',
        metadata: { error_message: 'metadata-level' },
      })
    ).toBe('top-level')
  })
})
