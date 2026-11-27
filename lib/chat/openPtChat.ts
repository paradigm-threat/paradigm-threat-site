import { ensureClevertreeAssets } from '@/components/ClevertreeChat/ClevertreeAssets'
import { getPtTopicsIndex, topicIdFromSlug } from '@/lib/chat/topicIndex'

export type OpenPtChatOpts = {
  topicId?: number
  topicSlug?: string
  title?: string
}

/** Open the shared Clevertree fullscreen dock (or extension side panel) on #pt. */
export async function openPtChat (opts: OpenPtChatOpts = {}): Promise<void> {
  await ensureClevertreeAssets()
  const index = getPtTopicsIndex()
  const topicId =
    opts.topicId != null
      ? opts.topicId
      : topicIdFromSlug(opts.topicSlug, index)
  const launcher = window.ClevertreeChatLauncher
  if (!launcher) throw new Error('ClevertreeChatLauncher missing')
  launcher.open({
    channel: '#pt',
    title: opts.title || 'Paradigm Threat',
    topicId,
    topics: index.topics,
    siteOrigin: window.location.origin,
    apiBase: 'https://api.clevertree.chat',
    dock: 'fullscreen',
    noFab: true,
  })
}

export async function closePtChat (): Promise<void> {
  await ensureClevertreeAssets()
  window.ClevertreeChatLauncher?.close()
}

export async function togglePtChat (opts: OpenPtChatOpts = {}): Promise<void> {
  await ensureClevertreeAssets()
  const launcher = window.ClevertreeChatLauncher
  if (!launcher) return
  if (launcher.isOpen && launcher.isOpen()) {
    launcher.close()
    return
  }
  await openPtChat(opts)
}
