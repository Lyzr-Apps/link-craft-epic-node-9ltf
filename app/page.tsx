'use client'

import React, { useState, useCallback, useEffect, useRef } from 'react'
import { callAIAgent } from '@/lib/aiAgent'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/textarea'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Switch } from '@/components/ui/switch'
import { Label } from '@/components/ui/label'
import { ScrollArea } from '@/components/ui/scroll-area'
import { FiEdit3, FiCopy, FiDownload, FiImage, FiRefreshCw, FiCheck, FiFileText, FiSend, FiEye, FiChevronDown, FiChevronUp, FiAlertCircle, FiHash, FiTrendingUp, FiBarChart2, FiZap } from 'react-icons/fi'

// ─── Agent IDs ──────────────────────────────────────────────────────────────────
const CONTENT_ORCHESTRATOR_ID = '6997b856849501fb4267fa63'
const IMAGE_GENERATOR_ID = '6997b864b750be5d2dde150f'

// ─── Types ──────────────────────────────────────────────────────────────────────
interface PostData {
  post_content: string
  hashtags: string
  hook_line: string
  cta_line: string
  word_count: string
  trending_angles: string
  key_statistics: string
}

// ─── Sample Data ────────────────────────────────────────────────────────────────
const SAMPLE_POST: PostData = {
  post_content: "The future of work isn't remote or in-office.\n\nIt's intentional.\n\nAfter speaking with 50+ CHROs this quarter, here's what the best companies are doing differently:\n\n1. They design around outcomes, not hours\n2. They invest in async communication tools\n3. They create \"collision spaces\" for serendipity\n4. They measure engagement, not attendance\n5. They trust their people to do great work\n\nThe companies clinging to 2019 policies are losing their best talent to organizations that understand one simple truth:\n\nFlexibility isn't a perk. It's a strategy.\n\nThe data backs this up: Companies with intentional flexibility see 34% higher retention and 28% better employee satisfaction scores.\n\nWhat's your organization doing to build an intentional work culture?",
  hashtags: "#FutureOfWork #Leadership #RemoteWork #WorkplaceCulture #HR #TalentRetention",
  hook_line: "The future of work isn't remote or in-office. It's intentional.",
  cta_line: "What's your organization doing to build an intentional work culture?",
  word_count: "142",
  trending_angles: "Intentional work design, outcome-based management, employee flexibility as competitive advantage, CHRO insights, async-first culture",
  key_statistics: "34% higher retention with flexible policies, 28% better employee satisfaction, 50+ CHRO conversations referenced"
}

// ─── Markdown Renderer ──────────────────────────────────────────────────────────
function formatInline(text: string) {
  const parts = text.split(/\*\*(.*?)\*\*/g)
  if (parts.length === 1) return text
  return parts.map((part, i) =>
    i % 2 === 1 ? (
      <strong key={i} className="font-semibold">
        {part}
      </strong>
    ) : (
      part
    )
  )
}

function renderMarkdown(text: string) {
  if (!text) return null
  return (
    <div className="space-y-2">
      {text.split('\n').map((line, i) => {
        if (line.startsWith('### '))
          return (
            <h4 key={i} className="font-semibold text-sm mt-3 mb-1">
              {line.slice(4)}
            </h4>
          )
        if (line.startsWith('## '))
          return (
            <h3 key={i} className="font-semibold text-base mt-3 mb-1">
              {line.slice(3)}
            </h3>
          )
        if (line.startsWith('# '))
          return (
            <h2 key={i} className="font-bold text-lg mt-4 mb-2">
              {line.slice(2)}
            </h2>
          )
        if (line.startsWith('- ') || line.startsWith('* '))
          return (
            <li key={i} className="ml-4 list-disc text-sm">
              {formatInline(line.slice(2))}
            </li>
          )
        if (/^\d+\.\s/.test(line))
          return (
            <li key={i} className="ml-4 list-decimal text-sm">
              {formatInline(line.replace(/^\d+\.\s/, ''))}
            </li>
          )
        if (!line.trim()) return <div key={i} className="h-1" />
        return (
          <p key={i} className="text-sm">
            {formatInline(line)}
          </p>
        )
      })}
    </div>
  )
}

