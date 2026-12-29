import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { EXPECTED_CATALOG_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { loadCatalog } from './catalog-load.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')
const catalogPath = join(seedRoot, 'catalog.json')

type CatalogJson = {
  manifest: { catalogVersion: string }
  sources: Array<{ id: string; url?: string; kind?: string }>
  terms: Array<{
    id: string
    kind?: string
    nameEn: string
    namePtBr: string | null
    ptBrStatus: string
    sourceId: string
    ptBrSourceId?: string
  }>
  items: Array<{ id: string; termId: string }>
  ingredientGroups: Array<{ id: string; giftOnly?: true }>
  ingredientGroupMembers: Array<{ groupId: string; itemId: string }>
  itemTypes: Array<{ id: string; termId: string }>
  itemTypeMembers: Array<{ itemId: string; typeId: string }>
  fieldTraces: Array<{
    entityKind: string
    entityId: string
    fieldName: string
    sourceId: string
  }>
  wikiDivergences?: Array<{ itemId: string; fieldName: string }>
}

function loadPublished(): CatalogJson {
  return JSON.parse(readFileSync(catalogPath, 'utf8')) as CatalogJson
}

function typesOf(catalog: CatalogJson, itemId: string): string[] {
  return catalog.itemTypeMembers
    .filter((member) => member.itemId === itemId)
    .map((member) => member.typeId)
    .sort()
}

function groupsOf(catalog: CatalogJson, itemId: string): string[] {
  const giftOnly = new Set(catalog.ingredientGroups.filter((group) => group.giftOnly).map(({ id }) => id))
  return catalog.ingredientGroupMembers
    .filter((member) => member.itemId === itemId && !giftOnly.has(member.groupId))
    .map((member) => member.groupId)
    .sort()
}

function slugType(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

const officialSample: Array<{ itemId: string; typeLabel: string | null; snapshot: string }> = [
  { itemId: 'turnip', typeLabel: 'Vegetable', snapshot: '20251206120148' },
  { itemId: 'banana', typeLabel: 'Fruit', snapshot: '20260101192404' },
  { itemId: 'cauliflower', typeLabel: 'Vegetable', snapshot: '20251111141248' },
  { itemId: 'wood', typeLabel: 'Resource', snapshot: '20251110075421' },
  { itemId: 'rice', typeLabel: 'Grain', snapshot: '20260218150737' },
  { itemId: 'ball-of-goop', typeLabel: 'Consumable', snapshot: '20260122173851' },
  { itemId: 'hay', typeLabel: 'Ranch', snapshot: '20251206131013' },
  { itemId: 'lily', typeLabel: 'Flower', snapshot: '20260108163314' },
  { itemId: 'fish-soup', typeLabel: 'Consumable', snapshot: '20260216013230' },
  { itemId: 'shrimp', typeLabel: 'Fish', snapshot: '20260210093850' },
  { itemId: 'sake', typeLabel: 'Artisan product', snapshot: '20260218083703' },
  { itemId: 'apple-jam', typeLabel: 'Artisan product', snapshot: '20251231174552' },
  { itemId: 'fish-sandwich', typeLabel: 'Consumable', snapshot: '20260205105315' },
]

test('a versão do catálogo sobe em relação a mvp-0.6.1', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  expect(loaded.catalog.manifest.catalogVersion).toBe('mvp-0.9.0')
  expect(EXPECTED_CATALOG_VERSION).toBe('mvp-0.9.0')
  expect(loaded.catalog.manifest.catalogVersion > 'mvp-0.6.1').toBe(true)
})

test('cada vínculo de tipo publicado tem fonte da ficha', () => {
  const catalog = loadPublished()
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const itemsWithType = new Set(catalog.itemTypeMembers.map((member) => member.itemId))

  expect(catalog.itemTypes.length).toBeGreaterThan(0)
  expect(catalog.itemTypeMembers.length).toBeGreaterThan(0)

  for (const member of catalog.itemTypeMembers) {
    const traces = catalog.fieldTraces.filter(
      (trace) =>
        trace.entityKind === 'item' &&
        trace.entityId === member.itemId &&
        trace.fieldName === 'itemType',
    )
    expect(traces.length, member.itemId).toBeGreaterThan(0)
    const source = sources.get(traces[0]?.sourceId ?? '')
    expect(source, member.itemId).toBeTruthy()
    expect(source?.url?.startsWith('https://coralisland.wiki/'), member.itemId).toBe(true)
  }

  for (const item of catalog.items) {
    if (itemsWithType.has(item.id)) {
      continue
    }
    const traces = catalog.fieldTraces.filter(
      (trace) => trace.entityId === item.id && trace.fieldName === 'itemType',
    )
    expect(traces, item.id).toEqual([])
    expect(typesOf(catalog, item.id), item.id).toEqual([])
  }
})

test('grupos de ingrediente de Nabo, Banana e Camarão continuam os de mvp-0.6.1', () => {
  const catalog = loadPublished()

  expect(catalog.ingredientGroups.filter((group) => !group.giftOnly)).toHaveLength(32)
  expect(groupsOf(catalog, 'turnip')).toEqual(['any-organic', 'any-vegetable'])
  expect(groupsOf(catalog, 'banana')).toEqual(['any-fruit', 'any-organic'])
  expect(groupsOf(catalog, 'shrimp')).toEqual(['any-fish', 'any-organic'])
})

test('a amostra publicada reproduz o Type da ficha oficial, inclusive item com Type', () => {
  const catalog = loadPublished()
  const mismatches: string[] = []

  for (const sample of officialSample) {
    const expected = sample.typeLabel === null ? [] : [slugType(sample.typeLabel)]
    const actual = typesOf(catalog, sample.itemId)
    if (JSON.stringify(actual) !== JSON.stringify(expected)) {
      mismatches.push(
        `${sample.itemId}: ficha ${sample.typeLabel ?? '(sem Type)'} -> ${expected.join(',') || '(sem tipo)'}; catálogo ${actual.join(',') || '(sem tipo)'}; snapshot ${sample.snapshot}`,
      )
    }
  }

  expect(mismatches).toEqual([])
})

test('termos de tipo não reaproveitam item nem Domínio', () => {
  const catalog = loadPublished()
  const terms = new Map(catalog.terms.map((term) => [term.id, term]))

  for (const itemType of catalog.itemTypes) {
    const term = terms.get(itemType.termId)
    expect(term?.kind, itemType.id).toBe('item-type')
    expect(itemType.id === 'decoy' || itemType.id === 'farming', itemType.id).toBe(false)
  }
})

test('registra divergência de Type da Fandom para Hay', () => {
  const catalog = loadPublished()
  const hay = catalog.wikiDivergences?.find(
    (entry) => entry.itemId === 'hay' && entry.fieldName === 'itemType',
  )
  expect(hay).toBeTruthy()
})

test('nome de tipo confirmado aponta para o texto do jogo', () => {
  const catalog = loadPublished()
  const terms = new Map(catalog.terms.map((term) => [term.id, term]))
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))

  for (const itemType of catalog.itemTypes) {
    const term = terms.get(itemType.termId)
    expect(term, itemType.id).toBeTruthy()
    if (term?.ptBrStatus !== 'confirmed') {
      continue
    }
    expect(term.namePtBr, itemType.id).toBeTruthy()
    expect(sources.get(term.ptBrSourceId ?? term.sourceId)?.kind, itemType.id).toBe('game-text')
  }
})
