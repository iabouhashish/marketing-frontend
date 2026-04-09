'use client'

import { useRouter } from 'next/navigation'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import { useCompetitorResearchJobs } from '@/hooks/useApi'
import type { CompetitorResearchListItem } from '@/types/api'

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  completed:  { bg: '#4A7C6F20', text: '#4A7C6F', label: 'Completed' },
  processing: { bg: '#E8A23820', text: '#E8A238', label: 'Running' },
  pending:    { bg: '#E8A23820', text: '#E8A238', label: 'Queued' },
  failed:     { bg: '#C45C3B20', text: '#C45C3B', label: 'Failed' },
}

function formatDate(dateStr: string) {
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime()
  const days = Math.floor(diff / 86400000)
  if (days === 0) {
    const hours = Math.floor(diff / 3600000)
    if (hours === 0) return 'just now'
    return `${hours}h ago`
  }
  if (days === 1) return 'yesterday'
  if (days < 30) return `${days}d ago`
  return formatDate(dateStr)
}

export default function CompetitorResearchPage() {
  const router = useRouter()
  const { data, isLoading, isError, refetch } = useCompetitorResearchJobs()

  const jobs: CompetitorResearchListItem[] = data?.data ?? []

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto', pt: 4, px: 2 }}>
      {/* Header */}
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', mb: 0.5 }}>
        <Typography
          sx={{
            fontFamily: 'Instrument Serif, serif',
            fontSize: '28px',
            lineHeight: 1.2,
            color: '#F0E8D8',
          }}
        >
          Competitor Research
        </Typography>
        <Button
          onClick={() => router.push('/competitor-research/new')}
          sx={{
            bgcolor: '#E8A238',
            color: '#0F0D0A',
            fontFamily: 'var(--font-sans)',
            fontWeight: 600,
            fontSize: '13px',
            borderRadius: '6px',
            px: 2,
            py: 1,
            minHeight: '44px',
            '&:hover': { bgcolor: '#D4922E' },
            transition: 'background-color 75ms',
          }}
        >
          + New Analysis
        </Button>
      </Box>
      <Typography
        sx={{ fontFamily: 'var(--font-sans)', fontSize: '13px', color: '#6B6154', mb: 3 }}
      >
        Analyze why competitors&apos; content performs well
      </Typography>

      {/* Loading */}
      {isLoading && (
        <Box>
          {[0, 1, 2].map((i) => (
            <Skeleton
              key={i}
              variant="rectangular"
              height={64}
              sx={{ bgcolor: '#2A251F', borderRadius: '4px', mb: 1 }}
            />
          ))}
        </Box>
      )}

      {/* Error */}
      {isError && (
        <Box>
          <Typography sx={{ color: '#C45C3B', fontFamily: 'var(--font-sans)', fontSize: '14px', mb: 1 }}>
            Couldn&apos;t load analyses
          </Typography>
          <Button
            variant="outlined"
            onClick={() => refetch()}
            sx={{ color: '#C45C3B', borderColor: '#C45C3B', fontSize: '13px', minHeight: '44px' }}
          >
            Retry
          </Button>
        </Box>
      )}

      {/* Empty state */}
      {!isLoading && !isError && jobs.length === 0 && (
        <Box sx={{ pt: 6 }}>
          <Typography
            sx={{
              fontFamily: 'Instrument Serif, serif',
              fontSize: '22px',
              color: '#F0E8D8',
              mb: 1,
            }}
          >
            No analyses yet.
          </Typography>
          <Typography sx={{ fontFamily: 'var(--font-sans)', fontSize: '14px', color: '#6B6154', mb: 3 }}>
            Run your first competitor analysis to see what&apos;s working in your niche.
          </Typography>
          <Button
            onClick={() => router.push('/competitor-research/new')}
            sx={{
              bgcolor: '#E8A238',
              color: '#0F0D0A',
              fontFamily: 'var(--font-sans)',
              fontWeight: 600,
              fontSize: '13px',
              borderRadius: '6px',
              px: 2,
              py: 1,
              minHeight: '44px',
              '&:hover': { bgcolor: '#D4922E' },
            }}
          >
            + New Analysis
          </Button>
        </Box>
      )}

      {/* Jobs list */}
      {!isLoading && !isError && jobs.length > 0 && (
        <Box>
          {jobs.map((job) => {
            const s = STATUS_STYLES[job.status] ?? { bg: 'transparent', text: '#4A4540', label: job.status }
            const lastRun = job.completed_at ?? job.created_at
            return (
              <Box
                key={job.job_id}
                component="button"
                onClick={() => router.push(`/competitor-research/${job.job_id}`)}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  width: '100%',
                  py: 1.5,
                  px: 0,
                  background: 'none',
                  border: 'none',
                  borderBottom: '1px solid #1A1713',
                  cursor: 'pointer',
                  textAlign: 'left',
                  gap: 2,
                  '&:hover .job-title': { color: '#F0E8D8' },
                }}
              >
                <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                  <Typography
                    className="job-title"
                    sx={{
                      fontFamily: 'var(--font-sans)',
                      fontSize: '13px',
                      color: '#C8BFB0',
                      fontWeight: 500,
                      transition: 'color 75ms',
                      mb: 0.25,
                      textTransform: 'capitalize',
                    }}
                  >
                    {job.your_niche || 'Unnamed analysis'}
                  </Typography>
                  <Typography
                    sx={{
                      fontFamily: 'var(--font-mono)',
                      fontSize: '11px',
                      color: '#4A4540',
                    }}
                  >
                    {job.competitor_count} competitor{job.competitor_count !== 1 ? 's' : ''}
                    {' · '}
                    {job.content_type.replace('_', ' ')}
                    {' · '}
                    {job.completed_at ? `last run ${timeAgo(lastRun)}` : `started ${timeAgo(job.created_at)}`}
                  </Typography>
                </Box>
                <Chip
                  label={s.label}
                  size="small"
                  sx={{
                    bgcolor: s.bg,
                    color: s.text,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    borderRadius: '4px',
                    height: '20px',
                    flexShrink: 0,
                  }}
                />
              </Box>
            )
          })}
          <Typography
            sx={{
              fontFamily: 'var(--font-mono)',
              fontSize: '11px',
              color: '#4A4540',
              mt: 2,
            }}
          >
            {jobs.length} analysis{jobs.length !== 1 ? 'es' : ''}
          </Typography>
        </Box>
      )}
    </Box>
  )
}
