'use client'

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react'
import type { TimelineEntry } from '@/components/TimelineContext'
import {
  queryTermsForAndFilter,
  searchTermMatchesHaystack,
} from '@/lib/searchIndexFilter'

const DEBOUNCE_MS = 150

/** Timeline book-search query string key (`?q=`), same param name as site /search. */
export const TIMELINE_SEARCH_PARAM = 'q'

const searchListeners = new Set<() => void>()

function emitTimelineSearchChange() {
  for (const listener of searchListeners) listener()
}

function subscribeTimelineSearch(onStoreChange: () => void) {
  searchListeners.add(onStoreChange)
  window.addEventListener('popstate', onStoreChange)
  return () => {
    searchListeners.delete(onStoreChange)
    window.removeEventListener('popstate', onStoreChange)
  }
}

function normalizeQueryToken(term: string): string {
  // Strip leading # and trailing FTS-style * so `#613*` / `613*` match keyword `613`.
  return term.replace(/^#+/, '').replace(/\*+$/, '').trim().toLowerCase()
}

export function readTimelineSearchFromSearch(search: string): string {
  return new URLSearchParams(search.startsWith('?') ? search.slice(1) : search).get(
    TIMELINE_SEARCH_PARAM,
  ) ?? ''
}

/** Merge search text into an existing `location.search` (preserves fullscreen/view/…). */
export function applyTimelineSearchToSearch(search: string, query: string): string {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  const next = query.trim()
  if (!next) params.delete(TIMELINE_SEARCH_PARAM)
  else params.set(TIMELINE_SEARCH_PARAM, query)
  const q = params.toString()
  return q ? `?${q}` : ''
}

function readTimelineSearchFromLocation(): string {
  if (typeof window === 'undefined') return ''
  return readTimelineSearchFromSearch(window.location.search)
}

function syncTimelineSearchUrl(query: string) {
  if (typeof window === 'undefined') return
  const nextSearch = applyTimelineSearchToSearch(window.location.search, query)
  const next = window.location.pathname + nextSearch
  const current = window.location.pathname + window.location.search
  if (current === next) {
    emitTimelineSearchChange()
    return
  }
  window.history.replaceState(null, '', next)
  emitTimelineSearchChange()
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
  // External URL store: SSR/hydration snapshot is ''; client then reads ?q= without an effect.
  const urlQuery = useSyncExternalStore(
    subscribeTimelineSearch,
    readTimelineSearchFromLocation,
    () => '',
  )
  /** Local draft while typing; null means follow the URL. */
  const [draft, setDraft] = useState<string | null>(null)
  const query = draft !== null ? draft : urlQuery
  // Filter lags to the URL (updated after debounce) so refresh/share stay in sync.
  const activeQuery = urlQuery

  useEffect(() => {
    if (draft === null) return
    const t = window.setTimeout(() => {
      syncTimelineSearchUrl(draft)
      setDraft(null)
    }, DEBOUNCE_MS)
    return () => window.clearTimeout(t)
  }, [draft])

  useEffect(() => {
    const onPop = () => setDraft(null)
    window.addEventListener('popstate', onPop)
    return () => window.removeEventListener('popstate', onPop)
  }, [])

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
    setDraft(next)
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