// ─── Error Boundary ─────────────────────────────────────────────────────────────
class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; error: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props)
    this.state = { hasError: false, error: '' }
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-background text-foreground">
          <div className="text-center p-8 max-w-md">
            <h2 className="text-xl font-semibold mb-2">Something went wrong</h2>
            <p className="text-muted-foreground mb-4 text-sm">{this.state.error}</p>
            <button
              onClick={() => this.setState({ hasError: false, error: '' })}
              className="px-4 py-2 bg-primary text-primary-foreground text-sm"
            >
              Try again
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

// ─── Post Skeleton ──────────────────────────────────────────────────────────────
function PostSkeleton() {
  return (
    <div className="space-y-6 p-6">
      <div className="space-y-3">
        <Skeleton className="h-5 w-3/4" />
        <Skeleton className="h-5 w-full" />
        <Skeleton className="h-5 w-5/6" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-3/5" />
      </div>
      <div className="space-y-3">
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-6 w-24" />
        <Skeleton className="h-6 w-20" />
        <Skeleton className="h-6 w-28" />
      </div>
    </div>
  )
}

// ─── Image Skeleton ─────────────────────────────────────────────────────────────
function ImageSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="w-full aspect-[1.91/1]" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
    </div>
  )
}

// ─── Empty State ────────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8 text-center">
      <div className="w-16 h-16 border border-border flex items-center justify-center mb-6">
        <FiFileText className="w-8 h-8 text-muted-foreground" />
      </div>
      <h3 className="font-serif text-xl font-bold tracking-tight mb-2">
        Your post preview will appear here
      </h3>
      <p className="text-muted-foreground text-sm max-w-md mb-8 leading-relaxed">
        Fill in your topic and preferences on the left, then click Generate Post to create a polished LinkedIn post powered by AI.
      </p>
      <div className="w-full max-w-sm space-y-3">
        <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-3">
          Try these topics
        </p>
        {[
          'The future of remote work in 2025',
          'Lessons learned from scaling a startup to 100 employees',
          'Why empathy is the most underrated leadership skill',
        ].map((prompt, i) => (
          <div
            key={i}
            className="border border-border p-3 text-left text-sm text-foreground hover:bg-secondary transition-colors cursor-default"
          >
            <span className="text-muted-foreground mr-2">{i + 1}.</span>
            {prompt}
          </div>
        ))}
      </div>
    </div>
  )
}

// ─── LinkedIn Mock Preview ──────────────────────────────────────────────────────
function LinkedInMockPreview({
  postContent,
  hashtags,
  imageUrl,
}: {
  postContent: string
  hashtags: string
  imageUrl: string
}) {
  return (
    <Card className="border border-border bg-card overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-primary flex items-center justify-center">
            <span className="text-primary-foreground font-serif font-bold text-lg">U</span>
          </div>
          <div>
            <p className="font-sans font-medium text-sm">Your Name</p>
            <p className="text-xs text-muted-foreground">Your headline -- 1st</p>
            <p className="text-xs text-muted-foreground">Just now</p>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-0 space-y-3">
        <div className="text-sm font-sans whitespace-pre-wrap leading-relaxed">
          {postContent}
        </div>
        {hashtags && (
          <p className="text-sm" style={{ color: 'hsl(220, 70%, 45%)' }}>
            {hashtags}
          </p>
        )}
        {imageUrl && (
          <div className="border border-border overflow-hidden -mx-6">
            <img
              src={imageUrl}
              alt="Post image"
              className="w-full object-cover aspect-[1.91/1]"
            />
          </div>
        )}
        <Separator />
        <div className="flex justify-between text-xs text-muted-foreground pt-1">
          <span>Like</span>
          <span>Comment</span>
          <span>Repost</span>
          <span>Send</span>
        </div>
      </CardContent>
    </Card>
  )
}

