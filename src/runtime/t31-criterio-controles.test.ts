import { readFileSync } from 'node:fs'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { DEFAULT_ITEM_LIST_CONTROLS } from '../service/item-list.ts'
import type { CatalogReader } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { clearAppSession } from './app-session.ts'
import { listInventory, listMachines, listMasteries, listUtensils } from './inventory.ts'
import {
  getItemListControls,
  resetItemListControls,
  setItemListControls,
} from './item-list-controls.ts'
import {
  listIngredientGroupFilterOptions,
  listItemTypeFilterOptions,
} from './item-list-options.ts'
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
    inventory: { turnip: 2, banana: 4, shrimp: 5, amber: 1, 'apple-jam': 3 },
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...defaultGiftPersonalFields(),
  }
}

async function startSeed(
  catalogReader: CatalogReader = createFileCatalogReader(seedRoot),
  state: PlayerState = savedState(),
): Promise<Extract<Awaited<ReturnType<typeof startApp>>, { ok: true }>> {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(state, { personalStorage: storage })).toEqual({ ok: true })
  const started = await startApp({ catalogReader, personalStorage: storage })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    throw new Error('startApp falhou no catálogo semente')
  }
  return started
}

function catalogReaderWithBananaTwoTypes(): CatalogReader {
  return {
    async readCatalogText() {
      const catalog = JSON.parse(readFileSync(join(seedRoot, 'catalog.json'), 'utf8')) as {
        itemTypeMembers: Array<{ itemId: string; typeId: string }>
      }
      catalog.itemTypeMembers.push({ itemId: 'banana', typeId: 'vegetable' })
      return JSON.stringify(catalog)
    },
  }
}

function searchIds(query = ''): string[] {
  const result = searchItems({ query, language: 'pt-BR' })
  return result.hits.map((hit) => hit.id)
}

test('CA-PM-01.3: o Runtime expõe as opções publicadas de tipo e de grupo', async () => {
  await startSeed()

  const types = listItemTypeFilterOptions('pt-BR')
  const groups = listIngredientGroupFilterOptions('pt-BR')
  expect(types.map((option) => option.id)).toEqual(
    expect.arrayContaining(['vegetable', 'fruit', 'fish']),
  )
  expect(groups.map((option) => option.id)).toEqual(
    expect.arrayContaining(['any-vegetable', 'any-organic', 'any-fruit', 'any-fish']),
  )
  expect(types).toHaveLength(14)
  expect(groups).toHaveLength(32)
})

test('CA-PM-01.3 falha: sem sessão o Runtime não inventa opção de tipo nem de grupo', () => {
  clearAppSession()
  resetItemListControls()
  expect(listItemTypeFilterOptions('pt-BR')).toEqual([])
  expect(listIngredientGroupFilterOptions('en')).toEqual([])
})

test('CA-PM-01.2: tipo e grupo conferidos na tela do jogo mostram o nome em pt-BR', async () => {
  await startSeed()

  const vegetable = listItemTypeFilterOptions('pt-BR').find((option) => option.id === 'vegetable')
  expect(vegetable?.displayName.text).toBe('Vegetal')
  expect(vegetable?.displayName.ptBrConfirmed).toBe(true)

  const gem = listIngredientGroupFilterOptions('pt-BR').find((option) => option.id === 'any-gem')
  expect(gem?.displayName.text).toBe('Qualquer gema')
  expect(gem?.displayName.ptBrConfirmed).toBe(true)

  const organic = listIngredientGroupFilterOptions('pt-BR').find(
    (option) => option.id === 'any-organic',
  )
  expect(organic?.displayName.ptBrConfirmed).toBe(true)
})

