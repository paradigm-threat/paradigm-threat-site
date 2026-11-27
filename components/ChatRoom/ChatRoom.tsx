'use client'

/**
 * Markdown `<ChatRoom channel="…" />` → open PT chat (#pt + topic slug).
 * No in-article scrolled LiveChat — header/corner launcher owns the room.
 */
import React from 'react'
import { meshChannelFromChatRoom } from '@/lib/chat/chatMeshChannel'
import { chatSiteHref } from '@/lib/siteChromeNav'

export { meshChannelFromChatRoom }

interface ChatRoomProps {
  channel?: string
  title?: string
  className?: string
  mode?: string
}

export default function ChatRoom ({
  channel,
  title,
  className,
}: ChatRoomProps) {
  const topicSlug = meshChannelFromChatRoom(channel)
  const href = chatSiteHref(
    `/chat?c=pt&topic=${encodeURIComponent(topicSlug)}`,
  )
  const label = title?.trim() || `Open chat · ${topicSlug}`

  return (
    <p className={className || 'pt-chatroom-open'} data-pt-chatroom="1" data-topic={topicSlug}>
      <a
        className="pt-chat-open-btn"
        href={href}
        data-clevertree-chat-open="1"
        data-channel="#pt"
        data-topic-slug={topicSlug}
      >
        {label}
      </a>
      <span className="pt-chat-open-meta"> · #pt · topic {topicSlug}</span>
    </p>
  )
}
