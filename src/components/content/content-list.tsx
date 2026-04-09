'use client'

import { useState, useMemo } from 'react'
import { useSourceContent, useDeleteContentItem } from '@/hooks/useApi'
import { showErrorToast } from '@/lib/toast-utils'
import Box from '@mui/material/Box'
import Typography from '@mui/material/Typography'
import Chip from '@mui/material/Chip'
import Skeleton from '@mui/material/Skeleton'
import TextField from '@mui/material/TextField'
import InputAdornment from '@mui/material/InputAdornment'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Link from '@mui/material/Link'
import Divider from '@mui/material/Divider'
import IconButton from '@mui/material/IconButton'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogContentText from '@mui/material/DialogContentText'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import Tooltip from '@mui/material/Tooltip'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import OpenInNewIcon from '@mui/icons-material/OpenInNew'
import SearchIcon from '@mui/icons-material/Search'
import PersonIcon from '@mui/icons-material/Person'
import ArticleIcon from '@mui/icons-material/Article'
import StarIcon from '@mui/icons-material/Star'
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline'
import type { ContentItem } from '@/types/api'

const UUID_REGEX = /^([0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})_/

/** Extract the file_id UUID from an uploaded file's name (format: {uuid}_{original_name}). */
function extractFileId(item: ContentItem): string | null {
  const fileName = item.metadata?.file_name || ''
  return fileName.match(UUID_REGEX)?.[1] ?? null
}

/**
 * Derive the content_type slug for the delete endpoint from the file path.
 * Uploaded files live at content/{content_type}s/..., so we reverse the pluralisation.
 */
function extractContentType(item: ContentItem): string | null {
  const filePath = (item.metadata?.file_path || '') as string
  if (filePath.includes('/blog_posts/')) return 'blog_post'
  if (filePath.includes('/transcripts/')) return 'transcript'
  if (filePath.includes('/release_notes/')) return 'release_notes'
  // Fallback: metadata.type set by the upload pipeline
  const metaType = item.metadata?.type as string | undefined
  if (metaType === 'blog_post' || metaType === 'transcript' || metaType === 'release_notes') {
    return metaType
  }
  return null
}

interface ContentListProps {
  sourceName: string
  limit?: number
}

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

const truncateText = (text: string, maxLength: number) => {
  if (!text || text.length <= maxLength) return text
  return text.substring(0, maxLength) + '...'
}

const getUploader = (item: ContentItem): string | null => {
  const meta = item.metadata || {}
  const raw =
    item.author ||
    meta.uploaded_by ||
    meta.author ||
    meta.created_by ||
    meta.uploader ||
    meta.username ||
    (meta.user_id ? `User ${meta.user_id}` : null) ||
    null
  // suppress generic "Unknown" placeholder from the backend
  if (!raw || raw.toLowerCase() === 'unknown') return null
  return raw
}

const cardSx = {
  bgcolor: '#1A1713',
  border: '1px solid #2A251F',
  borderRadius: 2,
  p: 3,
  transition: 'border-color 0.15s',
  '&:hover': {
    borderColor: '#3A352F',
  },
}

