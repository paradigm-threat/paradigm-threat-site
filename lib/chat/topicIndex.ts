import { meshChannelFromChatRoom } from '@/lib/chat/chatMeshChannel'
import ptTopics from '@/lib/chat/ptTopics.json'

export type PtTopic = {
  id: number
  slug: string
  title: string
  href: string
}

export type PtTopicsIndex = {
  schema: string
  irc_channel: string
  topics: PtTopic[]
}

export function getPtTopicsIndex (): PtTopicsIndex {
  return ptTopics as PtTopicsIndex
}

/** Map ChatRoom / legacy channel slug → topic id. Unknown → 0 (general). Never uses page path. */
export function topicIdFromSlug (slug?: string, index: PtTopicsIndex = getPtTopicsIndex()): number {
  const key = meshChannelFromChatRoom(slug)
  const hit = index.topics.find((t) => t.slug === key)
  return hit ? hit.id : 0
}

export function topicIdFromChatRoomChannel (channel?: string): number {
  return topicIdFromSlug(channel)
}
