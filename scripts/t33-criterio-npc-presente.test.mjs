import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { parseGifting } from './wiki-item-ficha-utils.mjs'
import {
  collectGiftPreferencesFromGifting,
  giftGradeLabelEn,
  giftGradeTermId,
  isSkippableNpcToken,
  resolveNpcId,
} from './wiki-npc-gift-utils.mjs'
import { loadCatalog, validateSeed } from './validate-seed.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const catalogRoot = join(here, '..', 'catalog')
const catalogPath = join(catalogRoot, 'catalog.json')

const turnipWiki = `{{Infobox item
|type         = Vegetable
}}
===Gifting===
{{Gifted item
|love    =
|like    = Aaliyah; Eva; Scott
|neutral = universal
|dislike = Raj; Sam
|hate    =
}}
`

const bananaWiki = `{{Gifted item
|love    = Ben
|like    = universal
|dislike = Leah; Macy
|hate    = Connor; Nina; Walter
}}
`

const cauliflowerWiki = `{{Gifted item
|love    = Betty
|like    = universal
|neutral = Macy; Pablo
|dislike = Eva; Leah; Raj; Scott
|hate    =
}}
`

test('RF-PM-06a.1 feliz: o parser lê os NPCs nomeados do Gifting', () => {
  assert.deepEqual(parseGifting(turnipWiki).like, ['Aaliyah', 'Eva', 'Scott'])
  assert.deepEqual(parseGifting(turnipWiki).dislike, ['Raj', 'Sam'])
  assert.deepEqual(parseGifting(bananaWiki).love, ['Ben'])
  assert.deepEqual(parseGifting(bananaWiki).hate, ['Connor', 'Nina', 'Walter'])
})

test('RF-PM-06a.11 e CA-PM-06a.8 feliz: coleta só ama, gosta, não gosta e odeia', () => {
  const rows = collectGiftPreferencesFromGifting({
    gifting: parseGifting(cauliflowerWiki),
    itemId: 'cauliflower',
    wikiSourceId: 'wiki-cauliflower',
    itemIds: new Set(['cauliflower']),
  })
  assert.equal(rows.some((row) => row.npcId === 'betty' && row.grade === 'love'), true)
  assert.deepEqual(
    rows
      .filter((row) => row.grade === 'dislike')
      .map((row) => row.npcId)
      .sort(),
    ['eva', 'leah', 'raj', 'scott'],
  )
  assert.equal(rows.some((row) => row.npcId === 'macy' || row.npcId === 'pablo'), false)
  assert.equal(rows.some((row) => row.grade === 'like'), false)
  assert.equal(rows.some((row) => row.grade === 'neutral'), false)
})

test('RF-PM-06a.11 falha: token universal não vira NPC', () => {
  const rows = collectGiftPreferencesFromGifting({
    gifting: parseGifting(bananaWiki),
    itemId: 'banana',
    wikiSourceId: 'wiki-banana',
    itemIds: new Set(['banana']),
  })
  assert.equal(rows.some((row) => row.grade === 'like'), false)
  assert.equal(isSkippableNpcToken('universal'), true)
  assert.equal(resolveNpcId('universal'), null)
  assert.equal(resolveNpcId('everyone'), null)
  assert.equal(resolveNpcId('all'), null)
  assert.equal(resolveNpcId('every villager'), null)
})

test('RF-PM-06a.12 falha: item fora do catálogo não gera preferência', () => {
  const rows = collectGiftPreferencesFromGifting({
    gifting: { love: ['Ben'], like: [], dislike: [], hate: [] },
    itemId: 'item-ausente',
    wikiSourceId: 'wiki-ausente',
    itemIds: new Set(['banana']),
  })
  assert.equal(rows.length, 0)
})

test('RF-PM-06a.12 limite: gifting ausente devolve lista vazia', () => {
  assert.deepEqual(
    collectGiftPreferencesFromGifting({
      gifting: null,
      itemId: 'banana',
      wikiSourceId: 'wiki-banana',
      itemIds: new Set(['banana']),
    }),
    [],
  )
  assert.deepEqual(
    collectGiftPreferencesFromGifting({
      gifting: undefined,
      itemId: 'banana',
      wikiSourceId: 'wiki-banana',
      itemIds: new Set(['banana']),
    }),
    [],
  )
})

test('CA-PM-06a.3 limite: Cho Oyu vira cho-oyu e Lily colide para lily-npc', () => {
  assert.equal(resolveNpcId('Cho Oyu'), 'cho-oyu')
  assert.equal(resolveNpcId('Lily', new Set(['lily'])), 'lily-npc')
  assert.equal(giftGradeTermId('love'), 'gift-grade-love')
  assert.equal(giftGradeLabelEn('hate'), 'Hate')
})

test('CA-PM-06a.8 falha: grau neutro não tem termo de grau', () => {
  assert.equal(giftGradeTermId('neutral'), null)
  assert.equal(giftGradeLabelEn('neutral'), null)
})

test('CA-PM-06a.3 falha: nome vazio não inventa NPC', () => {
  assert.equal(resolveNpcId(''), null)
  assert.equal(resolveNpcId('   '), null)
  const rows = collectGiftPreferencesFromGifting({
    gifting: { love: ['', '  '], like: [], dislike: [], hate: [] },
    itemId: 'banana',
    wikiSourceId: 'wiki-banana',
    itemIds: new Set(['banana']),
  })
  assert.equal(rows.length, 0)
})

test('RF-PM-06a.12 feliz: o semente publicado valida NPC e presente', () => {
  const catalog = loadCatalog(catalogPath)
  const errors = validateSeed(catalog, catalogRoot)
  assert.deepEqual(errors, [])
  assert.equal(catalog.npcs.length > 0, true)
  assert.equal(catalog.giftPreferences.length > 0, true)
})

test('RF-PM-06a.12 falha: validateSeed recusa presente de item fora do catálogo', () => {
  const catalog = structuredClone(loadCatalog(catalogPath))
  catalog.giftPreferences.push({
    npcId: 'ben',
    itemId: 'item-fantasma',
    grade: 'love',
    sourceId: catalog.giftPreferences[0].sourceId,
  })
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(
    errors.some((error) => error.includes('item-fantasma')),
    true,
  )
})

test('CA-PM-06a.8 falha: validateSeed recusa grau inválido', () => {
  const catalog = structuredClone(loadCatalog(catalogPath))
  catalog.giftPreferences.push({
    npcId: 'ben',
    itemId: 'turnip',
    grade: 'não é grau',
    sourceId: catalog.giftPreferences[0].sourceId,
  })
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(
    errors.some((error) => error.includes('não é grau')),
    true,
  )
})
