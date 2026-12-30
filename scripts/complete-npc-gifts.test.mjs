import assert from 'node:assert/strict'
import test from 'node:test'
import * as completion from './complete-npc-gifts.mjs'
import { ingestNpcGifts } from './ingest-npc-gifts.mjs'

const { giftCoverage, addGiftItems, rowCause } = completion

const museumScoring = `==Town Rank Points & Scoring==
{| class="artisan-table"
!Activity
!Amount
!Pointsper Activity
|-
|Museum - Artifacts
|1
|3
|-
| Museum - Fossil
|1
|3
|-
| Museum - Gem
|1
|3
|-
|Museum - Fish
|1
|3
|-
|Museum - Insect
|1
|3
|-
|Museum - Ocean Critters
|1
|3
|}`
const museumPage = { ns: 0, revid: 10673, wikitext: museumScoring }
const museumLists = {
  artifacts: 'Red Mask', fossils: 'Mammoth claw', gems: 'Diamond',
  fish: 'Shrimp', insects: 'Polyphemus Moth', critters: 'Blue Lobster',
}
const museumList = (name) => ({ count: 1, rows: [{ name: museumLists[name] }] })

test('usa as seis listas de doação e recusa fontes oficiais incompletas ou malformadas', () => {
  const snapshot = { pages: { 'Museum Donation': museumPage } }
  assert.deepEqual([...completion.museumDonationItems(snapshot, museumList)].sort(), [
    'blue-lobster', 'diamond', 'mammoth-claw', 'polyphemus-moth', 'red-mask', 'shrimp',
  ])
  assert.throws(() => completion.museumDonationItems({ pages: {} }, museumList), /Museum Donation/)
  const incomplete = { ns: 0, wikitext: museumScoring.replace('Museum - Fish', 'Museum - All Fish Donated') }
  assert.throws(() => completion.museumDonationItems({ pages: { 'Museum Donation': incomplete } }, museumList), /Museum Donation/)
  for (const broken of [undefined, { count: 1, rows: [] }, { count: 1, rows: [{ name: '' }] }]) {
    assert.throws(() => completion.museumDonationItems(snapshot, (name) => name === 'fish' ? broken : museumList(name)), /fish/)
  }
})

test('limita a confirmação histórica de Archie às linhas efetivamente conferidas', () => {
  for (const label of ['Dinosaur bones', 'Kombucha']) {
    assert.doesNotMatch(rowCause({ npcId: 'archie', label }), /#194/)
  }
  for (const label of ['Coconut', 'Beer']) {
    assert.match(rowCause({ npcId: 'archie', label }), /#194/)
  }
})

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
  const museumItems = new Set(['shrimp'])
  const output = addGiftItems(catalog, wiki, locres, museumItems, entries)
  assert.equal(output.items[0].museumDonatable, false)
  assert.equal(addGiftItems(catalog, wiki, locres, new Set(['feather']), entries).items[0].museumDonatable, true)
  assert.equal(output.items[0].hasQuality, true)
  assert.equal(output.terms[0].namePtBr, null)
  assert.deepEqual(output.icons, [{ termId: 'feather', iconStatus: 'missing' }])
  assert.equal(output.itemPrices[0].amount, 1085)
  assert.equal(output.sources[0].revision, 22322)
  assert.deepEqual(addGiftItems(output, wiki, locres, museumItems, entries), output)
  assert.throws(() => addGiftItems(catalog, wiki, [], museumItems, entries), /identidade/i)
})

test('registra na cobertura Coconut oil com a fonte oficial de Sunny e Wild seeds pelo inventário', () => {
  const catalog = {
    manifest: {}, items: [{ id: 'canola-oil', termId: 'canola-oil' }],
    terms: [{ id: 'canola-oil', nameEn: 'Canola oil' }, ...['Sunny', 'Macy'].map((nameEn) => ({ id: nameEn.toLowerCase(), nameEn }))],
    npcs: ['sunny', 'macy'].map((id) => ({ id, termId: id })),
    sources: [], plantingFacts: [], itemTypeMembers: [], ingredientGroups: [{ id: 'any-oil' }],
    ingredientGroupMembers: [{ groupId: 'any-oil', itemId: 'canola-oil' }], fieldTraces: [], giftPreferences: [],
  }
  const page = (revid, wikitext) => ({ ns: 0, revid, categories: [], wikitext })
  const wiki = { capturedAt: '2026-12-29', pages: {
    'Module:Gifted item': { ns: 828, wikitext: "local order = {'hate'}" },
    'Module:Gifted item/data': { ns: 828, wikitext: "return {'Sunny', 'Macy'}" },
    Sunny: page(26223, '{{Infobox character}}\n==Gifts==\n===Dislike===\n{|\n{{TableGift}}\n|-\n|{{iconNew|794Any-oil.png}}\n|Oil (made from coconut/canola)\n|}'),
    'Wild seeds': page(27096, '{{Gifted item|hate=universal}}'),
  } }
  const locres = [['41432', 'Coconut oil'], ['21049', 'Wild seeds'], ['41354', 'Fermented buffalo cheese']].map(([key, en]) => ({
    ns: 'DT_InventoryItems', key: `item_${key}_name`, en,
  }))
  const result = ingestNpcGifts(catalog, wiki, {})
  const coverage = completion.analyze(result.output, wiki, {}, locres, 'ID\n', result)
  const missing = (title) => coverage.missing.filter(([name]) => name === title)
  assert.deepEqual(missing('Coconut oil').map((row) => row.slice(2, 5)), [
    ['dislike', 'nome no inventário', 'NPC · oficial: Sunny (rev. 26223): sunny'],
  ])
  assert.deepEqual(missing('Wild seeds').map((row) => row.slice(2, 5)), [
    ['hate', 'nome no inventário', 'geral · oficial: Wild seeds (rev. 27096)'],
  ])
  assert.equal(result.pairs.find(({ npcId }) => npcId === 'sunny').grade, 'dislike')
  assert.throws(() => completion.analyze(result.output, wiki, {}, locres.slice(1), 'ID\n', result), /Coconut oil/)
})
