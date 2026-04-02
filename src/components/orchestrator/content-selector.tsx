'use client'

import { useState, useEffect, useMemo, useId } from 'react'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import FormControl from '@mui/material/FormControl'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import InputLabel from '@mui/material/InputLabel'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import ArticleIcon from '@mui/icons-material/Article'
import MicIcon from '@mui/icons-material/Mic'
import CampaignIcon from '@mui/icons-material/Campaign'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import PersonIcon from '@mui/icons-material/Person'
import SearchIcon from '@mui/icons-material/Search'
import { useSourceContent, useContentSources } from '@/hooks/useApi'
import { getSourceDisplayName } from '@/utils/contentFormatters'
import type { ContentItem } from '@/types/api'

interface ContentSelectorProps {
  onContentSelect: (content: ContentItem) => void
  selectedContent?: ContentItem
}

const selectSx = {
  bgcolor: '#1A1713',
  borderRadius: 1.5,
  color: '#F0E8D8',
  fontFamily: 'Geist, sans-serif',
  fontSize: 14,
  '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2A251F' },
  '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#3A352F' },
  '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#E8A238' },
  '& .MuiSvgIcon-root': { color: '#6B6154' },
}

const menuPropsSx = {
  PaperProps: {
    sx: { bgcolor: '#232019', border: '1px solid #2A251F', borderRadius: 1.5 },
  },
}

const labelSx = {
  color: '#6B6154',
  fontFamily: 'Geist, sans-serif',
  fontSize: 13,
  '&.Mui-focused': { color: '#E8A238' },
}

const menuItemSx = {
  color: '#F0E8D8',
  fontFamily: 'Geist, sans-serif',
  fontSize: 14,
}

const getContentTypeIcon = (type: string) => {
  switch (type) {
    case 'transcript':
      return <MicIcon sx={{ fontSize: 16, color: '#6B6154' }} />
    case 'release_notes':
      return <CampaignIcon sx={{ fontSize: 16, color: '#6B6154' }} />
    default:
      return <ArticleIcon sx={{ fontSize: 16, color: '#6B6154' }} />
  }
}

const getTypeLabel = (type: string) =>
  type.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

const formatDate = (dateString: string) => {
  try {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  } catch {
    return 'Unknown'
  }
}

