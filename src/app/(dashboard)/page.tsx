'use client'

import { useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import { api } from '@/lib/api'
import { useGlobalPendingApprovals } from '@/hooks/useApi'
import type { JobListItem } from '@/types/api'

function getJobDisplayName(job: JobListItem): string {
  if (job.metadata?.title) return job.metadata.title
  if (job.content_type) return job.content_type.replace(/_/g, ' ')
  return `Job #${job.job_id.substring(0, 6)}`
}

function getChipLabel(status?: string): string {
  switch (status) {
    case 'processing': return 'Running'
    case 'completed': return 'Complete'
    case 'failed': return 'Failed'
    default: return 'Queued'
  }
}

const CHIP_COLORS: Record<string, { bg: string; text: string }> = {
  processing: { bg: '#E8A23820', text: '#E8A238' },
  completed:  { bg: '#4A7C6F20', text: '#4A7C6F' },
  failed:     { bg: '#C45C3B20', text: '#C45C3B' },
}

export default function DashboardPage() {
  const router = useRouter()

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['jobs', 'home'],
    queryFn: () => api.listResultsJobs(50),
    refetchInterval: (query) => {
      const jobs: JobListItem[] = query.state.data?.data?.jobs ?? []
      return jobs.some((j) => j.status === 'processing') ? 10000 : false
    },
  })

  const { data: pendingData } = useGlobalPendingApprovals()

  const jobs: JobListItem[] = data?.data?.jobs?.slice(0, 10) ?? []
  const pendingCount: number = pendingData?.data?.pending ?? 0
  const runningCount = jobs.filter((j) => j.status === 'processing').length

  const statusParts: string[] = []
  if (runningCount > 0) statusParts.push(`${runningCount} running`)
  if (pendingCount > 0) statusParts.push(`${pendingCount} needs approval`)
  const statusLine = statusParts.join(' · ')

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
          Jobs
        </Typography>
        <Button
          onClick={() => router.push('/pipeline')}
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
          + New Pipeline Run
        </Button>
      </Box>

      {/* Status summary */}
      {statusLine && (
        <Typography
          sx={{
            fontFamily: 'var(--font-mono)',
            fontSize: '13px',
            color: '#6B6154',
            mb: 2,
          }}
        >
          {runningCount > 0 && (
            <Box component="span" sx={{ color: '#E8A238' }}>{runningCount} running</Box>
          )}
          {runningCount > 0 && pendingCount > 0 && (
            <Box component="span" sx={{ color: '#4A4540' }}> · </Box>
          )}
          {pendingCount > 0 && (
            <Box component="span" sx={{ color: '#E8A238' }}>{pendingCount} needs approval</Box>
          )}
        </Typography>
      )}

      {/* Approval strip */}
      {pendingCount > 0 && (
        <Box
          role="status"
          aria-label={`${pendingCount} item${pendingCount === 1 ? '' : 's'} pending approval`}
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            bgcolor: '#1A1713',
            border: '1px solid #E8A238',
            borderRadius: '6px',
            px: 2,
            py: 1.5,
            mb: 2,
          }}
        >
          <Typography
            sx={{
              fontFamily: 'var(--font-sans)',
              fontSize: '13px',
              fontWeight: 600,
              color: '#E8A238',
            }}
          >
            {pendingCount} item{pendingCount === 1 ? '' : 's'} need{pendingCount === 1 ? 's' : ''} your review
          </Typography>
          <Button
            onClick={() => router.push('/approvals')}
            sx={{
              color: '#E8A238',
              border: '1px solid #E8A238',
              fontFamily: 'var(--font-sans)',
              fontSize: '13px',
              fontWeight: 500,
              px: 1.5,
              py: 0.5,
              minHeight: '44px',
              borderRadius: '4px',
              bgcolor: 'transparent',
              '&:hover': { bgcolor: '#E8A23810' },
            }}
          >
            Review →
          </Button>
        </Box>
      )}

      {/* Job list */}
      {isLoading && (
        <Box>
          {[0, 1, 2, 3, 4].map((i) => (
            <Skeleton
              key={i}
              variant="rectangular"
              height={48}
              sx={{ bgcolor: '#2A251F', borderRadius: '4px', mb: 1 }}
            />
          ))}
        </Box>
      )}

      {isError && (
        <Box>
          <Typography sx={{ color: '#C45C3B', fontFamily: 'var(--font-sans)', fontSize: '14px', mb: 1 }}>
            Couldn&apos;t load jobs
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

      {!isLoading && !isError && jobs.length === 0 && (
        <Box sx={{ textAlign: 'center', pt: 6 }}>
          <Typography
            sx={{
              fontFamily: 'Instrument Serif, serif',
              fontSize: '22px',
              color: '#F0E8D8',
              mb: 1,
            }}
          >
            No jobs yet.
          </Typography>
          <Typography sx={{ fontFamily: 'var(--font-sans)', fontSize: '14px', color: '#6B6154', mb: 3 }}>
            Run your first pipeline to see results here.
          </Typography>
          <Button
            onClick={() => router.push('/pipeline')}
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
            + New Pipeline Run
          </Button>
        </Box>
      )}

      {!isLoading && !isError && jobs.length > 0 && (
        <Box>
          {jobs.map((job) => {
            const chipColor = CHIP_COLORS[job.status ?? ''] ?? { bg: 'transparent', text: '#4A4540' }
            return (
              <Box
                key={job.job_id}
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  py: 1.5,
                  borderBottom: '1px solid #1A1713',
                }}
              >
                <Typography
                  sx={{
                    fontFamily: 'var(--font-sans)',
                    fontSize: '13px',
                    color: '#F0E8D8',
                    textTransform: 'capitalize',
                  }}
                >
                  {getJobDisplayName(job)}
                </Typography>
                <Chip
                  label={getChipLabel(job.status)}
                  size="small"
                  aria-label={`Status: ${getChipLabel(job.status)}`}
                  sx={{
                    bgcolor: chipColor.bg,
                    color: chipColor.text,
                    fontFamily: 'var(--font-mono)',
                    fontSize: '11px',
                    borderRadius: '3px',
                    height: '20px',
                  }}
                />
              </Box>
            )
          })}
          <Button
            variant="text"
            onClick={() => router.push('/results')}
            sx={{
              color: '#6B6154',
              fontFamily: 'var(--font-sans)',
              fontSize: '13px',
              mt: 1,
              '&:hover': { color: '#F0E8D8' },
            }}
          >
            View all jobs →
          </Button>
        </Box>
      )}
    </Box>
  )
}
