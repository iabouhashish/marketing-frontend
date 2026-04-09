'use client'

import {
  Box,
  Typography,
  Paper,
  TextField,
  Grid,
  Alert,
  AlertTitle,
} from '@mui/material'
import { Info as InfoIcon } from '@mui/icons-material'
import type { PipelineConfig } from '@/types/api'

interface DefaultSettingsProps {
  config: PipelineConfig
  onChange: (config: PipelineConfig) => void
}

export function DefaultSettings({ config, onChange }: DefaultSettingsProps) {
  return (
    <Box>
      <Typography variant="h6" gutterBottom>
        Default Pipeline Settings
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
        Configure default settings that apply to all pipeline steps.
      </Typography>

      <Alert severity="info" icon={<InfoIcon />} sx={{ mb: 3 }}>
        <AlertTitle>Managed by Arthur</AlertTitle>
        Model and provider selection is configured per-prompt in Arthur.
        Configure providers in the <strong>Providers</strong> tab.
      </Alert>

      <Paper variant="outlined" sx={{ p: 3 }}>
        <Grid container spacing={3}>
          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Default Temperature"
              type="number"
              inputProps={{ min: 0, max: 2, step: 0.1 }}
              value={config.default_temperature || 0.7}
              onChange={(e) =>
                onChange({ ...config, default_temperature: parseFloat(e.target.value) || 0.7 })
              }
              helperText="Controls randomness (0.0 = deterministic, 2.0 = very creative)"
            />
          </Grid>

          <Grid size={{ xs: 12, md: 6 }}>
            <TextField
              fullWidth
              label="Default Max Retries"
              type="number"
              inputProps={{ min: 0, max: 10 }}
              value={config.default_max_retries || 2}
              onChange={(e) =>
                onChange({ ...config, default_max_retries: parseInt(e.target.value) || 2 })
              }
              helperText="Number of retry attempts for failed API calls"
            />
          </Grid>
        </Grid>
      </Paper>
    </Box>
  )
}
