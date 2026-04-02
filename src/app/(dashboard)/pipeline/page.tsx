'use client'

import { useState } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid'
import Paper from '@mui/material/Paper'
import SettingsApplicationsIcon from '@mui/icons-material/SettingsApplications'
import { OrchestratorControls } from '@/components/orchestrator/orchestrator-controls'
import { useRouter } from 'next/navigation'
import Button from '@mui/material/Button'
import type { ContentItem } from '@/types/api'

export default function PipelinePage() {
  const [selectedContent, setSelectedContent] = useState<ContentItem | null>(null)
  const router = useRouter()

  return (
    <Box>
      {/* Page Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: 'text.primary', mb: 1 }}>
            Marketing Pipeline
          </Typography>
          <Typography variant="body1" color="text.secondary">
            Monitor and control your content processing pipeline
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center', mt: 1 }}>
          <Button
            variant="outlined"
            size="small"
            onClick={() => router.push('/upload')}
            sx={{
              color: '#6B6154',
              borderColor: '#2A251F',
              fontSize: '13px',
              minHeight: '44px',
              '&:hover': { borderColor: '#E8A238', color: '#F0E8D8' },
            }}
          >
            Upload Content
          </Button>
          <Button
            variant="outlined"
            startIcon={<SettingsApplicationsIcon />}
            onClick={() => router.push('/pipeline/steps')}
            sx={{
              color: '#6B6154',
              borderColor: '#2A251F',
              fontSize: '13px',
              minHeight: '44px',
              '&:hover': { borderColor: '#E8A238', color: '#F0E8D8' },
            }}
          >
            Execute Individual Steps
          </Button>
        </Box>
      </Box>

      {/* Main Content */}
      <Grid container spacing={3}>
        {/* Orchestrator Controls */}
        <Grid size={{ xs: 12 }}>
          <Paper elevation={0} sx={{ p: 3, borderRadius: 3 }}>
            <OrchestratorControls 
              selectedContent={selectedContent}
              onContentSelect={setSelectedContent}
            />
          </Paper>
        </Grid>
      </Grid>
    </Box>
  )
}

