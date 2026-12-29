import assert from 'node:assert/strict'
import test from 'node:test'
import { giftCoverage, addGiftItems } from './complete-npc-gifts.mjs'

test('fecha por identidade, tipo e grau, somando um grau por item mesmo com vários NPCs', () => {
  const items = [
    { id: 'milk', published: true, types: ['animal-product', 'consumable'] },
    { id: 'seeds', published: false, types: ['seed'] },
    { id: 'neutral', published: true, types: [] },
    { id: 'unknown', published: false, types: [] },
    { id: 'test-page', published: false, types: ['fish'], discarded: true },
  ]
  const pairs = [
    { itemId: 'milk', npcId: 'a', grade: 'like', kind: 'general' },
    { itemId: 'milk', npcId: 'b', grade: 'like', kind: 'general' },
    { itemId: 'milk', npcId: 'c', grade: 'like', kind: 'own' },
    { itemId: 'milk', npcId: 'd', grade: 'hate', kind: 'own' },
    { itemId: 'seed-alias', npcId: 'a', grade: 'hate', kind: 'general' },
    { itemId: 'neutral', npcId: 'a', grade: 'neutral', kind: 'general' },
    { itemId: 'unknown', npcId: 'a', grade: null },
    { itemId: 'test-page', npcId: 'a', grade: 'hate' },
  ]
  const { totals, byType, byItem } = giftCoverage(items, pairs, new Map([['seed-alias', 'seeds']]))
  assert.deepEqual(totals.items, { capture: 4, published: 2, missing: 2 })
  assert.deepEqual(totals.like, { capture: 1, published: 1, missing: 0 })
  assert.deepEqual(totals.hate, { capture: 2, published: 1, missing: 1 })
  assert.deepEqual(totals.neutral, { capture: 1, published: 1, missing: 0 })
  assert.deepEqual(totals.unknown, { capture: 1, published: 0, missing: 1 })
  assert.equal(byType['animal-product'].like.capture, 1)
  assert.equal(byType.consumable.like.capture, 1)
  assert.equal(byType.fish, undefined)
  assert.equal(byItem.get('milk').get('like').length, 3)
})

test('ingere item confirmado, deixa nome localizado pendente e não duplica reexecuções', () => {
  const entries = [
    { title: 'Feather', page: 'Feather', itemKey: '32004', infobox: true, type: 'animal-product' },
  ]
  const catalog = { items: [], terms: [], sources: [], itemPrices: [], itemTypeMembers: [], ingredientGroupMembers: [], fieldTraces: [], icons: [] }
  const wiki = { capturedAt: '2026-12-29', pages: {
    Feather: { ns: 0, revid: 22322, categories: [], wikitext: '{{Infobox item\n|type=Animal product\n|diff_quality=1\n|sell=1085\n}}' },
  } }
  const locres = [
    { ns: 'DT_InventoryItems', key: 'item_32004_name', en: 'Feather', pt: 'Pena' },
    { ns: 'DT_InventoryItems', key: 'item_32004-a_name', en: 'Feather', pt: 'Pena' },
  ]
  const output = addGiftItems(catalog, wiki, locres, entries)
  assert.equal(output.items[0].hasQuality, true)
  assert.equal(output.terms[0].namePtBr, null)
  assert.deepEqual(output.icons, [{ termId: 'feather', iconStatus: 'missing' }])
  assert.equal(output.itemPrices[0].amount, 1085)
  assert.equal(output.sources[0].revision, 22322)
  assert.deepEqual(addGiftItems(output, wiki, locres, entries), output)
  assert.throws(() => addGiftItems(catalog, wiki, [], entries), /identidade/i)
})