test('CA-PM-01.5 e CA-PM-01.16: Todos, Sem tipo e Sem grupo no Runtime', async () => {
  const started = await startSeed()

  setItemListControls({ typeFilter: 'all', groupFilter: 'all', sort: 'name-asc' })
  expect(searchIds()).toEqual(expect.arrayContaining(['turnip', 'banana', 'amber', 'apple-jam']))

  setItemListControls({ typeFilter: 'no-type' })
  const noType = searchIds()
  expect(noType).toContain('amber')
  expect(noType).not.toContain('turnip')
  expect(listInventory(started, 'pt-BR').map((entry) => entry.itemId)).toContain('amber')
  expect(listInventory(started, 'pt-BR').map((entry) => entry.itemId)).not.toContain('turnip')

  setItemListControls({ typeFilter: 'all', groupFilter: 'no-group' })
  const noGroup = searchIds()
  expect(noGroup).toContain('apple-jam')
  expect(noGroup).not.toContain('turnip')
  expect(listInventory(started, 'pt-BR').map((entry) => entry.itemId)).toContain('apple-jam')
  expect(listInventory(started, 'pt-BR').map((entry) => entry.itemId)).not.toContain('banana')
})

test('CA-PM-01.5 falha: filtrar Vegetable esconde item sem tipo e item de outro tipo', async () => {
  await startSeed()
  setItemListControls({ typeFilter: 'vegetable', groupFilter: 'all', sort: 'name-asc' })
  const ids = searchIds()
  expect(ids).toContain('turnip')
  expect(ids).not.toContain('shrimp')
  expect(ids).not.toContain('amber')
})

test('CA-PM-01.15: nabo aparece em Any vegetable e em Any Organic no Runtime', async () => {
  const started = await startSeed()

  setItemListControls({ groupFilter: 'any-vegetable', typeFilter: 'all' })
  expect(searchIds()).toContain('turnip')
  expect(listInventory(started, 'pt-BR').map((entry) => entry.itemId)).toContain('turnip')

  setItemListControls({ groupFilter: 'any-organic' })
  expect(searchIds()).toContain('turnip')
  expect(listInventory(started, 'pt-BR').map((entry) => entry.itemId)).toContain('turnip')
})

test('CA-PM-01.15 falha: nabo não aparece no grupo Any fruit', async () => {
  await startSeed()
  setItemListControls({ groupFilter: 'any-fruit', typeFilter: 'all' })
  expect(searchIds()).not.toContain('turnip')
  expect(searchIds()).toContain('banana')
})

test('CA-PM-01.4: item com dois tipos no catálogo entra nos dois filtros do Runtime', async () => {
  const started = await startSeed(catalogReaderWithBananaTwoTypes())

  setItemListControls({ typeFilter: 'fruit', groupFilter: 'all', sort: 'name-asc' })
  expect(searchIds()).toContain('banana')
  expect(listInventory(started, 'pt-BR').map((entry) => entry.itemId)).toContain('banana')

  setItemListControls({ typeFilter: 'vegetable' })
  expect(searchIds()).toContain('banana')
  expect(listInventory(started, 'pt-BR').map((entry) => entry.itemId)).toContain('banana')
})

test('CA-PM-01.4 falha: banana de um tipo só não entra no filtro Vegetable do catálogo publicado', async () => {
  await startSeed()
  setItemListControls({ typeFilter: 'vegetable', groupFilter: 'all' })
  expect(searchIds()).not.toContain('banana')
  setItemListControls({ typeFilter: 'fruit' })
  expect(searchIds()).toContain('banana')
})

