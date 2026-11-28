/**
 * Regression: timeline book search filters title + Keywords hashtags.
 * Run: pnpm test:unit
 */
import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import type { TimelineEntry } from '../../TimelineContext.tsx'
import {
  applyTimelineSearchToSearch,
  filterTimelineTree,
  readTimelineSearchFromSearch,
  timelineEntryMatchesQuery,
} from './useTimelineBookSearch.ts'

function entry(
  partial: Partial<TimelineEntry> & Pick<TimelineEntry, 'id' | 'title'>,
): TimelineEntry {
  return {
    md_path: `${partial.id}.md`,
    dates: [],
    children: [],
    ...partial,
  }
}

describe('timelineEntryMatchesQuery', () => {
  it('matches keywords without requiring #', () => {
    const e = entry({
      id: 'evt-1',
      title: 'Secret war',
      keywords: ['SecretWar', 'Mars'],
    })
    assert.equal(timelineEntryMatchesQuery(e, 'SecretWar'), true)
    assert.equal(timelineEntryMatchesQuery(e, '#SecretWar'), true)
    assert.equal(timelineEntryMatchesQuery(e, 'Mars'), true)
    assert.equal(timelineEntryMatchesQuery(e, 'Venus'), false)
  })

  it('matches 613 / #613* against keyword 613', () => {
    const e = entry({
      id: 'evt-earth-leaves-last-absu-layer',
      title: 'Earth leaves last Absu layer',
      keywords: ['613', 'mitzvot', 'commandments'],
    })
    assert.equal(timelineEntryMatchesQuery(e, '613'), true)
    assert.equal(timelineEntryMatchesQuery(e, '#613'), true)
    assert.equal(timelineEntryMatchesQuery(e, '613*'), true)
    assert.equal(timelineEntryMatchesQuery(e, '#613*'), true)
    assert.equal(timelineEntryMatchesQuery(e, 'mitzvot'), true)
  })

  it('does not match 1613 Romanov titles when searching 613', () => {
    const e = entry({
      id: 'evt-1613-ce-romanovs-zakharyin-yurievs-dynasty-takes-the-throne',
      title: '1613 CE Romanovs-Zakharyin-Yurievs Dynasty takes the throne',
      keywords: ['1613', 'romanovs'],
    })
    assert.equal(timelineEntryMatchesQuery(e, '613'), false)
    assert.equal(timelineEntryMatchesQuery(e, '1613'), true)
  })

  it('AND-filters multiple terms', () => {
    const e = entry({
      id: 'evt-2',
      title: 'Boston',
      keywords: ['SecretWar', 'Mars'],
    })
    assert.equal(timelineEntryMatchesQuery(e, 'SecretWar Mars'), true)
    assert.equal(timelineEntryMatchesQuery(e, 'SecretWar Venus'), false)
  })
})

describe('timeline search URL helpers', () => {
  it('reads and writes ?q= while preserving other params', () => {
    assert.equal(readTimelineSearchFromSearch('?fullscreen=1&q=613'), '613')
    assert.equal(
      applyTimelineSearchToSearch('?fullscreen=1&view=list', '613*'),
      '?fullscreen=1&view=list&q=613*',
    )
    assert.equal(applyTimelineSearchToSearch('?fullscreen=1&q=613', ''), '?fullscreen=1')
  })
})

describe('filterTimelineTree', () => {
  it('keeps ancestors of matching leaves', () => {
    const tree = [
      entry({
        id: 'ch-1',
        title: 'Chapter',
        children: [
          entry({
            id: 'evt-leaf',
            title: 'Leaf',
            keywords: ['Atlantis'],
          }),
          entry({
            id: 'evt-other',
            title: 'Other',
            keywords: ['Rome'],
          }),
        ],
      }),
      entry({
        id: 'ch-2',
        title: 'Unrelated',
        keywords: ['Egypt'],
      }),
    ]
    const filtered = filterTimelineTree(tree, 'Atlantis')
    assert.deepEqual(
      filtered.map((e) => e.id),
      ['ch-1'],
    )
    assert.deepEqual(
      filtered[0]!.children.map((c) => c.id),
      ['evt-leaf'],
    )
  })
})
