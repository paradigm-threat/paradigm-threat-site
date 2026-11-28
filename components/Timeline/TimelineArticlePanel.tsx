'use client'

import React from 'react'
import { TimelineGalleryProvider } from './TimelineGalleryProvider'
import { MarkdownCarousel } from './MarkdownCarousel'
import type { TimelineEntry } from '@/components/TimelineContext'

interface TimelineArticlePanelProps {
  events: TimelineEntry[]
  baseUrl: string
  selectedId: string | null
  onSelectEvent: (entry: TimelineEntry) => void
  ttsIsPlaying: boolean
  onPlayEvent: () => void
  highlightQuery?: string
}

export function TimelineArticlePanel({
  events,
  baseUrl,
  selectedId,
  onSelectEvent,
  ttsIsPlaying,
  onPlayEvent,
  highlightQuery = '',
}: TimelineArticlePanelProps) {
  return (
    <TimelineGalleryProvider
      events={events}
      baseUrl={baseUrl}
      selectedEventId={selectedId}
      onSelectEvent={onSelectEvent}
    >
      <MarkdownCarousel
        events={events}
        baseUrl={baseUrl}
        selectedId={selectedId}
        onSelectEvent={onSelectEvent}
        ttsIsPlaying={ttsIsPlaying}
        onPlayEvent={onPlayEvent}
        highlightQuery={highlightQuery}
      />
    </TimelineGalleryProvider>
  )
}
