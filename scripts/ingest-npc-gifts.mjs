import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyGamePtBr, restorePublishedPtBr, summarizePtBr } from './map-game-ptbr.mjs'
import { canonicalItemWikiRows } from './item-wiki-title-overrides.mjs'
import {
  collectGiftPreferencesFromGifting,
  giftGradeLabelEn,
  giftGradeTermId,
  GIFT_GRADES,
  resolveItemWikiTitle,
  resolveNpcName,
  wikiSourceIdForItem,
} from './wiki-npc-gift-utils.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const catalogPath = join(root, 'catalog', 'catalog.json')
const fichaPath = join(root, '.ingest', 'item-wiki-ficha.json')
const entriesPath = join(root, '.ingest', 'game-locres', 'entries.json')
const CAPTURED_AT = '2026-12-27'
const CATALOG_VERSION = 'mvp-0.8.6'

function wikiUrl(title) {
  return `https://coralisland.wiki/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/')}`
}

function ensureSource(catalog, source) {
  const existing = catalog.sources.find((entry) => entry.id === source.id)
  if (existing) {
    existing.name = source.name
    existing.kind = source.kind
    existing.url = source.url
    existing.capturedAt = source.capturedAt
    return source.id
  }
  catalog.sources.push(source)
  return source.id
}

function hasTrace(traces, entityKind, entityId, fieldName) {
  return traces.some(
    (trace) =>
      trace.entityKind === entityKind && trace.entityId === entityId && trace.fieldName === fieldName,
  )
}

