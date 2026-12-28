import assert from 'node:assert/strict'
import test from 'node:test'
import {
  collectGiftPreferencesFromGifting,
  giftGradeTermId,
  isSkippableNpcToken,
  resolveNpcId,
} from './wiki-npc-gift-utils.mjs'

test('ignora universal e grau neutro na coleta', () => {
  const itemIds = new Set(['banana'])
  const gifting = {
    love: ['Ben'],
    like: ['universal'],
    neutral: ['Pablo', 'Scott'],
    dislike: ['Leah', 'Macy'],
    hate: [],
  }
  const rows = collectGiftPreferencesFromGifting({
    gifting,
    itemId: 'banana',
    wikiSourceId: 'wiki-banana',
    itemIds,
  })
  assert.deepEqual(rows.find((row) => row.grade === 'love'), {
    npcId: 'ben',
    npcNameEn: 'Ben',
    itemId: 'banana',
    grade: 'love',
    sourceId: 'wiki-banana',
  })
  assert.deepEqual(
    rows
      .filter((row) => row.grade === 'dislike')
      .map((row) => row.npcId)
      .sort(),
    ['leah', 'macy'],
  )
  assert.equal(rows.some((row) => row.npcId === 'pablo'), false)
  assert.equal(rows.some((row) => row.grade === 'like'), false)
})

test('resolve id de NPC com espaço', () => {
  assert.equal(resolveNpcId('Cho Oyu'), 'cho-oyu')
  assert.equal(isSkippableNpcToken('universal'), true)
  assert.equal(giftGradeTermId('love'), 'gift-grade-love')
})

test('não publica item fora do catálogo', () => {
  const rows = collectGiftPreferencesFromGifting({
    gifting: { love: ['Ben'], like: [], dislike: [], hate: [] },
    itemId: 'missing-item',
    wikiSourceId: 'wiki-missing',
    itemIds: new Set(['banana']),
  })
  assert.equal(rows.length, 0)
})