// ─── Agent Info ─────────────────────────────────────────────────────────────────
function AgentInfoSection({ activeAgentId }: { activeAgentId: string }) {
  const [expanded, setExpanded] = useState(false)
  const agents = [
    {
      id: CONTENT_ORCHESTRATOR_ID,
      name: 'Content Orchestrator',
      purpose: 'Coordinates trend research and post writing to produce polished LinkedIn posts',
    },
    {
      id: IMAGE_GENERATOR_ID,
      name: 'Image Generator',
      purpose: 'Creates professional images matching the post topic using DALL-E 3',
    },
  ]

  return (
    <Card className="border border-border bg-card">
      <button
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between p-4 text-left"
      >
        <div className="flex items-center gap-2">
          <FiZap className="w-4 h-4 text-muted-foreground" />
          <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
            Powered by AI Agents
          </span>
        </div>
        {expanded ? (
          <FiChevronUp className="w-4 h-4 text-muted-foreground" />
        ) : (
          <FiChevronDown className="w-4 h-4 text-muted-foreground" />
        )}
      </button>
      {expanded && (
        <div className="px-4 pb-4 space-y-3">
          <Separator />
          {agents.map((agent) => (
            <div key={agent.id} className="flex items-start gap-3 py-2">
              <div className="mt-0.5">
                <div
                  className={`w-2 h-2 ${activeAgentId === agent.id ? 'bg-green-500 animate-pulse' : 'bg-muted-foreground'}`}
                  style={{ borderRadius: '50%' }}
                />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{agent.name}</p>
                <p className="text-xs text-muted-foreground leading-relaxed">{agent.purpose}</p>
              </div>
              {activeAgentId === agent.id && (
                <Badge variant="outline" className="text-xs shrink-0">Active</Badge>
              )}
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

// ─── Main Page ──────────────────────────────────────────────────────────────────
export default function Page() {
  // Input state
  const [topic, setTopic] = useState('')
  const [tone, setTone] = useState('Professional')
  const [length, setLength] = useState('Medium')
  const [keyPoints, setKeyPoints] = useState('')

  // Post generation state
  const [isGeneratingPost, setIsGeneratingPost] = useState(false)
  const [postContent, setPostContent] = useState('')
  const [hashtags, setHashtags] = useState('')
  const [hookLine, setHookLine] = useState('')
  const [ctaLine, setCtaLine] = useState('')
  const [wordCount, setWordCount] = useState('')
  const [trendingAngles, setTrendingAngles] = useState('')
  const [keyStatistics, setKeyStatistics] = useState('')
  const [postError, setPostError] = useState('')

  // Image generation state
  const [isGeneratingImage, setIsGeneratingImage] = useState(false)
  const [generatedImageUrl, setGeneratedImageUrl] = useState('')
  const [imageDescription, setImageDescription] = useState('')
  const [imagePrompt, setImagePrompt] = useState('')
  const [styleNotes, setStyleNotes] = useState('')
  const [imageError, setImageError] = useState('')

  // UI state
  const [copied, setCopied] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [showCombinedPreview, setShowCombinedPreview] = useState(false)
  const [showSampleData, setShowSampleData] = useState(false)
  const [activeAgentId, setActiveAgentId] = useState('')
  const [showInsights, setShowInsights] = useState(false)

  const editTextareaRef = useRef<HTMLTextAreaElement>(null)

  // Sample data toggle
  useEffect(() => {
    if (showSampleData) {
      setTopic('The future of remote work in 2025')
      setTone('Thought Leadership')
      setLength('Medium')
      setKeyPoints('Include data on retention rates and employee satisfaction')
      setPostContent(SAMPLE_POST.post_content)
      setHashtags(SAMPLE_POST.hashtags)
      setHookLine(SAMPLE_POST.hook_line)
      setCtaLine(SAMPLE_POST.cta_line)
      setWordCount(SAMPLE_POST.word_count)
      setTrendingAngles(SAMPLE_POST.trending_angles)
      setKeyStatistics(SAMPLE_POST.key_statistics)
      setGeneratedImageUrl('')
      setPostError('')
      setImageError('')
    } else {
      setTopic('')
      setTone('Professional')
      setLength('Medium')
      setKeyPoints('')
      setPostContent('')
      setHashtags('')
      setHookLine('')
      setCtaLine('')
      setWordCount('')
      setTrendingAngles('')
      setKeyStatistics('')
      setGeneratedImageUrl('')
      setImageDescription('')
      setImagePrompt('')
      setStyleNotes('')
      setPostError('')
      setImageError('')
    }
  }, [showSampleData])

  // Generate Post
  const handleGeneratePost = useCallback(async () => {
    if (!topic.trim()) return
    setIsGeneratingPost(true)
    setPostError('')
    setActiveAgentId(CONTENT_ORCHESTRATOR_ID)

    const message = `Topic: ${topic}\nTone: ${tone}\nLength: ${length}${keyPoints.trim() ? `\nKey Points to Include: ${keyPoints}` : ''}`

    try {
      const result = await callAIAgent(message, CONTENT_ORCHESTRATOR_ID)
      if (result.success && result.response?.result) {
        const data = result.response.result
        setPostContent(data?.post_content ?? '')
        setHashtags(data?.hashtags ?? '')
        setHookLine(data?.hook_line ?? '')
        setCtaLine(data?.cta_line ?? '')
        setWordCount(data?.word_count ?? '')
        setTrendingAngles(data?.trending_angles ?? '')
        setKeyStatistics(data?.key_statistics ?? '')
      } else {
        setPostError(result.error || 'Failed to generate post. Please try again.')
      }
    } catch {
      setPostError('An unexpected error occurred. Please try again.')
    } finally {
      setIsGeneratingPost(false)
      setActiveAgentId('')
    }
  }, [topic, tone, length, keyPoints])

  // Generate Image
  const handleGenerateImage = useCallback(async () => {
    if (!postContent) return
    setIsGeneratingImage(true)
    setImageError('')
    setActiveAgentId(IMAGE_GENERATOR_ID)

    const message = `Generate a professional LinkedIn post image for the following topic: ${topic}. Post content summary: ${postContent.substring(0, 500)}`

    try {
      const result = await callAIAgent(message, IMAGE_GENERATOR_ID)
      if (result.success) {
        const imageUrl = result.module_outputs?.artifact_files?.[0]?.file_url
        if (imageUrl) {
          setGeneratedImageUrl(imageUrl)
        } else {
          setImageError('Image was generated but no URL was returned. Please try again.')
        }
        const data = result.response?.result
        setImageDescription(data?.image_description ?? '')
        setImagePrompt(data?.image_prompt ?? '')
        setStyleNotes(data?.style_notes ?? '')
      } else {
        setImageError(result.error || 'Failed to generate image. Please try again.')
      }
    } catch {
      setImageError('An unexpected error occurred. Please try again.')
    } finally {
      setIsGeneratingImage(false)
      setActiveAgentId('')
    }
  }, [postContent, topic])

  // Copy to clipboard
  const handleCopy = useCallback(async () => {
    if (!postContent) return
    try {
      const fullText = postContent + (hashtags ? '\n\n' + hashtags : '')
      await navigator.clipboard.writeText(fullText)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // fallback
    }
  }, [postContent, hashtags])

  // Download image
  const handleDownloadImage = useCallback(() => {
    if (!generatedImageUrl) return
    const link = document.createElement('a')
    link.href = generatedImageUrl
    link.download = 'linkedin-post-image.png'
    link.target = '_blank'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }, [generatedImageUrl])

  const tones = ['Professional', 'Casual', 'Thought Leadership', 'Storytelling']
  const lengths = ['Short', 'Medium', 'Long']
  const hasPost = postContent.length > 0

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-background text-foreground font-sans" style={{ letterSpacing: '-0.02em', lineHeight: '1.7' }}>
        {/* ─── Header ──────────────────────────────────────────────── */}
        <header className="border-b border-border bg-card">
          <div className="max-w-screen-2xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <FiEdit3 className="w-5 h-5 text-foreground" />
              <h1 className="font-serif text-xl font-bold tracking-tight">
                LinkedIn Post Generator
              </h1>
            </div>
            <div className="flex items-center gap-3">
              <Label htmlFor="sample-toggle" className="text-xs text-muted-foreground cursor-pointer select-none">
                Sample Data
              </Label>
              <Switch
                id="sample-toggle"
                checked={showSampleData}
                onCheckedChange={setShowSampleData}
              />
            </div>
          </div>
        </header>

        {/* ─── Main Content ────────────────────────────────────────── */}
        <div className="max-w-screen-2xl mx-auto">
          <div className="flex flex-col md:flex-row min-h-[calc(100vh-65px)]">
            {/* ─── Left Panel: Input ─────────────────────────────── */}
            <div className="w-full md:w-[40%] border-b md:border-b-0 md:border-r border-border">
              <ScrollArea className="h-full">
                <div className="p-6 md:p-8 space-y-8">
                  {/* Topic */}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                      Topic
                    </Label>
                    <Textarea
                      placeholder="What would you like to post about?"
                      value={topic}
                      onChange={(e) => setTopic(e.target.value)}
                      className="min-h-[120px] border border-border bg-card text-foreground placeholder:text-muted-foreground resize-none text-sm font-sans"
                    />
                  </div>

                  {/* Tone */}
                  <div className="space-y-3">
                    <Label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                      Tone
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {tones.map((t) => (
                        <button
                          key={t}
                          onClick={() => setTone(t)}
                          className={`px-4 py-2 text-sm border transition-colors ${tone === t ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:bg-secondary'}`}
                        >
                          {t}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Length */}
                  <div className="space-y-3">
                    <Label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                      Length
                    </Label>
                    <div className="flex border border-border divide-x divide-border">
                      {lengths.map((l) => (
                        <button
                          key={l}
                          onClick={() => setLength(l)}
                          className={`flex-1 py-2 text-sm transition-colors ${length === l ? 'bg-primary text-primary-foreground' : 'bg-card text-foreground hover:bg-secondary'}`}
                        >
                          {l}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Key Points */}
                  <div className="space-y-2">
                    <Label className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                      Key Points (Optional)
                    </Label>
                    <Textarea
                      placeholder="Add specific points to include (optional)"
                      value={keyPoints}
                      onChange={(e) => setKeyPoints(e.target.value)}
                      className="min-h-[80px] border border-border bg-card text-foreground placeholder:text-muted-foreground resize-none text-sm font-sans"
                    />
                  </div>

                  {/* Generate Button */}
                  <Button
                    onClick={handleGeneratePost}
                    disabled={!topic.trim() || isGeneratingPost}
                    className="w-full h-12 text-sm font-medium"
                  >
                    {isGeneratingPost ? (
                      <span className="flex items-center gap-2">
                        <FiRefreshCw className="w-4 h-4 animate-spin" />
                        Generating Post...
                      </span>
                    ) : (
                      <span className="flex items-center gap-2">
                        <FiSend className="w-4 h-4" />
                        Generate Post
                      </span>
                    )}
                  </Button>

                  {/* Agent Info */}
                  <AgentInfoSection activeAgentId={activeAgentId} />
                </div>
              </ScrollArea>
            </div>

            {/* ─── Right Panel: Preview ──────────────────────────── */}
            <div className="w-full md:w-[60%] bg-background">
              <ScrollArea className="h-full">
                <div className="p-6 md:p-8 space-y-6">
                  {/* Panel Header */}
                  <div className="flex items-center justify-between">
                    <h2 className="font-serif text-lg font-bold tracking-tight">
                      Preview
                    </h2>
                    {hasPost && (
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => setShowCombinedPreview(!showCombinedPreview)}
                          className={`flex items-center gap-1.5 px-3 py-1.5 text-xs border transition-colors ${showCombinedPreview ? 'bg-primary text-primary-foreground border-primary' : 'bg-card text-foreground border-border hover:bg-secondary'}`}
                        >
                          <FiEye className="w-3 h-3" />
                          LinkedIn Preview
                        </button>
                      </div>
                    )}
                  </div>

                  {/* Loading State */}
                  {isGeneratingPost && <PostSkeleton />}

                  {/* Error State */}
                  {postError && !isGeneratingPost && (
                    <Card className="border border-destructive bg-card">
                      <CardContent className="p-6">
                        <div className="flex items-start gap-3">
                          <FiAlertCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'hsl(0, 80%, 45%)' }} />
                          <div className="space-y-2">
                            <p className="text-sm font-medium">Failed to generate post</p>
                            <p className="text-sm text-muted-foreground">{postError}</p>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={handleGeneratePost}
                              disabled={!topic.trim()}
                              className="mt-2"
                            >
                              <FiRefreshCw className="w-3 h-3 mr-1.5" />
                              Retry
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  )}

                  {/* Empty State */}
                  {!hasPost && !isGeneratingPost && !postError && <EmptyState />}

                  {/* Combined LinkedIn Preview */}
                  {hasPost && !isGeneratingPost && showCombinedPreview && (
                    <div className="space-y-4">
                      <LinkedInMockPreview
                        postContent={postContent}
                        hashtags={hashtags}
                        imageUrl={generatedImageUrl}
                      />
                      <button
                        onClick={() => setShowCombinedPreview(false)}
                        className="text-xs text-muted-foreground hover:text-foreground transition-colors"
                      >
                        Back to editor view
                      </button>
                    </div>
                  )}

                  {/* Post Preview */}
                  {hasPost && !isGeneratingPost && !showCombinedPreview && (
                    <div className="space-y-6">
                      {/* Hook Line */}
                      {hookLine && (
                        <div className="border-l-2 pl-4" style={{ borderColor: 'hsl(0, 80%, 45%)' }}>
                          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-1">
                            Hook
                          </p>
                          <p className="font-serif font-bold text-base tracking-tight">
                            {hookLine}
                          </p>
                        </div>
                      )}

                      {/* Post Content Card */}
                      <Card className="border border-border bg-card">
                        <CardHeader className="pb-2">
                          <div className="flex items-center justify-between">
                            <CardTitle className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                              Post Content
                            </CardTitle>
                            <div className="flex items-center gap-2">
                              {wordCount && (
                                <Badge variant="outline" className="text-xs font-mono">
                                  {wordCount} words
                                </Badge>
                              )}
                              <button
                                onClick={() => {
                                  setIsEditing(!isEditing)
                                  if (!isEditing) {
                                    setTimeout(() => editTextareaRef.current?.focus(), 50)
                                  }
                                }}
                                className="flex items-center gap-1 px-2 py-1 text-xs border border-border hover:bg-secondary transition-colors"
                              >
                                <FiEdit3 className="w-3 h-3" />
                                {isEditing ? 'Done' : 'Edit'}
                              </button>
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          {isEditing ? (
                            <Textarea
                              ref={editTextareaRef}
                              value={postContent}
                              onChange={(e) => setPostContent(e.target.value)}
                              className="min-h-[300px] border border-border bg-background text-foreground resize-none text-sm font-sans leading-relaxed"
                            />
                          ) : (
                            <div className="text-sm font-sans whitespace-pre-wrap leading-relaxed">
                              {postContent}
                            </div>
                          )}
                        </CardContent>
                      </Card>

                      {/* Hashtags */}
                      {hashtags && (
                        <div className="space-y-2">
                          <div className="flex items-center gap-2">
                            <FiHash className="w-3.5 h-3.5 text-muted-foreground" />
                            <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                              Hashtags
                            </p>
                          </div>
                          <div className="flex flex-wrap gap-2">
                            {hashtags.split(/[\s,]+/).filter(Boolean).map((tag, i) => (
                              <Badge key={i} variant="secondary" className="text-xs font-sans">
                                {tag.startsWith('#') ? tag : `#${tag}`}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* CTA Line */}
                      {ctaLine && (
                        <div className="border-l-2 pl-4" style={{ borderColor: 'hsl(0, 80%, 45%)' }}>
                          <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-1">
                            Call to Action
                          </p>
                          <p className="text-sm font-medium">{ctaLine}</p>
                        </div>
                      )}

                      {/* Insights Toggle */}
                      {(trendingAngles || keyStatistics) && (
                        <Card className="border border-border bg-card">
                          <button
                            onClick={() => setShowInsights(!showInsights)}
                            className="w-full flex items-center justify-between p-4 text-left"
                          >
                            <div className="flex items-center gap-2">
                              <FiTrendingUp className="w-4 h-4 text-muted-foreground" />
                              <span className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                                Research Insights
                              </span>
                            </div>
                            {showInsights ? (
                              <FiChevronUp className="w-4 h-4 text-muted-foreground" />
                            ) : (
                              <FiChevronDown className="w-4 h-4 text-muted-foreground" />
                            )}
                          </button>
                          {showInsights && (
                            <div className="px-4 pb-4 space-y-4">
                              <Separator />
                              {trendingAngles && (
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-2">
                                    <FiTrendingUp className="w-3.5 h-3.5 text-muted-foreground" />
                                    <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                                      Trending Angles
                                    </p>
                                  </div>
                                  <div className="text-sm text-foreground leading-relaxed">
                                    {renderMarkdown(trendingAngles)}
                                  </div>
                                </div>
                              )}
                              {keyStatistics && (
                                <div className="space-y-1.5">
                                  <div className="flex items-center gap-2">
                                    <FiBarChart2 className="w-3.5 h-3.5 text-muted-foreground" />
                                    <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground">
                                      Key Statistics
                                    </p>
                                  </div>
                                  <div className="text-sm text-foreground leading-relaxed">
                                    {renderMarkdown(keyStatistics)}
                                  </div>
                                </div>
                              )}
                            </div>
                          )}
                        </Card>
                      )}

                      {/* Action Buttons */}
                      <div className="flex flex-wrap gap-3">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleCopy}
                          className="text-xs"
                        >
                          {copied ? (
                            <span className="flex items-center gap-1.5">
                              <FiCheck className="w-3.5 h-3.5" />
                              Copied!
                            </span>
                          ) : (
                            <span className="flex items-center gap-1.5">
                              <FiCopy className="w-3.5 h-3.5" />
                              Copy Text
                            </span>
                          )}
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={handleGeneratePost}
                          disabled={!topic.trim() || isGeneratingPost}
                          className="text-xs"
                        >
                          <span className="flex items-center gap-1.5">
                            <FiRefreshCw className={`w-3.5 h-3.5 ${isGeneratingPost ? 'animate-spin' : ''}`} />
                            Regenerate Post
                          </span>
                        </Button>
                      </div>

                      <Separator />

                      {/* ─── Image Section ──────────────────────────── */}
                      <div className="space-y-4">
                        <div className="flex items-center gap-2">
                          <FiImage className="w-4 h-4 text-muted-foreground" />
                          <h3 className="font-serif text-base font-bold tracking-tight">
                            Post Image
                          </h3>
                        </div>

                        {/* Image Error */}
                        {imageError && !isGeneratingImage && (
                          <Card className="border border-destructive bg-card">
                            <CardContent className="p-4">
                              <div className="flex items-start gap-3">
                                <FiAlertCircle className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'hsl(0, 80%, 45%)' }} />
                                <div className="space-y-2">
                                  <p className="text-sm font-medium">Failed to generate image</p>
                                  <p className="text-sm text-muted-foreground">{imageError}</p>
                                  <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={handleGenerateImage}
                                    className="mt-2"
                                  >
                                    <FiRefreshCw className="w-3 h-3 mr-1.5" />
                                    Retry
                                  </Button>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )}

                        {/* Image Loading */}
                        {isGeneratingImage && <ImageSkeleton />}

                        {/* Generated Image */}
                        {generatedImageUrl && !isGeneratingImage && (
                          <div className="space-y-4">
                            <Card className="border border-border bg-card overflow-hidden">
                              <div className="aspect-[1.91/1] relative bg-muted">
                                <img
                                  src={generatedImageUrl}
                                  alt={imageDescription || 'Generated LinkedIn post image'}
                                  className="w-full h-full object-cover"
                                />
                              </div>
                              {(imageDescription || styleNotes) && (
                                <CardContent className="p-4 space-y-2">
                                  {imageDescription && (
                                    <div>
                                      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-1">
                                        Description
                                      </p>
                                      <p className="text-sm text-foreground">{imageDescription}</p>
                                    </div>
                                  )}
                                  {styleNotes && (
                                    <div>
                                      <p className="text-xs font-medium uppercase tracking-widest text-muted-foreground mb-1">
                                        Style Notes
                                      </p>
                                      <p className="text-sm text-muted-foreground">{styleNotes}</p>
                                    </div>
                                  )}
                                </CardContent>
                              )}
                            </Card>
                            <div className="flex flex-wrap gap-3">
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleDownloadImage}
                                className="text-xs"
                              >
                                <span className="flex items-center gap-1.5">
                                  <FiDownload className="w-3.5 h-3.5" />
                                  Download Image
                                </span>
                              </Button>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={handleGenerateImage}
                                disabled={isGeneratingImage}
                                className="text-xs"
                              >
                                <span className="flex items-center gap-1.5">
                                  <FiRefreshCw className={`w-3.5 h-3.5 ${isGeneratingImage ? 'animate-spin' : ''}`} />
                                  Regenerate Image
                                </span>
                              </Button>
                            </div>
                          </div>
                        )}

                        {/* Generate Image Button (when no image yet) */}
                        {!generatedImageUrl && !isGeneratingImage && !imageError && (
                          <Button
                            onClick={handleGenerateImage}
                            disabled={!hasPost || isGeneratingImage}
                            className="w-full h-11 text-sm"
                          >
                            <span className="flex items-center gap-2">
                              <FiImage className="w-4 h-4" />
                              Generate Post Image
                            </span>
                          </Button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              </ScrollArea>
            </div>
          </div>
        </div>
      </div>
    </ErrorBoundary>
  )
}
