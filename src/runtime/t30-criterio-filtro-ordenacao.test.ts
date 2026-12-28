import { dirname, join } from 'node:path'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { DEFAULT_ITEM_LIST_CONTROLS } from '../service/item-list.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { listInventory } from './inventory.ts'
import {
  getItemListControls,
  setItemListControls,
} from './item-list-controls.ts'
import { persistPersonalState } from './personal-state.ts'
import { searchItems } from './search-items.ts'
import { exportPlayerState, startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

function savedState(): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: { turnip: 2, banana: 4, shrimp: 5, amber: 1 },
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...defaultGiftPersonalFields(),
  }
}

test('CA-PM-01.6 e CA-PM-01.11: reabrir o aplicativo devolve Todos, Todos e A a Z', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState(), { personalStorage: storage })).toEqual({ ok: true })

  setItemListControls({
    typeFilter: 'vegetable',
    groupFilter: 'any-organic',
    sort: 'sell-value-desc',
  })
  expect(getItemListControls()).not.toEqual(DEFAULT_ITEM_LIST_CONTROLS)

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  expect(getItemListControls()).toEqual({
    typeFilter: 'all',
    groupFilter: 'all',
    sort: 'name-asc',
  })

  const search = searchItems({ query: '', language: 'pt-BR' })
  expect(search.status).toBe('results')
  expect(search.hits.map((hit) => hit.id)).toEqual(
    expect.arrayContaining(['turnip', 'banana', 'shrimp', 'amber']),
  )
  const searchNames = search.hits.map((hit) => hit.displayName.text)
  const searchSorted = [...searchNames].sort((left, right) =>
    left.localeCompare(right, 'pt-BR', { sensitivity: 'base' }),
  )
  expect(searchNames).toEqual(searchSorted)

  const inventory = listInventory(started, 'pt-BR')
  expect(inventory.map((entry) => entry.itemId).sort()).toEqual(
    ['amber', 'banana', 'shrimp', 'turnip'].sort(),
  )
  const inventoryNames = inventory.map((entry) => entry.displayName.text)
  const inventorySorted = [...inventoryNames].sort((left, right) =>
    left.localeCompare(right, 'pt-BR', { sensitivity: 'base' }),
  )
  expect(inventoryNames).toEqual(inventorySorted)
})

test('CA-PM-01.10 no Runtime: busca, tipo e grupo restringem a mesma lista da Busca', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState(), { personalStorage: storage })).toEqual({ ok: true })

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  setItemListControls({
    typeFilter: 'vegetable',
    groupFilter: 'any-organic',
    sort: 'name-asc',
  })

  const combined = searchItems({ query: 'nabo', language: 'pt-BR' })
  expect(combined.hits.map((hit) => hit.id)).toEqual(['turnip', 'marinip'])
  expect(combined.hits.map((hit) => hit.id)).not.toContain('banana')
  expect(combined.hits.map((hit) => hit.id)).not.toContain('shrimp')

  const droppedByType = searchItems({
    query: 'banana',
    language: 'pt-BR',
    listControls: {
      typeFilter: 'vegetable',
      groupFilter: 'any-organic',
      sort: 'name-asc',
    },
  })
  expect(droppedByType.status).toBe('no-result')
})

test('CA-PM-01.11: exportar depois de mudar filtro e ordenação não grava esses campos', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState(), { personalStorage: storage })).toEqual({ ok: true })

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)

  setItemListControls({
    typeFilter: 'no-type',
    groupFilter: 'no-group',
    sort: 'quantity-desc',
  })

  const exported = exportPlayerState({ personalStorage: storage })
  expect(exported.ok).toBe(true)
  if (!exported.ok) {
    return
  }

  const payload = JSON.parse(exported.file.contents) as Record<string, unknown>
  expect(payload).not.toHaveProperty('typeFilter')
  expect(payload).not.toHaveProperty('groupFilter')
  expect(payload).not.toHaveProperty('sort')
  expect(payload).not.toHaveProperty('listControls')
  expect(payload).not.toHaveProperty('itemListControls')
  expect(payload.inventory).toEqual({ turnip: 2, banana: 4, shrimp: 5, amber: 1 })
})