export function ContentList({ sourceName, limit: initialLimit = 20 }: ContentListProps) {
  const [limit, setLimit] = useState(initialLimit)
  const { data, isLoading, error } = useSourceContent(sourceName, limit)
  const [search, setSearch] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [deleteTarget, setDeleteTarget] = useState<{ fileId: string; contentType: string; title: string } | null>(null)
  const deleteContentItem = useDeleteContentItem()

  const handleDelete = async () => {
    if (!deleteTarget) return
    try {
      await deleteContentItem.mutateAsync({ contentType: deleteTarget.contentType, fileId: deleteTarget.fileId })
      setDeleteTarget(null)
    } catch {
      showErrorToast('Failed to delete item')
    }
  }

  const items: ContentItem[] = data?.data?.content_items ?? []
  const totalCount: number = data?.data?.total_count ?? items.length
  const hasMore = items.length < totalCount

  const contentTypes = useMemo(() => {
    const types = new Set<string>()
    items.forEach((item) => {
      const t = item.metadata?.type
      if (t) types.add(t)
    })
    return Array.from(types).sort()
  }, [items])

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const matchesSearch =
        !search ||
        item.title?.toLowerCase().includes(search.toLowerCase()) ||
        item.snippet?.toLowerCase().includes(search.toLowerCase())
      const matchesType =
        typeFilter === 'all' || item.metadata?.type === typeFilter
      return matchesSearch && matchesType
    })
  }, [items, search, typeFilter])

  if (isLoading) {
    return (
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {Array.from({ length: 4 }, (_, i) => `sk-${i}`).map((key) => (
          <Box key={key} sx={{ ...cardSx }}>
            <Skeleton variant="text" width="60%" height={28} sx={{ bgcolor: '#2A251F' }} />
            <Skeleton variant="text" width="30%" height={20} sx={{ mt: 1, bgcolor: '#2A251F' }} />
            <Skeleton variant="rectangular" height={48} sx={{ mt: 2, borderRadius: 1, bgcolor: '#2A251F' }} />
          </Box>
        ))}
      </Box>
    )
  }

  if (error) {
    return (
      <Box sx={{ ...cardSx, textAlign: 'center', py: 6 }}>
        <Typography sx={{ fontWeight: 600, color: '#C45C3B' }}>
          Failed to load content
        </Typography>
        <Typography variant="body2" sx={{ mt: 0.5, color: '#6B6154' }}>
          {error instanceof Error ? error.message : 'Unknown error'}
        </Typography>
      </Box>
    )
  }

  if (!items.length) {
    return (
      <Box sx={{ ...cardSx, textAlign: 'center', py: 8 }}>
        <ArticleIcon sx={{ fontSize: 40, color: '#4A4540', mb: 2 }} />
        <Typography sx={{ fontWeight: 600, color: '#6B6154' }}>No content found</Typography>
        <Typography variant="body2" sx={{ mt: 0.5, color: '#4A4540' }}>
          Try uploading some content or check your source configuration.
        </Typography>
      </Box>
    )
  }

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      {/* Filter bar */}
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center' }}>
        <TextField
          size="small"
          placeholder="Search content…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon sx={{ fontSize: 18, color: '#6B6154' }} />
              </InputAdornment>
            ),
          }}
          sx={{
            flex: 1,
            maxWidth: 360,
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

        {contentTypes.length > 0 && (
          <FormControl size="small" sx={{ minWidth: 140 }}>
            <InputLabel
              sx={{
                color: '#6B6154',
                fontFamily: 'Geist, sans-serif',
                fontSize: 13,
                '&.Mui-focused': { color: '#E8A238' },
              }}
            >
              Type
            </InputLabel>
            <Select
              value={typeFilter}
              label="Type"
              onChange={(e) => setTypeFilter(e.target.value)}
              sx={{
                bgcolor: '#1A1713',
                borderRadius: 1.5,
                color: '#F0E8D8',
                fontFamily: 'Geist, sans-serif',
                fontSize: 14,
                '& .MuiOutlinedInput-notchedOutline': { borderColor: '#2A251F' },
                '&:hover .MuiOutlinedInput-notchedOutline': { borderColor: '#3A352F' },
                '&.Mui-focused .MuiOutlinedInput-notchedOutline': { borderColor: '#E8A238' },
                '& .MuiSvgIcon-root': { color: '#6B6154' },
              }}
              MenuProps={{
                PaperProps: {
                  sx: { bgcolor: '#232019', border: '1px solid #2A251F', borderRadius: 1.5 },
                },
              }}
            >
              <MenuItem value="all" sx={{ color: '#F0E8D8', fontFamily: 'Geist, sans-serif', fontSize: 14 }}>
                All types
              </MenuItem>
              {contentTypes.map((t) => (
                <MenuItem
                  key={t}
                  value={t}
                  sx={{
                    color: '#F0E8D8',
                    fontFamily: 'Geist, sans-serif',
                    fontSize: 14,
                    textTransform: 'capitalize',
                  }}
                >
                  {t}
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        )}

        <Typography sx={{ ml: 'auto', color: '#4A4540', fontFamily: 'DM Mono, monospace', fontSize: 12 }}>
          {filtered.length} / {totalCount}
        </Typography>
      </Box>

      {/* Content rows */}
      <Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
        {filtered.length === 0 ? (
          <Box sx={{ ...cardSx, textAlign: 'center', py: 6 }}>
            <Typography sx={{ color: '#6B6154', fontSize: 14, fontFamily: 'Geist, sans-serif' }}>
              No results match your filters.
            </Typography>
          </Box>
        ) : (
          filtered.map((item: ContentItem, index: number) => {
            const metadata = item.metadata || {}
            const featured = metadata.featured
            const displayContentType = metadata.type
            const originalUrl = metadata.original_url || metadata.source_url
            const uploader = getUploader(item)

            const fileId = extractFileId(item)
            const contentType = extractContentType(item)
            const isDeletable = !!(fileId && contentType)

            return (
              <Box key={`${item.id}-${index}`} sx={cardSx}>
                {/* Title row */}
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 2 }}>
                  <Typography
                    sx={{
                      fontFamily: 'Instrument Serif, serif',
                      fontSize: 18,
                      lineHeight: 1.3,
                      color: '#F0E8D8',
                      fontWeight: 400,
                      flex: 1,
                    }}
                  >
                    {item.title}
                  </Typography>

                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, flexShrink: 0 }}>
                    {(originalUrl || item.source_url) && (
                      <Link
                        href={originalUrl || item.source_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{
                          color: '#4A4540',
                          display: 'flex',
                          alignItems: 'center',
                          '&:hover': { color: '#E8A238' },
                          transition: 'color 0.15s',
                        }}
                      >
                        <OpenInNewIcon sx={{ fontSize: 16 }} />
                      </Link>
                    )}

                    {isDeletable && (
                      <Tooltip title="Delete this item">
                        <IconButton
                          size="small"
                          onClick={() => setDeleteTarget({ fileId: fileId!, contentType: contentType!, title: item.title })}
                          sx={{
                            color: '#4A4540',
                            '&:hover': { color: '#C45C3B', bgcolor: '#C45C3B18' },
                            transition: 'color 0.15s',
                          }}
                        >
                          <DeleteOutlineIcon sx={{ fontSize: 16 }} />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Box>
                </Box>

                {/* Meta row */}
                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, flexWrap: 'wrap', mt: 1.5 }}>
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                    <CalendarTodayIcon sx={{ fontSize: 13, color: '#4A4540' }} />
                    <Typography
                      sx={{
                        fontFamily: 'DM Mono, monospace',
                        fontSize: 12,
                        color: '#6B6154',
                      }}
                    >
                      {formatDate(item.created_at)}
                    </Typography>
                  </Box>

                  {uploader && (
                    <>
                      <Divider orientation="vertical" flexItem sx={{ borderColor: '#2A251F', height: 14, alignSelf: 'center' }} />
                      <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                        <PersonIcon sx={{ fontSize: 13, color: '#4A4540' }} />
                        <Typography
                          sx={{
                            fontFamily: 'Geist, sans-serif',
                            fontSize: 12,
                            color: '#6B6154',
                          }}
                        >
                          {uploader}
                        </Typography>
                      </Box>
                    </>
                  )}

                  {displayContentType && (
                    <>
                      <Divider orientation="vertical" flexItem sx={{ borderColor: '#2A251F', height: 14, alignSelf: 'center' }} />
                      <Chip
                        label={displayContentType}
                        size="small"
                        sx={{
                          height: 20,
                          fontSize: 11,
                          fontFamily: 'Geist, sans-serif',
                          textTransform: 'capitalize',
                          bgcolor: '#232019',
                          color: '#6B6154',
                          border: '1px solid #2A251F',
                          borderRadius: 1,
                          '& .MuiChip-label': { px: 1 },
                        }}
                      />
                    </>
                  )}

                  {featured && (
                    <Chip
                      icon={<StarIcon sx={{ fontSize: 12, color: '#E8A238 !important' }} />}
                      label="Featured"
                      size="small"
                      sx={{
                        height: 20,
                        fontSize: 11,
                        fontFamily: 'Geist, sans-serif',
                        bgcolor: '#E8A23815',
                        color: '#E8A238',
                        border: '1px solid #E8A23840',
                        borderRadius: 1,
                        '& .MuiChip-label': { px: 1 },
                      }}
                    />
                  )}
                </Box>

                {/* Snippet */}
                {(item.snippet || item.content) && (
                  <Typography
                    sx={{
                      fontFamily: 'Geist, sans-serif',
                      fontSize: 13,
                      lineHeight: 1.6,
                      color: '#6B6154',
                      mt: 1.5,
                    }}
                  >
                    {truncateText(item.snippet || item.content, 180)}
                  </Typography>
                )}
              </Box>
            )
          })
        )}
      </Box>

      {/* Load More */}
      {hasMore && (
        <Box sx={{ display: 'flex', justifyContent: 'center', pt: 1 }}>
          <Box
            component="button"
            onClick={() => setLimit((l) => l + 20)}
            disabled={isLoading}
            sx={{
              px: 3,
              py: 1,
              border: '1px solid #2A251F',
              borderRadius: 1.5,
              bgcolor: 'transparent',
              color: '#6B6154',
              fontFamily: 'Geist, sans-serif',
              fontSize: 13,
              cursor: isLoading ? 'default' : 'pointer',
              transition: 'border-color 0.15s, color 0.15s',
              '&:hover:not(:disabled)': { borderColor: '#E8A238', color: '#F0E8D8' },
            }}
          >
            {isLoading ? 'Loading…' : `Load more (${totalCount - items.length} remaining)`}
          </Box>
        </Box>
      )}

      {/* Delete confirmation dialog */}
      <Dialog
        open={!!deleteTarget}
        onClose={() => !deleteContentItem.isPending && setDeleteTarget(null)}
        PaperProps={{ sx: { bgcolor: '#1A1713', border: '1px solid #2A251F', borderRadius: 2 } }}
      >
        <DialogTitle sx={{ fontFamily: 'Instrument Serif, serif', color: '#F0E8D8', fontWeight: 400 }}>
          Delete content item?
        </DialogTitle>
        <DialogContent>
          <DialogContentText sx={{ fontFamily: 'Geist, sans-serif', fontSize: 14, color: '#6B6154' }}>
            &ldquo;{deleteTarget?.title}&rdquo; will be permanently removed. This cannot be undone.
          </DialogContentText>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setDeleteTarget(null)}
            disabled={deleteContentItem.isPending}
            sx={{ color: '#6B6154', fontFamily: 'Geist, sans-serif', fontSize: 13 }}
          >
            Cancel
          </Button>
          <Button
            onClick={handleDelete}
            disabled={deleteContentItem.isPending}
            sx={{
              color: '#C45C3B',
              fontFamily: 'Geist, sans-serif',
              fontSize: 13,
              '&:hover': { bgcolor: '#C45C3B18' },
            }}
          >
            {deleteContentItem.isPending ? 'Deleting…' : 'Delete'}
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  )
}