test('CA-PM-01.9: as seis ordenações do Runtime mudam a lista da Busca e do Inventário', async () => {
  const started = await startSeed()
  const stocked = ['amber', 'banana', 'shrimp', 'turnip']

  setItemListControls({ typeFilter: 'all', groupFilter: 'all', sort: 'name-asc' })
  const nameAsc = listInventory(started, 'pt-BR')
    .map((entry) => entry.itemId)
    .filter((id) => stocked.includes(id))
  expect(nameAsc).toEqual(['amber', 'banana', 'shrimp', 'turnip'])

  setItemListControls({ sort: 'name-desc' })
  const nameDesc = listInventory(started, 'pt-BR')
    .map((entry) => entry.itemId)
    .filter((id) => stocked.includes(id))
  expect(nameDesc).toEqual(['turnip', 'shrimp', 'banana', 'amber'])

  setItemListControls({ sort: 'quantity-asc' })
  expect(
    listInventory(started, 'pt-BR')
      .map((entry) => entry.itemId)
      .filter((id) => stocked.includes(id)),
  ).toEqual(['amber', 'turnip', 'banana', 'shrimp'])

  setItemListControls({ sort: 'quantity-desc' })
  expect(
    listInventory(started, 'pt-BR')
      .map((entry) => entry.itemId)
      .filter((id) => stocked.includes(id)),
  ).toEqual(['shrimp', 'banana', 'turnip', 'amber'])

  setItemListControls({ sort: 'sell-value-asc' })
  expect(
    listInventory(started, 'pt-BR')
      .map((entry) => entry.itemId)
      .filter((id) => stocked.includes(id)),
  ).toEqual(['shrimp', 'turnip', 'banana', 'amber'])

  setItemListControls({ sort: 'sell-value-desc' })
  expect(
    listInventory(started, 'pt-BR')
      .map((entry) => entry.itemId)
      .filter((id) => stocked.includes(id)),
  ).toEqual(['amber', 'banana', 'turnip', 'shrimp'])

  setItemListControls({ sort: 'quantity-asc' })
  const searchQuantity = searchIds().filter((id) => stocked.includes(id))
  expect(searchQuantity).toEqual(['amber', 'turnip', 'banana', 'shrimp'])
})

test('CA-PM-01.9: geleia entra na ordenação e prensa sem preço continua no fim', async () => {
  const state = savedState()
  state.inventory['cheese-press'] = 1
  const started = await startSeed(undefined, state)
  setItemListControls({ typeFilter: 'all', groupFilter: 'all' })
  for (const language of ['pt-BR', 'en'] as const) {
    setItemListControls({ sort: 'sell-value-asc' })
    const asc = listInventory(started, language).map((entry) => entry.itemId)
    setItemListControls({ sort: 'sell-value-desc' })
    const desc = listInventory(started, language).map((entry) => entry.itemId)
    expect(asc.at(-1)).toBe('cheese-press')
    expect(desc.at(-1)).toBe('cheese-press')
    expect(asc.indexOf('apple-jam')).toBeGreaterThan(asc.indexOf('turnip'))
    expect(desc.indexOf('apple-jam')).toBeLessThan(desc.indexOf('turnip'))
  }
})

test('CA-PM-01.10: busca nabo com tipo Vegetable e grupo Any vegetable combina no Runtime', async () => {
  const started = await startSeed()
  setItemListControls({
    typeFilter: 'vegetable',
    groupFilter: 'any-vegetable',
    sort: 'name-asc',
  })
  expect(searchIds('nabo')).toEqual(expect.arrayContaining(['turnip']))
  expect(searchIds('nabo')).not.toContain('banana')
  expect(listInventory(started, 'pt-BR', 'nabo').map((entry) => entry.itemId)).toEqual(['turnip'])
})

test('CA-PM-01.10 falha: nabo com tipo Fish ou grupo Any fish não devolve item', async () => {
  await startSeed()
  setItemListControls({ typeFilter: 'fish', groupFilter: 'all', sort: 'name-asc' })
  expect(searchItems({ query: 'nabo', language: 'pt-BR' }).status).toBe('no-result')

  setItemListControls({ typeFilter: 'all', groupFilter: 'any-fish' })
  expect(searchItems({ query: 'nabo', language: 'pt-BR' }).status).toBe('no-result')
})