if (!existsSync(fichaPath)) {
  throw new Error(
    'Falta .ingest/item-wiki-ficha.json. Rode o scrape da ficha oficial (Chrome local) ou copie o snapshot capturado antes da ingestão.',
  )
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const publishedCatalog = { ...catalog }
const ficha = JSON.parse(readFileSync(fichaPath, 'utf8'))

const groupMembersBefore = JSON.stringify(catalog.ingredientGroupMembers)
const groupsBefore = JSON.stringify(catalog.ingredientGroups)
const itemTypesBefore = JSON.stringify(catalog.itemTypes)
const itemTypeMembersBefore = JSON.stringify(catalog.itemTypeMembers)

const replacedNpcIds = new Set(catalog.terms
  .filter((term) => term.kind === 'npc' && resolveNpcName(term.nameEn) !== term.nameEn)
  .map((term) => term.id))
catalog.terms = catalog.terms.filter((term) => term.kind !== 'npc' && term.kind !== 'gift-grade')
catalog.npcs = []
catalog.giftPreferences = []
catalog.fieldTraces = (catalog.fieldTraces ?? []).filter(
  (trace) => trace.fieldName !== 'giftPreference' && trace.entityKind !== 'giftPreference'
    && !(trace.entityKind === 'term' && replacedNpcIds.has(trace.entityId)),
)

const itemIds = new Set(catalog.items.map((item) => item.id))
const termsById = new Map(catalog.terms.map((term) => [term.id, term]))
const reservedTermIds = new Set(catalog.terms.map((term) => term.id))
const sourcesById = new Map(catalog.sources.map((source) => [source.id, source]))
const fichaByItemId = canonicalItemWikiRows(ficha.items ?? [], ficha.pages)

if (!Array.isArray(catalog.fieldTraces)) {
  catalog.fieldTraces = []
}

const officialWikiSource = ensureSource(catalog, {
  id: 'wiki-official-gifts',
  name: 'coralisland.wiki — Gifting',
  kind: 'wiki',
  url: 'https://coralisland.wiki/wiki/Gifting',
  capturedAt: ficha.capturedAt || CAPTURED_AT,
})

for (const grade of GIFT_GRADES) {
  const termId = giftGradeTermId(grade)
  const labelEn = giftGradeLabelEn(grade)
  catalog.terms.push({
    id: termId,
    kind: 'gift-grade',
    nameEn: labelEn,
    namePtBr: null,
    ptBrStatus: 'unconfirmed',
    sourceId: officialWikiSource,
  })
  termsById.set(termId, catalog.terms[catalog.terms.length - 1])
  if (!hasTrace(catalog.fieldTraces, 'term', termId, 'nameEn')) {
    catalog.fieldTraces.push({
      entityKind: 'term',
      entityId: termId,
      fieldName: 'nameEn',
      sourceId: officialWikiSource,
    })
  }
}

const preferenceRows = []
const itemsWithGiftTrace = new Set()

for (const item of catalog.items) {
  const fichaRow = fichaByItemId.get(item.id)
  const gifting = fichaRow?.gifting
  if (!gifting) {
    continue
  }
  const wikiTitle = fichaRow.wikiTitle ?? resolveItemWikiTitle(item, termsById, sourcesById)
  const wikiSourceId = ensureSource(catalog, {
    id: wikiSourceIdForItem(wikiTitle),
    name: String(wikiTitle).replace(/_/g, ' '),
    kind: 'wiki',
    url: wikiUrl(wikiTitle),
    capturedAt: ficha.capturedAt || CAPTURED_AT,
  })
  const collected = collectGiftPreferencesFromGifting({
    gifting,
    itemId: item.id,
    wikiSourceId,
    itemIds,
    reservedTermIds,
  })
  if (collected.length > 0) {
    itemsWithGiftTrace.add(item.id)
  }
  preferenceRows.push(...collected)
}

const byPair = new Map()
for (const row of preferenceRows) {
  const key = `${row.npcId}:${row.itemId}`
  if (byPair.has(key)) {
    const existing = byPair.get(key)
    if (existing.grade !== row.grade) {
      throw new Error(
        `Conflito de grau para ${row.npcId} e ${row.itemId}: ${existing.grade} versus ${row.grade}.`,
      )
    }
    continue
  }
  byPair.set(key, row)
}

const npcNames = new Map()
for (const row of byPair.values()) {
  npcNames.set(row.npcId, row.npcNameEn)
}

const npcs = []
for (const [npcId, nameEn] of [...npcNames.entries()].sort((left, right) => left[0].localeCompare(right[0]))) {
  const existing = termsById.get(npcId)
  if (existing && existing.kind !== 'npc') {
    throw new Error(`Colisão de termo ao publicar NPC ${nameEn}: ${npcId} já existe com outro kind.`)
  }
  if (!existing) {
    catalog.terms.push({
      id: npcId,
      kind: 'npc',
      nameEn,
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: officialWikiSource,
    })
    termsById.set(npcId, catalog.terms[catalog.terms.length - 1])
    reservedTermIds.add(npcId)
    if (!hasTrace(catalog.fieldTraces, 'term', npcId, 'nameEn')) {
      catalog.fieldTraces.push({
        entityKind: 'term',
        entityId: npcId,
        fieldName: 'nameEn',
        sourceId: officialWikiSource,
      })
    }
  }
  npcs.push({ id: npcId, termId: npcId })
}

const giftPreferences = [...byPair.values()]
  .map((row) => ({
    npcId: row.npcId,
    itemId: row.itemId,
    grade: row.grade,
    sourceId: row.sourceId,
  }))
  .sort((left, right) =>
    `${left.npcId}:${left.itemId}:${left.grade}`.localeCompare(
      `${right.npcId}:${right.itemId}:${right.grade}`,
    ),
  )

for (const itemId of itemsWithGiftTrace) {
  if (!hasTrace(catalog.fieldTraces, 'item', itemId, 'giftPreference')) {
    const sample = giftPreferences.find((row) => row.itemId === itemId)
    catalog.fieldTraces.push({
      entityKind: 'item',
      entityId: itemId,
      fieldName: 'giftPreference',
      sourceId: sample?.sourceId ?? officialWikiSource,
    })
  }
}

catalog.npcs = npcs
catalog.giftPreferences = giftPreferences

if (JSON.stringify(catalog.ingredientGroupMembers) !== groupMembersBefore) {
  throw new Error('A ingestão de presente alterou ingredientGroupMembers.')
}
if (JSON.stringify(catalog.ingredientGroups) !== groupsBefore) {
  throw new Error('A ingestão de presente alterou ingredientGroups.')
}
if (JSON.stringify(catalog.itemTypes) !== itemTypesBefore) {
  throw new Error('A ingestão de presente alterou itemTypes.')
}
if (JSON.stringify(catalog.itemTypeMembers) !== itemTypeMembersBefore) {
  throw new Error('A ingestão de presente alterou itemTypeMembers.')
}

let working = restorePublishedPtBr(catalog, publishedCatalog)
if (existsSync(entriesPath)) {
  const entries = JSON.parse(readFileSync(entriesPath, 'utf8'))
  working = applyGamePtBr(working, entries, CAPTURED_AT)
}

working.manifest = {
  ...working.manifest,
  catalogVersion: CATALOG_VERSION,
  generatedAt: CAPTURED_AT,
  notes:
    'Catálogo com NPCs e preferências de presente pelo campo Gifting da ficha em coralisland.wiki, tipos de item, itens de consulta e crafting, receitas do menu Criação e receitas de processamento. Grupos de ingrediente de mvp-0.6.1 preservados. Grau neutro não entra. Só entra presente cujo item já está no catálogo. Nomes em pt-BR confirmados pelo Game.locres quando disponível.',
}

writeFileSync(catalogPath, `${JSON.stringify(working, null, 2)}\n`)

const summary = summarizePtBr(working.terms.filter((term) => term.kind === 'npc' || term.kind === 'gift-grade'))
console.log(
  JSON.stringify(
    {
      version: CATALOG_VERSION,
      npcs: npcs.length,
      giftPreferences: giftPreferences.length,
      benLovesBanana: giftPreferences.some(
        (row) => row.npcId === 'ben' && row.itemId === 'banana' && row.grade === 'love',
      ),
      confirmedNpcOrGrade: summary.confirmed,
      unconfirmedNpcOrGrade: summary.unconfirmed,
    },
    null,
    2,
  ),
)
