'use client'

/**
 * Markdown `<ChatRoom channel="…" />` → open shared Clevertree dock (#pt + [[t:N]]).
 * No in-article scrolled LiveChat — overlay Chat button owns the room.
 */
import React from 'react'
import { meshChannelFromChatRoom } from '@/lib/chat/chatMeshChannel'
import { topicIdFromChatRoomChannel } from '@/lib/chat/topicIndex'
import { openPtChat } from '@/lib/chat/openPtChat'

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
  const topicId = topicIdFromChatRoomChannel(channel)
  const label = title?.trim() || `Open chat · ${topicSlug}`

  return (
    <p className={className || 'pt-chatroom-open'} data-pt-chatroom="1" data-topic={topicSlug} data-topic-id={topicId}>
      <button
        type="button"
        className="pt-chat-open-btn"
        data-clevertree-chat-open="1"
        data-channel="#pt"
        data-topic-slug={topicSlug}
        data-topic-id={String(topicId)}
        onClick={() => {
          void openPtChat({ topicId, topicSlug, title: label })
        }}
      >
        {label}
      </button>
      <span className="pt-chat-open-meta"> · #pt · topic {topicSlug}</span>
    </p>
  )
}
