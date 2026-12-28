import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { withDefaultGiftFields } from './gift-scope.ts'
import { listInventory } from './inventory.ts'
import { searchRecipes } from './recipes.ts'
import { searchItems } from './search-items.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

const ABOBORA_ITEM_IDS = ['labu', 'pickled-pumpkin', 'pumpkin', 'pumpkin-kimchi', 'pumpkin-pie']

function personalState(overrides: Partial<PlayerState> = {}): PlayerState {
  return withDefaultGiftFields({
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: {},
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...overrides,
  })
}

async function publishedCatalog(): Promise<CatalogDocument> {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    throw new Error('catálogo publicado não carregou')
  }
  return loaded.catalog
}

function searchIds(catalog: CatalogDocument, query: string): string[] {
  return searchItems({ catalog, query, language: 'pt-BR', personalState: personalState() })
    .hits.map((hit) => hit.id)
    .sort()
}

test('CA-INV.1: com "abo", a busca inclui Abóbora, Nabo e Quiabo', async () => {
  const catalog = await publishedCatalog()
  const ids = searchIds(catalog, 'abo')

  expect(ids).toEqual(expect.arrayContaining(['pumpkin', 'turnip', 'okra']))
  expect(ids).toEqual(expect.arrayContaining(ABOBORA_ITEM_IDS))
})

test('CA-INV.2: "abobora", "ABÓBORA" e o texto decomposto devolvem os mesmos cinco itens', async () => {
  const catalog = await publishedCatalog()

  expect(searchIds(catalog, 'abobora')).toEqual(ABOBORA_ITEM_IDS)
  expect(searchIds(catalog, 'ABÓBORA')).toEqual(ABOBORA_ITEM_IDS)
  expect(searchIds(catalog, 'abo\u0301bora')).toEqual(ABOBORA_ITEM_IDS)
})

test('CA-INV.3: na aba Receitas, "abobora" acha a Torta e o Kimchi de Abóbora', async () => {
  const catalog = await publishedCatalog()
  const result = searchRecipes({ catalog, query: 'abobora', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.displayName.text)).toEqual(
    expect.arrayContaining(['Torta de abóbora', 'Kimchi de Abóbora']),
  )
})

test('CA-INV.3: "ABÓBORA" e "PUMPKIN" também acham a Torta e o Kimchi de Abóbora', async () => {
  const catalog = await publishedCatalog()

  for (const query of ['ABÓBORA', 'PUMPKIN']) {
    const result = searchRecipes({ catalog, query, language: 'pt-BR' })
    expect(result.hits.map((hit) => hit.id)).toEqual(
      expect.arrayContaining(['recipe-pumpkin-pie', 'recipe-pumpkin-kimchi-aging-barrel-pickled-pumpkin']),
    )
  }
})

test('uma letra com marca de acento continua abaixo do mínimo da receita', async () => {
  const catalog = await publishedCatalog()
  const result = searchRecipes({ catalog, query: 'a\u0301', language: 'pt-BR' })

  expect(result.status).toBe('idle')
  expect(result.hits).toEqual([])
})

test('CA-INV.4: no Inventário, "abo" lista só itens com quantidade maior que zero', async () => {
  const catalog = await publishedCatalog()
  const state = personalState({ inventory: { pumpkin: 3, turnip: 2, okra: 0 } })
  const listed = listInventory(catalog, state, 'pt-BR', 'abo')

  expect(listed.map((entry) => entry.itemId).sort()).toEqual(['pumpkin', 'turnip'])
})

test('CA-INV.4: "abobora" e "ABÓBORA" listam a mesma quantidade de cada item com estoque', async () => {
  const catalog = await publishedCatalog()
  const state = personalState({ inventory: { pumpkin: 3, labu: 1, turnip: 2 } })
  const summarize = (query: string) =>
    listInventory(catalog, state, 'pt-BR', query).map((entry) => [entry.itemId, entry.quantity]).sort()

  expect(summarize('abobora')).toEqual([
    ['labu', 1],
    ['pumpkin', 3],
  ])
  expect(summarize('ABÓBORA')).toEqual(summarize('abobora'))
})

test('o nome em inglês continua pesquisável, sem diferenciar maiúsculas nem acento', async () => {
  const catalog = await publishedCatalog()

  expect(searchIds(catalog, 'PUMPKIN')).toEqual(expect.arrayContaining(['pumpkin', 'pumpkin-pie']))
  expect(searchIds(catalog, 'pumpkin')).toEqual(searchIds(catalog, 'PUMPKIN'))
})

test('consulta só com espaços ou só com marcas de acento é tratada como busca vazia', async () => {
  const catalog = await publishedCatalog()
  const empty = searchItems({ catalog, query: '', language: 'pt-BR', personalState: personalState() })

  expect(searchItems({ catalog, query: '   ', language: 'pt-BR', personalState: personalState() })).toEqual(empty)
  expect(searchItems({ catalog, query: '\u0301\u0301', language: 'pt-BR', personalState: personalState() })).toEqual(empty)
  expect(searchRecipes({ catalog, query: '   ', language: 'pt-BR' }).status).toBe('idle')
  expect(searchRecipes({ catalog, query: '\u0301\u0301', language: 'pt-BR' }).status).toBe('idle')
})

test('o inventário com consulta só de marcas lista o estoque inteiro', async () => {
  const catalog = await publishedCatalog()
  const state = personalState({ inventory: { pumpkin: 3, turnip: 2 } })

  expect(listInventory(catalog, state, 'pt-BR', '\u0301')).toEqual(listInventory(catalog, state, 'pt-BR'))
})