test('CA-PM-01.10 limite: nome preenchido com filtro compatível ainda lista o item', async () => {
  await startSeed()
  setItemListControls({ typeFilter: 'fruit', groupFilter: 'any-fruit', sort: 'name-desc' })
  expect(searchIds('banana')).toEqual(['banana'])
})

test('CA-PM-01.6 e CA-PM-01.11: reabrir o Runtime volta a Todos, Todos e A a Z', async () => {
  await startSeed()
  setItemListControls({
    typeFilter: 'no-type',
    groupFilter: 'no-group',
    sort: 'quantity-desc',
  })
  expect(getItemListControls()).not.toEqual(DEFAULT_ITEM_LIST_CONTROLS)

  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState(), { personalStorage: storage })).toEqual({ ok: true })
  const restarted = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(restarted.ok).toBe(true)
  expect(getItemListControls()).toEqual({
    typeFilter: 'all',
    groupFilter: 'all',
    sort: 'name-asc',
  })
})

test('CA-PM-01.11 falha: exportar depois de filtrar não grava tipo, grupo nem ordenação', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState(), { personalStorage: storage })).toEqual({ ok: true })
  await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  setItemListControls({
    typeFilter: 'vegetable',
    groupFilter: 'any-organic',
    sort: 'sell-value-desc',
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
})

test('CA-PM-01.13: utensílios, máquinas e Domínio permanecem fora do filtro de itens', async () => {
  const started = await startSeed()
  const utensilsBefore = listUtensils(started, 'pt-BR').map((entry) => entry.utensilId)
  const machinesBefore = listMachines(started, 'pt-BR').map((entry) => entry.machineId)
  const masteriesBefore = listMasteries(started, 'pt-BR').map((entry) => entry.masteryId)

  setItemListControls({
    typeFilter: 'vegetable',
    groupFilter: 'any-fish',
    sort: 'sell-value-desc',
  })

  expect(listUtensils(started, 'pt-BR').map((entry) => entry.utensilId)).toEqual(utensilsBefore)
  expect(listMachines(started, 'pt-BR').map((entry) => entry.machineId)).toEqual(machinesBefore)
  expect(listMasteries(started, 'pt-BR').map((entry) => entry.masteryId)).toEqual(masteriesBefore)
  expect(utensilsBefore.length).toBeGreaterThan(0)
  expect(machinesBefore.length).toBeGreaterThan(0)
  expect(masteriesBefore.length).toBeGreaterThan(0)

  const filteredItems = listInventory(started, 'pt-BR').map((entry) => entry.itemId)
  expect(filteredItems).not.toEqual(expect.arrayContaining(utensilsBefore))
  for (const masteryId of masteriesBefore) {
    expect(filteredItems).not.toContain(masteryId)
  }
})

test('CA-PM-01.13 falha: filtro impossível zera itens e mantém as listas laterais', async () => {
  const started = await startSeed()
  setItemListControls({ typeFilter: 'vegetable', groupFilter: 'any-fish', sort: 'name-asc' })
  expect(listInventory(started, 'pt-BR')).toEqual([])
  expect(listUtensils(started, 'pt-BR').length).toBeGreaterThan(0)
  expect(listMachines(started, 'pt-BR').length).toBeGreaterThan(0)
  expect(listMasteries(started, 'pt-BR').length).toBeGreaterThan(0)
})

test('lista vazia por filtro no Runtime devolve no-result, inclusive com nome preenchido', async () => {
  await startSeed()
  setItemListControls({ typeFilter: 'fish', groupFilter: 'all', sort: 'name-asc' })
  const emptyByFilter = searchItems({ query: '', language: 'pt-BR' })
  expect(emptyByFilter.status === 'no-result' || !emptyByFilter.hits.some((hit) => hit.id === 'turnip')).toBe(
    true,
  )

  const named = searchItems({ query: 'nabo', language: 'pt-BR' })
  expect(named.status).toBe('no-result')
  expect(named.hits).toEqual([])
})
