import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { topicIdFromSlug, topicIdFromChatRoomChannel } from './topicIndex.ts'

describe('topicIndex', () => {
  it('maps known ChatRoom slugs to index ids', () => {
    assert.equal(topicIdFromSlug('nukes'), 1)
    assert.equal(topicIdFromChatRoomChannel('cosmos/mars'), 4)
    assert.equal(topicIdFromChatRoomChannel('governance/usury'), 10)
    assert.equal(topicIdFromSlug('general'), 0)
    assert.equal(topicIdFromSlug('pt-general'), 0)
  })

  it('unknown slug → general (0); never invents from page path', () => {
    assert.equal(topicIdFromSlug('science/nukes/page.md'), 0)
    assert.equal(topicIdFromSlug('totally-unknown'), 0)
  })
})
