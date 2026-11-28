'use client'

import React from 'react'
import type { TimelineEntry } from '@/components/TimelineContext'
import { formatDropdownDateParenthetical } from './utils'

interface TimelineSearchResultsProps {
  results: TimelineEntry[]
  selectedId: string | null
  query: string
  onSelect: (entry: TimelineEntry) => void
  className?: string
}

/** Compact hit list shown under the search box (embedded / non-fullscreen). */
export function TimelineSearchResults({
  results,
  selectedId,
  query,
  onSelect,
  className = '',
}: TimelineSearchResultsProps) {
  const countLabel =
    results.length === 0
      ? `No matches for “${query.trim()}”`
      : `${results.length} match${results.length === 1 ? '' : 'es'}`

  return (
    <div
      className={[
        'border-t border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
      role="listbox"
      aria-label="Timeline search results"
    >
      <p className="px-2 pt-1.5 pb-1 text-xs text-slate-500 dark:text-slate-400">{countLabel}</p>
      {results.length > 0 && (
        <ul className="max-h-40 overflow-y-auto overscroll-contain pb-1.5 space-y-0.5">
          {results.map((evt) => {
            const dateParen = formatDropdownDateParenthetical(evt)
            const selected = evt.id === selectedId
            return (
              <li key={evt.id} role="option" aria-selected={selected}>
                <button
                  type="button"
                  onClick={() => onSelect(evt)}
                  className={[
                    'w-full text-left px-2 py-1.5 text-sm rounded',
                    selected
                      ? 'bg-slate-200 dark:bg-slate-700 text-slate-900 dark:text-slate-100'
                      : 'hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-200',
                  ].join(' ')}
                >
                  {dateParen ? (
                    <span className="text-slate-500 dark:text-slate-400 font-mono text-xs mr-1.5">
                      {dateParen}
                    </span>
                  ) : null}
                  <span className="font-medium">{evt.title}</span>
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
