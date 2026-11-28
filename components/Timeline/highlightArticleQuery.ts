import { queryTermsForAndFilter } from '@/lib/searchIndexFilter'

const MARK_ATTR = 'data-pt-timeline-search-mark'

function unwrapMarks(root: HTMLElement) {
  const marks = root.querySelectorAll(`mark[${MARK_ATTR}]`)
  marks.forEach((mark) => {
    const parent = mark.parentNode
    if (!parent) return
    while (mark.firstChild) parent.insertBefore(mark.firstChild, mark)
    parent.removeChild(mark)
    parent.normalize()
  })
}

function escapeRegExp(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Trailing `Keywords: #tag …` line — still highlighted, but not the preferred scroll target. */
export function isInKeywordsFooter(mark: HTMLElement, root: HTMLElement): boolean {
  let el: HTMLElement | null = mark
  while (el && el !== root) {
    const text = (el.textContent || '').trim()
    if (/^Keywords:\s*#/i.test(text)) return true
    el = el.parentElement
  }
  return false
}

/**
 * Wrap case-insensitive occurrences of search terms in <mark> and return the
 * first in-body mark (skips the Keywords footer when a body hit exists).
 * Mutates the DOM under `root` (clear prior marks first).
 */
export function highlightArticleQuery(root: HTMLElement, query: string): HTMLElement | null {
  unwrapMarks(root)
  const clean = query.trim().toLowerCase()
  if (!clean) return null

  const terms = queryTermsForAndFilter(clean)
    .map((t) => t.replace(/^#+/, '').replace(/\*+$/, '').trim())
    .filter((t) => t.length > 0)
  if (terms.length === 0) return null

  // Prefer longest terms first so nested wraps are rarer.
  const sorted = [...terms].sort((a, b) => b.length - a.length)
  const pattern = new RegExp(`(${sorted.map(escapeRegExp).join('|')})`, 'gi')

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      const parent = node.parentElement
      if (!parent) return NodeFilter.FILTER_REJECT
      const tag = parent.tagName
      if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'MARK') return NodeFilter.FILTER_REJECT
      if (!node.nodeValue || !pattern.test(node.nodeValue)) return NodeFilter.FILTER_REJECT
      pattern.lastIndex = 0
      return NodeFilter.FILTER_ACCEPT
    },
  })

  const textNodes: Text[] = []
  let n: Node | null
  while ((n = walker.nextNode())) {
    textNodes.push(n as Text)
  }

  const allMarks: HTMLElement[] = []
  for (const textNode of textNodes) {
    const text = textNode.nodeValue || ''
    pattern.lastIndex = 0
    if (!pattern.test(text)) continue
    pattern.lastIndex = 0
    const parts = text.split(pattern)
    if (parts.length < 2) continue
    const frag = document.createDocumentFragment()
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i]!
      if (!part) continue
      const isMatch = terms.some((t) => part.toLowerCase() === t.toLowerCase())
      if (isMatch) {
        const mark = document.createElement('mark')
        mark.setAttribute(MARK_ATTR, '1')
        mark.className =
          'bg-amber-300/80 dark:bg-amber-500/50 text-inherit rounded-sm px-0.5'
        mark.textContent = part
        frag.appendChild(mark)
        allMarks.push(mark)
      } else {
        frag.appendChild(document.createTextNode(part))
      }
    }
    textNode.parentNode?.replaceChild(frag, textNode)
  }

  if (allMarks.length === 0) return null
  const bodyFirst = allMarks.find((m) => !isInKeywordsFooter(m, root))
  return bodyFirst ?? allMarks[0]!
}

/** Prefer an existing in-body mark; fall back to Keywords / any mark. */
export function firstTimelineSearchMark(root: HTMLElement): HTMLElement | null {
  const marks = Array.from(root.querySelectorAll<HTMLElement>(`mark[${MARK_ATTR}]`))
  if (marks.length === 0) return null
  return marks.find((m) => !isInKeywordsFooter(m, root)) ?? marks[0]!
}

/** True when `el`'s vertical midpoint sits in the middle band of `container`. */
export function isMarkCenteredInContainer(el: HTMLElement, container: HTMLElement): boolean {
  const elRect = el.getBoundingClientRect()
  const cRect = container.getBoundingClientRect()
  if (cRect.height < 32 || elRect.height === 0) return false
  const mid = (elRect.top + elRect.bottom) / 2
  const band = cRect.height * 0.3
  return mid >= cRect.top + band && mid <= cRect.bottom - band
}

/** Scroll `el` to the vertical center of an overflow scroll container. */
export function scrollMarkIntoContainer(
  el: HTMLElement,
  container: HTMLElement,
  behavior: ScrollBehavior = 'smooth',
) {
  const elRect = el.getBoundingClientRect()
  const cRect = container.getBoundingClientRect()
  if (cRect.height < 32) return
  const elTopInContent = elRect.top - cRect.top + container.scrollTop
  const target = elTopInContent - cRect.height / 2 + elRect.height / 2
  container.scrollTo({ top: Math.max(0, target), behavior })
}

export function clearArticleHighlights(root: HTMLElement) {
  unwrapMarks(root)
}
