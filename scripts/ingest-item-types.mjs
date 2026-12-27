import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyGamePtBr, summarizePtBr } from './map-game-ptbr.mjs'
import { slug, typeIdFromLabel, wikiTitleFromName } from './wiki-item-type-utils.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const catalogPath = join(root, 'catalog', 'catalog.json')
const scrapePath = join(root, '.ingest', 'item-type-wiki.json')
const entriesPath = join(root, '.ingest', 'game-locres', 'entries.json')
const CAPTURED_AT = '2026-12-27'
const CATALOG_VERSION = 'mvp-0.7.0'

function wikiUrl(title) {
  return `https://coralisland.wiki/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/')}`
}

function fandomUrl(title) {
  return `https://coralisland.fandom.com/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/')}`
}

function ensureSource(catalog, source) {
  if (!catalog.sources.some((entry) => entry.id === source.id)) {
    catalog.sources.push(source)
  }
  return source.id
}

function hasTrace(traces, entityKind, entityId, fieldName) {
  return traces.some(
    (trace) =>
      trace.entityKind === entityKind && trace.entityId === entityId && trace.fieldName === fieldName,
  )
}

if (!existsSync(scrapePath)) {
  throw new Error(
    'Falta .ingest/item-type-wiki.json. Rode node scripts/fetch-item-type-scrape.mjs na sessão do Chrome local antes da ingestão.',
  )
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const scrape = JSON.parse(readFileSync(scrapePath, 'utf8'))
const groupMembersBefore = JSON.stringify(catalog.ingredientGroupMembers)
const groupsBefore = JSON.stringify(catalog.ingredientGroups)

const itemIds = new Set(catalog.items.map((item) => item.id))
const termsById = new Map(catalog.terms.map((term) => [term.id, term]))
const typeIds = new Set()
const itemTypes = []
const itemTypeMembers = []

if (!Array.isArray(catalog.fieldTraces)) {
  catalog.fieldTraces = []
}

catalog.fieldTraces = catalog.fieldTraces.filter((trace) => trace.fieldName !== 'itemType')

for (const row of scrape.entries) {
  if (!itemIds.has(row.itemId)) {
    continue
  }
  const wikiTitle = row.wikiTitle || wikiTitleFromName(row.itemId)
  const wikiSourceId = ensureSource(catalog, {
    id: `wiki-${slug(wikiTitle.replace(/_/g, ' '))}`,
    name: wikiTitle.replace(/_/g, ' '),
    kind: 'wiki',
    url: wikiUrl(wikiTitle),
    capturedAt: scrape.capturedAt || CAPTURED_AT,
  })

  if (row.diverges) {
    ensureSource(catalog, {
      id: `fandom-type-${slug(wikiTitle.replace(/_/g, ' '))}`,
      name: `${wikiTitle.replace(/_/g, ' ')} (conferência Type Fandom)`,
      kind: 'wiki',
      url: fandomUrl(wikiTitle),
      capturedAt: scrape.capturedAt || CAPTURED_AT,
    })
  }

  const types = Array.isArray(row.types) ? row.types : []
  for (const label of types) {
    const typeId = typeIdFromLabel(label)
    if (!typeId) {
      continue
    }
    if (!typeIds.has(typeId)) {
      typeIds.add(typeId)
      if (!termsById.has(typeId)) {
        catalog.terms.push({
          id: typeId,
          kind: 'item-type',
          nameEn: label,
          namePtBr: null,
          ptBrStatus: 'unconfirmed',
          sourceId: wikiSourceId,
        })
        termsById.set(typeId, catalog.terms[catalog.terms.length - 1])
        if (!hasTrace(catalog.fieldTraces, 'term', typeId, 'nameEn')) {
          catalog.fieldTraces.push({
            entityKind: 'term',
            entityId: typeId,
            fieldName: 'nameEn',
            sourceId: wikiSourceId,
          })
        }
      }
      itemTypes.push({ id: typeId, termId: typeId })
    }
    itemTypeMembers.push({ itemId: row.itemId, typeId })
    if (!hasTrace(catalog.fieldTraces, 'item', row.itemId, 'itemType')) {
      catalog.fieldTraces.push({
        entityKind: 'item',
        entityId: row.itemId,
        fieldName: 'itemType',
        sourceId: wikiSourceId,
      })
    }
  }
}

itemTypes.sort((left, right) => left.id.localeCompare(right.id))
itemTypeMembers.sort((left, right) =>
  `${left.itemId}:${left.typeId}`.localeCompare(`${right.itemId}:${right.typeId}`),
)

catalog.itemTypes = itemTypes
catalog.itemTypeMembers = itemTypeMembers

const keptTypeIds = new Set(itemTypes.map((entry) => entry.id))
catalog.terms = catalog.terms.filter((term) => term.kind !== 'item-type' || keptTypeIds.has(term.id))
const keptTermIds = new Set(catalog.terms.map((term) => term.id))
catalog.fieldTraces = catalog.fieldTraces.filter(
  (trace) => trace.entityKind !== 'term' || keptTermIds.has(trace.entityId),
)

if (JSON.stringify(catalog.ingredientGroupMembers) !== groupMembersBefore) {
  throw new Error('A ingestão de tipo alterou ingredientGroupMembers.')
}
if (JSON.stringify(catalog.ingredientGroups) !== groupsBefore) {
  throw new Error('A ingestão de tipo alterou ingredientGroups.')
}

let working = catalog
if (existsSync(entriesPath)) {
  const entries = JSON.parse(readFileSync(entriesPath, 'utf8'))
  working = applyGamePtBr(catalog, entries, CAPTURED_AT)
}

working.manifest = {
  ...working.manifest,
  catalogVersion: CATALOG_VERSION,
  generatedAt: CAPTURED_AT,
  notes:
    'Catálogo com tipos de item pelo campo Type da ficha em coralisland.wiki, itens de consulta e crafting, receitas do menu Criação e receitas de processamento. Grupos de ingrediente de mvp-0.6.1 preservados. Nomes em pt-BR confirmados pelo Game.locres quando disponível.',
}

writeFileSync(catalogPath, `${JSON.stringify(working, null, 2)}\n`)

const summary = summarizePtBr(working.terms)
const withType = new Set(itemTypeMembers.map((member) => member.itemId)).size
console.log(
  JSON.stringify(
    {
      version: CATALOG_VERSION,
      itemTypes: itemTypes.length,
      itemTypeMembers: itemTypeMembers.length,
      itemsWithType: withType,
      divergences: scrape.entries.filter((entry) => entry.diverges).length,
      turnip: itemTypeMembers.filter((member) => member.itemId === 'turnip'),
      fishSoup: itemTypeMembers.filter((member) => member.itemId === 'fish-soup'),
      confirmed: summary.confirmed,
      unconfirmed: summary.unconfirmed,
    },
    null,
    2,
  ),
)