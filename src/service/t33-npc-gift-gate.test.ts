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
const fichaPath = join(seedRoot, '..', '.ingest', 'item-wiki-ficha.json')

type CatalogJson = {
  manifest: { catalogVersion: string }
  items: Array<{ id: string }>
  npcs: Array<{ id: string; termId: string }>
  giftPreferences: Array<{ npcId: string; itemId: string; grade?: string; sourceId?: string }>
  fieldTraces: Array<{
    entityKind: string
    entityId: string
    fieldName: string
    sourceId: string
  }>
  terms: Array<{ id: string; kind?: string }>
}

function loadPublished(): CatalogJson {
  return JSON.parse(readFileSync(catalogPath, 'utf8')) as CatalogJson
}

test('T-49: os 32 pares exatos preservam grau, fonte e rastro de cada item', () => {
  const catalog = loadPublished()
  const shells = ['clam-shell', 'cockle', 'flame-scallop', 'junonia-shell', 'murex', 'purple-cowry-shell', 'sunray-venus-shell']
  const expected = [
    ['king-krakatoa', shells, ['goldglow-jam', 'sea-spud-jam', 'soka-jam', 'solar-core', 'sproutfruit-jam']],
    ['princess-miranjani', [...shells, 'black-beauty-eggplant', 'coral-tall-kaya-jam', 'de-mer-kaya-jam', 'goldglow-jam', 'kaya-jam', 'macapuno-kaya-jam', 'olive-jam', 'sea-spud-jam', 'soka-jam', 'sproutfruit-jam'], ['arapaima', 'archer', 'solar-core']],
  ] as const
  for (const [npcId, loved, liked] of expected) {
    const pairs = [
      ...loved.map((itemId) => ({ npcId, itemId, grade: 'love', sourceId: `gift-oficial-${itemId}`, kind: 'own' })),
      ...liked.map((itemId) => ({ npcId, itemId, grade: 'like', sourceId: `gift-oficial-${itemId}`, kind: 'own' })),
    ].sort((a, b) => a.itemId.localeCompare(b.itemId))
    expect(catalog.giftPreferences).toEqual(expect.arrayContaining(pairs))
    for (const { itemId } of pairs) {
      expect(catalog.fieldTraces).toContainEqual(expect.objectContaining({ entityKind: 'item', entityId: itemId, fieldName: 'giftPreference' }))
    }
  }
})

test('a versão do catálogo sobe em relação a mvp-0.7.0', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  expect(loaded.catalog.manifest.catalogVersion).toBe('mvp-0.8.9')
  expect(EXPECTED_CATALOG_VERSION).toBe('mvp-0.8.9')
  expect(loaded.catalog.manifest.catalogVersion > 'mvp-0.7.0').toBe(true)
  expect(loaded.catalog.npcs?.length).toBeGreaterThan(0)
  expect(loaded.catalog.giftPreferences?.length).toBeGreaterThan(0)
})

test('Ben ama banana conforme a ficha ingerida', () => {
  const catalog = loadPublished()
  const benBanana = catalog.giftPreferences.find(
    (row) => row.npcId === 'ben' && row.itemId === 'banana',
  )
  expect(benBanana?.grade).toBe('love')
  expect(catalog.npcs.some((npc) => npc.id === 'ben')).toBe(true)
})

test('só entram graus definidos e itens do catálogo', () => {
  const catalog = loadPublished()
  const itemIds = new Set(catalog.items.map((item) => item.id))
  for (const row of catalog.giftPreferences) {
    expect(['love', 'like', 'dislike', 'hate', 'neutral', undefined]).toContain(row.grade)
    expect(itemIds.has(row.itemId)).toBe(true)
  }
})

test('cada preferência publicada tem rastro por item', () => {
  const catalog = loadPublished()
  const traces = new Set(
    catalog.fieldTraces
      .filter((trace) => trace.fieldName === 'giftPreference')
      .map((trace) => trace.entityId),
  )
  const itemsWithPreference = new Set(catalog.giftPreferences.filter((row) => row.grade !== undefined).map((row) => row.itemId))
  for (const itemId of itemsWithPreference) {
    expect(traces.has(itemId)).toBe(true)
  }
})

test('a relação publicada confere com o snapshot local da wiki quando disponível', () => {
  let ficha: {
    items?: Array<{
      itemId: string
      gifting?: {
        love?: string[]
        like?: string[]
        dislike?: string[]
        hate?: string[]
      }
    }>
  }
  try {
    ficha = JSON.parse(readFileSync(fichaPath, 'utf8'))
  } catch {
    return
  }
  const catalog = loadPublished()
  const itemIds = new Set(catalog.items.map((item) => item.id))
  const reservedTermIds = new Set(
    catalog.terms
      .filter((term) => term.kind !== 'npc' && term.kind !== 'gift-grade')
      .map((term) => term.id),
  )
  const expected = new Map<string, string>()
  const npcAliases = new Map([['krakatoa', 'king-krakatoa'], ['miranjani', 'princess-miranjani']])
  const npcIdForName = (name: string) => {
    const slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/['’]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '')
    const base = npcAliases.get(name) ?? slug
    return reservedTermIds.has(base) ? `${base}-npc` : base
  }
  for (const row of ficha.items ?? []) {
    if (!itemIds.has(row.itemId) || !row.gifting) {
      continue
    }
    for (const grade of ['love', 'like', 'dislike', 'hate'] as const) {
      for (const name of row.gifting[grade] ?? []) {
        const folded = String(name).trim().toLowerCase()
        if (!folded || folded === 'universal') {
          continue
        }
        const npcId = npcIdForName(folded)
        expected.set(`${npcId}:${row.itemId}`, grade)
      }
    }
  }
  for (const row of catalog.giftPreferences) {
    const grade = expected.get(`${row.npcId}:${row.itemId}`)
    if (!grade || (row.npcId === 'gort' && row.sourceId?.startsWith('gift-fandom-'))) continue
    expect(grade).toBe(row.grade)
  }
})
