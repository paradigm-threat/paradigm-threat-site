'use client'

import React, { useState, useMemo } from 'react'
import { useTimeline } from '@/components/TimelineContext'
import { EventCard } from './EventCard'
import type { TimelineEntry } from '@/components/TimelineContext'

function getYear(evt: TimelineEntry): number | null {
  const d = evt.dates?.[0]
  if (!d) return null
  return d.start ?? (d as { value?: number }).value
}

interface ListViewProps {
  onSelectEvent: (evt: TimelineEntry) => void
  selectedId?: string | null
  /** When set, only these events are listed (search filter). */
  eventsOverride?: TimelineEntry[]
}

export function ListView({ onSelectEvent, selectedId, eventsOverride }: ListViewProps) {
  const { events: allEvents } = useTimeline()
  const events = eventsOverride ?? allEvents

  const filtered = useMemo(() => {
    return [...events].sort((a, b) => {
      const ya = getYear(a)
      const yb = getYear(b)
      if (ya == null && yb == null) return 0
      if (ya == null) return 1
      if (yb == null) return -1
      return ya - yb
    })
  }, [events])

  return (
    <div className="min-w-0">
      <div className="space-y-2 pr-2">
        {filtered.length === 0 ? (
          <p className="text-sm text-slate-500 py-4">No events match this search.</p>
        ) : (
          filtered.map((evt) => (
            <EventCard key={evt.id} event={evt} onSelect={onSelectEvent} isSelected={selectedId === evt.id} />
          ))
        )}
      </div>
      <p className="mt-4 text-sm text-slate-500 flex-shrink-0">
        {filtered.length} of {allEvents.length} events
      </p>
    </div>
  )
}
