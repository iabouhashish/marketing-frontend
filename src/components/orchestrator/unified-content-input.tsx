'use client'

import { useState, useEffect, useMemo, useId, useRef } from 'react'
import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import TextField from '@mui/material/TextField'
import Select from '@mui/material/Select'
import MenuItem from '@mui/material/MenuItem'
import FormControl from '@mui/material/FormControl'
import InputLabel from '@mui/material/InputLabel'
import Chip from '@mui/material/Chip'
import CircularProgress from '@mui/material/CircularProgress'
import InputAdornment from '@mui/material/InputAdornment'
import Paper from '@mui/material/Paper'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import ArticleIcon from '@mui/icons-material/Article'
import EditIcon from '@mui/icons-material/Edit'
import MicIcon from '@mui/icons-material/Mic'
import CampaignIcon from '@mui/icons-material/Campaign'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import PersonIcon from '@mui/icons-material/Person'
import CalendarTodayIcon from '@mui/icons-material/CalendarToday'
import SearchIcon from '@mui/icons-material/Search'
import { useSourceContent, useContentSources } from '@/hooks/useApi'
import { getSourceDisplayName } from '@/utils/contentFormatters'
import { Dropzone, FilePreview } from '@/components/upload/dropzone'
import { showSuccessToast } from '@/lib/toast-utils'
import { motion, AnimatePresence } from 'framer-motion'
import type { ContentItem } from '@/types/api'

interface UnifiedContentInputProps {
  onContentSelect: (content: ContentItem | null) => void
  onManualInputChange: (data: { title: string; content: string; contentType: 'blog_post' | 'transcript' | 'release_notes' } | null) => void
  selectedContent?: ContentItem | null
  manualTitle?: string
  manualContent?: string
  contentType?: 'blog_post' | 'transcript' | 'release_notes'
}

interface TabPanelProps {
  children?: React.ReactNode
  index: number
  value: number
  tabId: string
}

function TabPanel(props: TabPanelProps) {
  const { children, value, index, tabId, ...other } = props

  return (
    <div
      role="tabpanel"
      hidden={value !== index}
      id={`${tabId}-tabpanel-${index}`}
      aria-labelledby={`${tabId}-tab-${index}`}
      {...other}
    >
      {value === index && <Box sx={{ pt: 3 }}>{children}</Box>}
    </div>
  )
}

