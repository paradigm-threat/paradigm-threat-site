'use client'

import React from 'react'

interface TimelineSearchInputProps {
  value: string
  onChange: (value: string) => void
  /** Compact mobile control */
  compact?: boolean
  className?: string
}

export function TimelineSearchInput({
  value,
  onChange,
  compact = false,
  className = '',
}: TimelineSearchInputProps) {
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder="Search timeline…"
      aria-label="Search timeline"
      autoComplete="off"
      spellCheck={false}
      className={[
        'rounded border border-slate-300 dark:border-slate-600 bg-white dark:bg-slate-900',
        'text-slate-900 dark:text-slate-100 placeholder:text-slate-400',
        compact ? 'px-2 py-1.5 text-sm min-w-[8rem] flex-1' : 'px-2 py-1.5 text-sm min-w-[10rem] max-w-[16rem]',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    />
  )
}