export function ContentSelector({ onContentSelect, selectedContent }: ContentSelectorProps) {
  const { data: sourcesData } = useContentSources()
  const sources = useMemo(() => sourcesData?.data?.sources || [], [sourcesData?.data?.sources])

  const [selectedSource, setSelectedSource] = useState<string>('all')
  const [initialized, setInitialized] = useState(false)
  const [search, setSearch] = useState('')
  const selectId = useId()

  useEffect(() => {
    if (sources.length > 0 && !initialized) {
      const enabledHealthySource = sources.find(
        (source) => source.metadata?.enabled !== false && source.healthy
      )
      setSelectedSource(enabledHealthySource ? enabledHealthySource.name : 'all')
      setInitialized(true)
    }
  }, [sources, initialized])

  const { data: contentData, isLoading, error } = useSourceContent(selectedSource, 20)
  const allItems: ContentItem[] = contentData?.data?.content_items || []

  const contentItems = useMemo(() => {
    if (!search.trim()) return allItems
    const q = search.toLowerCase()
    return allItems.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.snippet?.toLowerCase().includes(q)
    )
  }, [allItems, search])

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
        <CircularProgress size={32} sx={{ color: '#E8A238' }} />
        <Typography sx={{ mt: 2, fontSize: 13, color: '#6B6154', fontFamily: 'Geist, sans-serif' }}>
          Loading content…
        </Typography>
      </Box>
    )
  }

  if (error) {
    return (
      <Box sx={{ textAlign: 'center', py: 8 }}>
        <Typography sx={{ fontSize: 13, color: '#C45C3B', fontFamily: 'Geist, sans-serif' }}>
          Failed to load content
        </Typography>
        <Typography sx={{ mt: 0.5, fontSize: 12, color: '#6B6154', fontFamily: 'Geist, sans-serif' }}>
          Please try again later
        </Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {/* Controls row */}
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end' }}>
        {sources.length > 0 && (
          <FormControl size="small" sx={{ minWidth: 180 }}>
            <InputLabel id={`${selectId}-label`} sx={labelSx}>
              Content Source
            </InputLabel>
            <Select
              labelId={`${selectId}-label`}
              id={selectId}
              value={selectedSource}
              label="Content Source"
              onChange={(e) => setSelectedSource(e.target.value)}
              sx={selectSx}
              MenuProps={menuPropsSx}
            >
              <MenuItem value="all" sx={menuItemSx}>
                All Sources
              </MenuItem>
              {sources.map((source) => (
                <MenuItem key={source.name} value={source.name} sx={menuItemSx}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                    {getSourceDisplayName(source)}
                    {source.healthy && (
                      <Box
                        sx={{
                          width: 6,
                          height: 6,
                          borderRadius: '50%',
                          bgcolor: '#4A7C6F',
                          flexShrink: 0,
                        }}
                      />
                    )}
                    {source.metadata?.enabled === false && (
                      <Typography sx={{ fontSize: 11, color: '#4A4540', fontFamily: 'Geist, sans-serif' }}>
                        disabled
                      </Typography>
                    )}
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <TextField
          size="small"
          placeholder="Search content…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          slotProps={{
            input: {
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon sx={{ fontSize: 16, color: '#4A4540' }} />
                </InputAdornment>
              ),
            },
          }}
          sx={{
            flex: 1,
            '& .MuiOutlinedInput-root': {
              bgcolor: '#1A1713',
              borderRadius: 1.5,
              '& fieldset': { borderColor: '#2A251F' },
              '&:hover fieldset': { borderColor: '#3A352F' },
              '&.Mui-focused fieldset': { borderColor: '#E8A238' },
            },
            '& input': {
              color: '#F0E8D8',
              fontFamily: 'Geist, sans-serif',
              fontSize: 14,
              '&::placeholder': { color: '#4A4540' },
            },
          }}
        />

        {allItems.length > 0 && (
          <Typography
            sx={{
              fontSize: 12,
              color: '#4A4540',
              fontFamily: 'DM Mono, monospace',
              flexShrink: 0,
              pb: 0.5,
            }}
          >
            {contentItems.length} / {allItems.length}
          </Typography>
        )}
      </Box>

      {/* List */}
      {allItems.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 8 }}>
          <ArticleIcon sx={{ fontSize: 40, color: '#4A4540', mb: 1.5 }} />
          <Typography sx={{ fontSize: 13, color: '#6B6154', fontFamily: 'Geist, sans-serif' }}>
            No content available
          </Typography>
          <Typography sx={{ mt: 0.5, fontSize: 12, color: '#4A4540', fontFamily: 'Geist, sans-serif' }}>
            Upload some content to get started
          </Typography>
        </Box>
      ) : contentItems.length === 0 ? (
        <Box sx={{ textAlign: 'center', py: 6 }}>
          <Typography sx={{ fontSize: 13, color: '#6B6154', fontFamily: 'Geist, sans-serif' }}>
            No results match your search.
          </Typography>
        </Box>
      ) : (
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.5, maxHeight: 480, overflowY: 'auto' }}>
          {contentItems.map((item: ContentItem, index: number) => {
            const isSelected = selectedContent?.id === item.id
            const contentType = item.metadata?.type || 'blog_post'
            const rawAuthor =
              item.author ||
              item.metadata?.uploaded_by ||
              item.metadata?.author ||
              item.metadata?.created_by ||
              item.metadata?.username ||
              null
            const author = rawAuthor?.toLowerCase() === 'unknown' ? null : rawAuthor

            return (
              <Box
                key={`${item.id}-${index}`}
                onClick={() => onContentSelect(item)}
                sx={{
                  p: 2,
                  cursor: 'pointer',
                  border: '1px solid',
                  borderColor: isSelected ? '#E8A238' : '#2A251F',
                  borderRadius: 1.5,
                  bgcolor: isSelected ? '#E8A23810' : '#1A1713',
                  transition: 'border-color 0.15s, background-color 0.15s',
                  '&:hover': {
                    borderColor: isSelected ? '#E8A238' : '#3A352F',
                    bgcolor: isSelected ? '#E8A23815' : '#1F1C18',
                  },
                }}
              >
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
                  {/* Icon */}
                  <Box sx={{ flexShrink: 0, mt: 0.25 }}>
                    {getContentTypeIcon(contentType)}
                  </Box>

                  {/* Body */}
                  <Box sx={{ flexGrow: 1, minWidth: 0 }}>
                    <Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 1, mb: 0.75 }}>
                      <Typography
                        sx={{
                          fontFamily: 'Geist, sans-serif',
                          fontSize: 14,
                          fontWeight: 500,
                          color: isSelected ? '#F0E8D8' : '#C8BFB0',
                          lineHeight: 1.4,
                          flex: 1,
                        }}
                        noWrap
                      >
                        {item.title}
                      </Typography>

                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexShrink: 0 }}>
                        <Chip
                          label={getTypeLabel(contentType)}
                          size="small"
                          sx={{
                            height: 18,
                            fontSize: 11,
                            fontFamily: 'Geist, sans-serif',
                            bgcolor: '#232019',
                            color: '#6B6154',
                            border: '1px solid #2A251F',
                            borderRadius: 1,
                            '& .MuiChip-label': { px: 0.75 },
                          }}
                        />
                        {isSelected && (
                          <CheckCircleIcon sx={{ fontSize: 16, color: '#E8A238' }} />
                        )}
                      </Box>
                    </Box>

                    <Typography
                      sx={{
                        fontFamily: 'Geist, sans-serif',
                        fontSize: 12,
                        color: '#4A4540',
                        lineHeight: 1.5,
                        mb: 1,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {item.snippet || item.content?.substring(0, 160)}
                    </Typography>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                      {author && (
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                          <PersonIcon sx={{ fontSize: 12, color: '#4A4540' }} />
                          <Typography sx={{ fontSize: 11, color: '#4A4540', fontFamily: 'Geist, sans-serif' }}>
                            {author}
                          </Typography>
                        </Box>
                      )}
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <CalendarTodayIcon sx={{ fontSize: 12, color: '#4A4540' }} />
                        <Typography sx={{ fontSize: 11, color: '#4A4540', fontFamily: 'DM Mono, monospace' }}>
                          {formatDate(item.created_at)}
                        </Typography>
                      </Box>
                      {item.content?.length ? (
                        <Typography sx={{ fontSize: 11, color: '#4A4540', fontFamily: 'DM Mono, monospace' }}>
                          {item.content.length.toLocaleString()} chars
                        </Typography>
                      ) : null}
                    </Box>
                  </Box>
                </Box>
              </Box>
            )
          })}
        </Box>
      )}
    </Box>
  )
}