export function UnifiedContentInput({
  onContentSelect,
  onManualInputChange,
  selectedContent,
  manualTitle: externalManualTitle,
  manualContent: externalManualContent,
  contentType: externalContentType,
}: UnifiedContentInputProps) {
  const [activeTab, setActiveTab] = useState(0)
  const [manualTitle, setManualTitle] = useState(externalManualTitle || '')
  const [manualContent, setManualContent] = useState(externalManualContent || '')
  const [contentType, setContentType] = useState<'blog_post' | 'transcript' | 'release_notes'>(externalContentType || 'blog_post')
  const [uploadedFile, setUploadedFile] = useState<File | null>(null)

  // Fetch available content sources
  const { data: sourcesData } = useContentSources()
  const sources = useMemo(() => sourcesData?.data?.sources || [], [sourcesData?.data?.sources])
  
  const [selectedSource, setSelectedSource] = useState<string>('all')
  const [initialized, setInitialized] = useState(false)
  const selectId = useId()
  const tabId = useId()
  
  // Set the default source when sources are loaded
  useEffect(() => {
    if (sources.length > 0 && !initialized) {
      const enabledHealthySource = sources.find(
        (source) => source.metadata?.enabled !== false && source.healthy
      )
      if (enabledHealthySource) {
        setSelectedSource(enabledHealthySource.name)
      } else {
        setSelectedSource('all')
      }
      setInitialized(true)
    }
  }, [sources, initialized])
  
  const [limit, setLimit] = useState(20)

  // Reset limit when source changes
  useEffect(() => { setLimit(20) }, [selectedSource])

  // Fetch content from the selected source
  const { data: contentData, isLoading, error } = useSourceContent(selectedSource, limit)

  // Sync external manual input changes
  useEffect(() => {
    if (externalManualTitle !== undefined) {
      setManualTitle(externalManualTitle)
    }
  }, [externalManualTitle])

  useEffect(() => {
    if (externalManualContent !== undefined) {
      setManualContent(externalManualContent)
    }
  }, [externalManualContent])

  useEffect(() => {
    if (externalContentType !== undefined) {
      setContentType(externalContentType)
    }
  }, [externalContentType])

  // Use ref to store the latest callback to avoid including it in dependencies
  const onManualInputChangeRef = useRef(onManualInputChange)
  useEffect(() => {
    onManualInputChangeRef.current = onManualInputChange
  }, [onManualInputChange])

  // Track previous values to avoid unnecessary callbacks
  const prevValuesRef = useRef({ activeTab, manualTitle, manualContent, contentType })
  
  // Notify parent of manual input changes
  useEffect(() => {
    const prev = prevValuesRef.current
    const hasChanged = 
      prev.activeTab !== activeTab ||
      prev.manualTitle !== manualTitle ||
      prev.manualContent !== manualContent ||
      prev.contentType !== contentType

    if (!hasChanged) {
      return
    }

    prevValuesRef.current = { activeTab, manualTitle, manualContent, contentType }

    if (activeTab === 1) {
      if (manualTitle.trim() && manualContent.trim()) {
        onManualInputChangeRef.current({
          title: manualTitle,
          content: manualContent,
          contentType,
        })
      } else {
        onManualInputChangeRef.current(null)
      }
    } else {
      onManualInputChangeRef.current(null)
    }
  }, [activeTab, manualTitle, manualContent, contentType])

  const handleTabChange = (_event: React.SyntheticEvent, newValue: number) => {
    setActiveTab(newValue)
    if (newValue === 0) {
      // Switching to source selection - clear manual input callback
      onManualInputChange(null)
    } else {
      // Switching to manual input - clear selected content
      onContentSelect(null)
    }
  }

  const handlePasteContent = () => {
    setActiveTab(1)
    onContentSelect(null)
  }

  const getContentTypeIcon = (type: string) => {
    switch (type) {
      case 'transcript':
        return <MicIcon fontSize="small" />
      case 'blog_post':
        return <ArticleIcon fontSize="small" />
      case 'release_notes':
        return <CampaignIcon fontSize="small" />
      default:
        return <ArticleIcon fontSize="small" />
    }
  }

  const formatDate = (dateString: string) => {
    try {
      return new Date(dateString).toLocaleDateString()
    } catch {
      return 'Unknown'
    }
  }

  const [search, setSearch] = useState('')
  const allItems: ContentItem[] = contentData?.data?.content_items || []
  const totalCount: number = contentData?.data?.total_count ?? allItems.length
  const hasMore = allItems.length < totalCount
  const contentItems = useMemo(() => {
    if (!search.trim()) return allItems
    const q = search.toLowerCase()
    return allItems.filter(
      (item) =>
        item.title?.toLowerCase().includes(q) ||
        item.snippet?.toLowerCase().includes(q)
    )
  }, [allItems, search])

  return (
    <Card elevation={2}>
      <CardContent sx={{ p: 3 }}>
        {/* Header */}
        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
            <EditIcon sx={{ color: 'primary.main' }} />
            <Typography variant="h6" sx={{ fontWeight: 600 }}>
              Content Input
            </Typography>
          </Box>
          <Button
            variant="outlined"
            size="small"
            onClick={handlePasteContent}
            startIcon={<EditIcon />}
          >
            Paste Content
          </Button>
        </Box>

        {/* Tabs */}
        <Box sx={{ borderBottom: 1, borderColor: 'divider', mb: 2 }}>
          <Tabs value={activeTab} onChange={handleTabChange} aria-label="content input tabs">
            <Tab label="Select from Source" id={`${tabId}-tab-0`} aria-controls={`${tabId}-tabpanel-0`} />
            <Tab label="Manual Input" id={`${tabId}-tab-1`} aria-controls={`${tabId}-tabpanel-1`} />
          </Tabs>
        </Box>

        {/* Tab 0: Select from Source */}
        <TabPanel value={activeTab} index={0} tabId={tabId}>
          {isLoading ? (
            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
              <CircularProgress size={40} />
              <Typography variant="body2" color="text.secondary" sx={{ mt: 2 }}>
                Loading content...
              </Typography>
            </Box>
          ) : error ? (
            <Box sx={{ textAlign: 'center', py: 8 }}>
              <Typography variant="body2" color="error" sx={{ mb: 1 }}>
                Failed to load content
              </Typography>
              <Typography variant="caption" color="text.secondary">
                Please try again later
              </Typography>
            </Box>
          ) : (
            <Box>
              {/* Controls row */}
              <Box sx={{ display: 'flex', gap: 2, alignItems: 'flex-end', mb: 2 }}>
                {sources.length > 0 && (
                  <FormControl size="small" sx={{ minWidth: 180 }}>
                    <InputLabel
                      id={`${selectId}-label`}
                      sx={{ color: '#6B6154', fontFamily: 'Geist, sans-serif', fontSize: 13, '&.Mui-focused': { color: '#E8A238' } }}
                    >
                      Content Source
                    </InputLabel>
                    <Select
                      labelId={`${selectId}-label`}
                      id={selectId}
                      value={selectedSource}
                      label="Content Source"
                      onChange={(e) => setSelectedSource(e.target.value)}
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
                      MenuProps={{ PaperProps: { sx: { bgcolor: '#232019', border: '1px solid #2A251F', borderRadius: 1.5 } } }}
                    >
                      <MenuItem value="all" sx={{ color: '#F0E8D8', fontFamily: 'Geist, sans-serif', fontSize: 14 }}>All Sources</MenuItem>
                      {sources.map((source) => (
                        <MenuItem key={source.name} value={source.name} sx={{ color: '#F0E8D8', fontFamily: 'Geist, sans-serif', fontSize: 14 }}>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            {getSourceDisplayName(source)}
                            {source.healthy && (
                              <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#4A7C6F', flexShrink: 0 }} />
                            )}
                            {source.metadata?.enabled === false && (
                              <Typography sx={{ fontSize: 11, color: '#4A4540', fontFamily: 'Geist, sans-serif' }}>disabled</Typography>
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
                  <Typography sx={{ fontSize: 12, color: '#4A4540', fontFamily: 'DM Mono, monospace', flexShrink: 0, pb: 0.5 }}>
                    {contentItems.length} / {allItems.length}
                  </Typography>
                )}
              </Box>

              {/* Selected Content Display */}
              {selectedContent && (
                <Box
                  sx={{
                    p: 2,
                    mb: 2,
                    border: '1px solid #E8A238',
                    borderRadius: 1.5,
                    bgcolor: '#E8A23810',
                  }}
                >
                  <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1 }}>
                    <CheckCircleIcon sx={{ fontSize: 14, color: '#E8A238' }} />
                    <Typography sx={{ fontSize: 12, color: '#E8A238', fontFamily: 'Geist, sans-serif', fontWeight: 500 }}>
                      Selected
                    </Typography>
                    <Chip
                      label={String(selectedContent.metadata?.type || 'blog_post').replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
                      size="small"
                      sx={{
                        ml: 'auto',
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
                  </Box>
                  <Typography sx={{ fontSize: 14, fontWeight: 500, color: '#F0E8D8', fontFamily: 'Geist, sans-serif', mb: 0.5 }}>
                    {selectedContent.title}
                  </Typography>
                  <Typography sx={{
                    fontSize: 12,
                    color: '#6B6154',
                    fontFamily: 'Geist, sans-serif',
                    overflow: 'hidden',
                    display: '-webkit-box',
                    WebkitLineClamp: 2,
                    WebkitBoxOrient: 'vertical',
                  }}>
                    {selectedContent.snippet || selectedContent.content?.substring(0, 200)}
                  </Typography>
                </Box>
              )}

              {/* Content Items List */}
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
                    const rawAuthor = item.author || item.metadata?.uploaded_by || item.metadata?.author || null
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
                          <Box sx={{ flexShrink: 0, mt: 0.25 }}>
                            {getContentTypeIcon(contentType)}
                          </Box>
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
                                  label={contentType.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase())}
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
                                {isSelected && <CheckCircleIcon sx={{ fontSize: 16, color: '#E8A238' }} />}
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
                    {isLoading ? 'Loading…' : `Load more (${totalCount - allItems.length} remaining)`}
                  </Box>
                </Box>
              )}
            </Box>
          )}
        </TabPanel>

        {/* Tab 1: Manual Input */}
        <TabPanel value={activeTab} index={1} tabId={tabId}>
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="space-y-4"
          >
            {/* Dropzone */}
            {!uploadedFile && !manualContent && (
              <Dropzone 
                onUpload={(file) => {
                  setUploadedFile(file)
                  const reader = new FileReader()
                  reader.onload = (e) => {
                    const content = e.target?.result as string
                    setManualContent(content)
                    setManualTitle(file.name.replace(/\.[^/.]+$/, ''))
                    showSuccessToast('File uploaded', `${file.name} loaded successfully`)
                  }
                  reader.readAsText(file)
                }}
              />
            )}
            
            {/* File Preview */}
            <AnimatePresence>
              {uploadedFile && (
                <FilePreview 
                  file={uploadedFile}
                  onRemove={() => {
                    setUploadedFile(null)
                    setManualContent('')
                    setManualTitle('')
                  }}
                />
              )}
            </AnimatePresence>
            
            <TextField
              label="Title"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              placeholder="Enter content title..."
              fullWidth
              variant="outlined"
              size="medium"
            />
            
            <FormControl fullWidth>
              <InputLabel>Input Content Type</InputLabel>
              <Select
                value={contentType}
                onChange={(e) => setContentType(e.target.value as 'blog_post' | 'transcript' | 'release_notes')}
                label="Input Content Type"
              >
                <MenuItem value="blog_post">Blog Post</MenuItem>
                <MenuItem value="transcript">Transcript</MenuItem>
                <MenuItem value="release_notes">Release Notes</MenuItem>
              </Select>
            </FormControl>
            
            {(uploadedFile || manualContent) && (
              <Box>
                <TextField
                  label="Content"
                  value={manualContent}
                  onChange={(e) => setManualContent(e.target.value)}
                  placeholder="Paste your content here or upload a file..."
                  multiline
                  rows={10}
                  fullWidth
                  variant="outlined"
                  sx={{ fontFamily: 'monospace' }}
                />
                
                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                  {manualContent.length} characters
                </Typography>
              </Box>
            )}
          </motion.div>
        </TabPanel>
      </CardContent>
    </Card>
  )
}
