/**
 * Legacy ChatRoom channel slug → topic index lookup key (not a separate IRC channel).
 * All PT chat joins #pt; topic identity is [[t:N]] from chat/topics.json.
 */
export function meshChannelFromChatRoom (raw?: string): string {
  let s = String(raw || '')
    .trim()
    .toLowerCase()
    .replace(/^#/, '')
    .replace(/\//g, '-')
    .replace(/[^a-z0-9_\-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48)
  if (!s || s === 'general' || s === 'pt' || s === 'pt-general') return 'general'
  if (s.startsWith('pt-')) {
    const rest = s.slice(3).replace(/-+/g, '-').replace(/^-|-$/g, '')
    return rest || 'general'
  }
  return s
}

/** IRC channel is always #pt for Paradigm Threat. */
export function ircChannelForPt (): string {
  return 'pt'
}
