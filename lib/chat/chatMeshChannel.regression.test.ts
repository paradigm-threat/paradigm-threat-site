import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { ircChannelForPt, meshChannelFromChatRoom } from './chatMeshChannel.ts'

describe('meshChannelFromChatRoom', () => {
  it('maps legacy topics to slug keys (IRC stays #pt)', () => {
    assert.equal(meshChannelFromChatRoom('nukes'), 'nukes')
    assert.equal(meshChannelFromChatRoom('general'), 'general')
    assert.equal(meshChannelFromChatRoom(''), 'general')
    assert.equal(meshChannelFromChatRoom('governance/usury'), 'governance-usury')
    assert.equal(meshChannelFromChatRoom('pt-nukes'), 'nukes')
    assert.equal(meshChannelFromChatRoom('#hollow-earth'), 'hollow-earth')
    assert.equal(ircChannelForPt(), 'pt')
  })
})
