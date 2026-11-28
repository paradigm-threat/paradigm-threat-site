'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import type { TimelineEntry } from '@/components/TimelineContext'
import {
  queryTermsForAndFilter,
  searchTermMatchesHaystack,
} from '@/lib/searchIndexFilter'

const DEBOUNCE_MS = 150

function normalizeQueryToken(term: string): string {
  // Strip leading # and trailing FTS-style * so `#613*` / `613*` match keyword `613`.
  return term.replace(/^#+/, '').replace(/\*+$/, '').trim().toLowerCase()
}

/** Title + keywords (+ id / path) haystack — same fields as eventRowsToIndexedEntries. */
export function timelineEntryHaystack(entry: TimelineEntry): string {
  const kws = Array.isArray(entry.keywords)
    ? entry.keywords.map(String).filter(Boolean).join(' ')
    : ''
  return [entry.id, entry.title, entry.md_path, kws].filter(Boolean).join(' ')
}

export function timelineEntryMatchesQuery(entry: TimelineEntry, query: string): boolean {
  const clean = query.trim().toLowerCase()
  if (!clean) return true
  const terms = queryTermsForAndFilter(clean)
    .map(normalizeQueryToken)
    .filter(Boolean)
  if (terms.length === 0) return true
  const haystack = timelineEntryHaystack(entry).toLowerCase()
  return terms.every((t) => searchTermMatchesHaystack(t, haystack))
}

/** Keep a node if it matches or any descendant matches; prune non-matching branches. */
export function filterTimelineTree(
  nodes: TimelineEntry[],
  query: string,
): TimelineEntry[] {
  const clean = query.trim()
  if (!clean) return nodes
  const out: TimelineEntry[] = []
  for (const node of nodes) {
    const kids = filterTimelineTree(node.children || [], query)
    const selfHit = timelineEntryMatchesQuery(node, query)
    if (selfHit || kids.length > 0) {
      out.push({ ...node, children: kids })
    }
  }
  return out
}

export function collectMatchIds(nodes: TimelineEntry[], query: string, into = new Set<string>()): Set<string> {
  for (const node of nodes) {
    if (timelineEntryMatchesQuery(node, query)) into.add(node.id)
    collectMatchIds(node.children || [], query, into)
  }
  return into
}

/** Ancestor ids that must stay expanded so match leaves are visible. */
export function collectExpandIdsForMatches(
  nodes: TimelineEntry[],
  matchIds: Set<string>,
  path: string[] = [],
  into = new Set<string>(),
): Set<string> {
  for (const node of nodes) {
    const nextPath = [...path, node.id]
    const kids = node.children || []
    if (kids.length) {
      collectExpandIdsForMatches(kids, matchIds, nextPath, into)
      const childHit = kids.some(function visit(n): boolean {
        if (matchIds.has(n.id)) return true
        return (n.children || []).some(visit)
      })
      if (childHit || matchIds.has(node.id)) {
        for (const id of path) into.add(id)
        into.add(node.id)
      }
    } else if (matchIds.has(node.id)) {
      for (const id of path) into.add(id)
    }
  }
  return into
}

export function useTimelineBookSearch(entries: TimelineEntry[], events: TimelineEntry[]) {
  const [query, setQuery] = useState('')
  const [activeQuery, setActiveQuery] = useState('')

  useEffect(() => {
    const t = window.setTimeout(() => setActiveQuery(query), DEBOUNCE_MS)
    return () => window.clearTimeout(t)
  }, [query])

  const searching = activeQuery.trim().length > 0

  const matchIds = useMemo(() => {
    if (!searching) return new Set<string>()
    return collectMatchIds(entries, activeQuery)
  }, [entries, activeQuery, searching])

  const filteredEntries = useMemo(() => {
    if (!searching) return entries
    return filterTimelineTree(entries, activeQuery)
  }, [entries, activeQuery, searching])

  const filteredEvents = useMemo(() => {
    if (!searching) return events
    return events.filter((e) => matchIds.has(e.id))
  }, [events, matchIds, searching])

  const expandIds = useMemo(() => {
    if (!searching) return new Set<string>()
    return collectExpandIdsForMatches(filteredEntries, matchIds)
  }, [filteredEntries, matchIds, searching])

  const onQueryChange = useCallback((next: string) => {
    setQuery(next)
  }, [])

  return {
    query,
    setQuery: onQueryChange,
    activeQuery,
    searching,
    matchIds,
    filteredEntries,
    filteredEvents,
    expandIds,
  }
}
