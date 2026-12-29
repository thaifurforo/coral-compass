import assert from 'node:assert/strict'
import test from 'node:test'
import { ingestNpcGifts } from './ingest-npc-gifts.mjs'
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

test('resolve os dois nomes sem título para os ids canônicos', () => {
  assert.equal(resolveNpcId('Krakatoa'), resolveNpcId('King Krakatoa'))
  assert.equal(resolveNpcId('Miranjani'), resolveNpcId('Princess Miranjani'))
  assert.equal(resolveNpcId('Jovem Krakatoa'), 'jovem-krakatoa')
})

test('T-49 e T-52: une grafias, bloqueia conflito entre fichas e reingere a mesma saída', () => {
  const terms = ['Cockle', 'King Krakatoa', 'Princess Miranjani', 'Jovem Krakatoa']
    .map((nameEn) => ({ id: nameEn.toLowerCase().replaceAll(' ', '-'), nameEn }))
  const catalog = {
    manifest: {}, terms, items: [{ id: 'cockle', termId: 'cockle' }],
    npcs: terms.slice(1).map(({ id }) => ({ id, termId: id })), sources: [], fieldTraces: [],
    ingredientGroups: [], ingredientGroupMembers: [], plantingFacts: [], giftPreferences: [],
  }
  const page = (wikitext) => ({ ns: 0, revid: 1, categories: [], wikitext })
  const snapshot = {
    capturedAt: '2026-12-29',
    pages: {
      'Module:Gifted item': { ns: 828, wikitext: "local order = {'love', 'like', 'neutral', 'dislike', 'hate'}" },
      'Module:Gifted item/data': { ns: 828, wikitext: "return {'Krakatoa', 'Miranjani', 'Jovem Krakatoa'}" },
      Cockle: page('{{Infobox item}}\n{{Gifted item|love=Krakatoa; King Krakatoa; Miranjani; Jovem Krakatoa}}'),
      'Princess Miranjani': page('{{Infobox character}}\n==Gifts==\n===Dislike===\n{| class="wikitable"\n{{TableGift}}\n|-\n|icon\n|Cockle\n|}'),
    },
  }
  const first = ingestNpcGifts(catalog, snapshot, {})
  assert.deepEqual(first.output.giftPreferences.map(({ npcId, grade }) => [npcId, grade]), [
    ['jovem-krakatoa', 'love'], ['king-krakatoa', 'love'], ['princess-miranjani', undefined],
  ])
  assert.equal(first.report.conflictingPairs[0].reason, 'Conflito nominal oficial')
  assert.deepEqual(first.output.npcs, catalog.npcs)
  assert.deepEqual(ingestNpcGifts(first.output, snapshot, {}).output, first.output)
})

test('T-52: a ingestão usa os graus do jogo para Beer e Kiracha sauce sem vincular a linha Kiracha', () => {
  const items = [{ id: 'beer', termId: 'beer' }, { id: 'kiracha-sauce', termId: 'kiracha-sauce' }]
  const npcs = [{ id: 'archie', termId: 'archie' }, { id: 'king-krakatoa', termId: 'king-krakatoa' }]
  const terms = [
    { id: 'beer', nameEn: 'Beer' }, { id: 'kiracha-sauce', nameEn: 'Kiracha sauce' },
    { id: 'archie', nameEn: 'Archie' }, { id: 'king-krakatoa', nameEn: 'King Krakatoa' },
  ]
  const catalog = {
    manifest: {}, terms, items, npcs, sources: [], fieldTraces: [],
    ingredientGroups: [], ingredientGroupMembers: [], plantingFacts: [], giftPreferences: [],
  }
  const page = (wikitext) => ({ ns: 0, revid: 1, categories: [], wikitext })
  const hateRow = (icon, name, description, machine, ingredient) => page([
    '{{Infobox character}}', '==Gifts==', '===Hate===', '{| class="wikitable"', '{{TableGift}}',
    '|-', `|{{iconNew|${icon}}}`, `|${name}`, `|${description}`, `|${machine}`, `|${ingredient}`, '|}',
  ].join('\n'))
  const capture = {
    capturedAt: '2026-12-29',
    pages: {
      'Module:Gifted item': { ns: 828, wikitext: "local order = {'love', 'like', 'neutral', 'dislike', 'hate'}" },
      'Module:Gifted item/data': { ns: 828, wikitext: "return {'Archie', 'Krakatoa'}" },
      Beer: page('{{Infobox item}}\n{{Gifted item|neutral=universal}}'),
      'Kiracha sauce': page('{{Infobox item}}\n{{Gifted item|like=universal}}'),
      Archie: hateRow('97Aged Beer.png', 'Beer', 'Drink in moderation.', 'Keg', 'Wheat'),
      'King Krakatoa': hateRow('Kiracha_sauce.png', 'Kiracha', 'A spicy condiment.', 'Mason jar', 'Hot pepper'),
    },
  }
  const result = ingestNpcGifts(catalog, capture, { Beer: ['Item universally liked', 'Hated gift by Archie'] })
  assert.deepEqual(result.output.giftPreferences, [
    { npcId: 'archie', itemId: 'beer', grade: 'hate', kind: 'own', sourceId: 'gift-jogo-t52' },
    { npcId: 'king-krakatoa', itemId: 'kiracha-sauce', grade: 'like', kind: 'own', sourceId: 'gift-jogo-t52' },
  ])
  assert.equal(result.pairs.find((pair) => pair.npcId === 'king-krakatoa' && pair.itemId === 'beer').grade, 'like')
  assert.equal(result.output.items.some(({ id }) => id === 'aged-beer'), false)
  assert.deepEqual(result.report.ambiguousRows.map(({ label }) => label), ['Beer'])
  assert.deepEqual(result.report.unlinkedRows.map(({ label }) => label), ['Kiracha'])
  assert.deepEqual(result.report.conflictingPairs, [])
  assert.deepEqual(ingestNpcGifts(result.output, capture, { Beer: ['Item universally liked', 'Hated gift by Archie'] }).output, result.output)
})

test('T-67: reingestão preserva versão e notas do manifesto do catálogo', () => {
  const terms = [
    { id: 'cockle', nameEn: 'Cockle' },
    { id: 'archie', nameEn: 'Archie' },
  ]
  const catalog = {
    manifest: { catalogVersion: 'mvp-0.9.0', generatedAt: '2026-12-29', notes: 'Notas atuais da T-52 e da T-67.' },
    terms, items: [{ id: 'cockle', termId: 'cockle' }], npcs: [{ id: 'archie', termId: 'archie' }],
    sources: [], fieldTraces: [], ingredientGroups: [], ingredientGroupMembers: [], plantingFacts: [], giftPreferences: [],
  }
  const page = (wikitext) => ({ ns: 0, revid: 1, categories: [], wikitext })
  const snapshot = {
    capturedAt: '2026-12-30',
    pages: {
      'Module:Gifted item': { ns: 828, wikitext: "local order = {'love', 'like', 'neutral', 'dislike', 'hate'}" },
      'Module:Gifted item/data': { ns: 828, wikitext: "return {'Archie'}" },
      Cockle: page('{{Infobox item}}\n{{Gifted item|love=Archie}}'),
    },
  }
  const { manifest } = ingestNpcGifts(catalog, snapshot, {}).output
  assert.deepEqual(manifest, {
    catalogVersion: 'mvp-0.9.0',
    generatedAt: '2026-12-30',
    notes: 'Notas atuais da T-52 e da T-67.',
  })
})
