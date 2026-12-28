import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { withDefaultGiftFields } from './gift-scope.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import {
  applyInventoryQuantity,
  applyMachineOwned,
  applyMasteryLevel,
  applyUtensilOwned,
  listInventory,
  listMachines,
  listMasteries,
  listUtensils,
} from './inventory.ts'

const catalog: CatalogDocument = {
  manifest: { catalogVersion: 'seed-0.1.1', generatedAt: '2026-12-26' },
  sources: [],
  terms: [
    {
      id: 'turnip',
      kind: 'item',
      nameEn: 'Turnip',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'shrimp',
      kind: 'item',
      nameEn: 'Shrimp',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-shrimp',
    },
    {
      id: 'pot',
      kind: 'utensil',
      nameEn: 'Pot',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-pot',
    },
    {
      id: 'skillet',
      kind: 'utensil',
      nameEn: 'Skillet',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-skillet',
    },
    {
      id: 'furnace',
      kind: 'machine',
      nameEn: 'Furnace',
      namePtBr: 'Fornalha',
      ptBrStatus: 'confirmed',
      sourceId: 'game-furnace',
    },
    {
      id: 'mason-jar',
      kind: 'machine',
      nameEn: 'Mason jar',
      namePtBr: 'Pote de conserva',
      ptBrStatus: 'confirmed',
      sourceId: 'game-mason-jar',
    },
    {
      id: 'farming',
      kind: 'mastery',
      nameEn: 'Farming',
      namePtBr: 'Agricultura',
      ptBrStatus: 'confirmed',
      sourceId: 'game-farming',
    },
    {
      id: 'mining',
      kind: 'mastery',
      nameEn: 'Mining',
      namePtBr: 'Mineração',
      ptBrStatus: 'confirmed',
      sourceId: 'game-mining',
    },
    {
      id: 'kiln',
      kind: 'item',
      nameEn: 'Kiln',
      namePtBr: 'Forno',
      ptBrStatus: 'confirmed',
      sourceId: 'game-kiln',
    },
    {
      id: 'oven-item',
      kind: 'item',
      nameEn: 'Oven',
      namePtBr: 'Forno',
      ptBrStatus: 'confirmed',
      sourceId: 'game-oven',
    },
  ],
  items: [
    { id: 'turnip', termId: 'turnip', sellable: true, hasQuality: true, museumDonatable: false },
    { id: 'shrimp', termId: 'shrimp', sellable: true, hasQuality: true, museumDonatable: true },
    { id: 'kiln', termId: 'kiln', sellable: true, hasQuality: false, museumDonatable: false },
    { id: 'oven-item', termId: 'oven-item', sellable: true, hasQuality: false, museumDonatable: false },
  ],
  utensils: [
    { id: 'pot', termId: 'pot' },
    { id: 'skillet', termId: 'skillet' },
  ],
  machines: [
    { id: 'furnace', termId: 'furnace' },
    { id: 'mason-jar', termId: 'mason-jar' },
  ],
  masteries: [
    { id: 'farming', termId: 'farming' },
    { id: 'mining', termId: 'mining' },
  ],
  icons: [
    { termId: 'turnip', assetPath: 'icons/turnip.png', iconStatus: 'informed', sourceId: 'wiki-turnip' },
    { termId: 'shrimp', assetPath: 'icons/shrimp.png', iconStatus: 'informed', sourceId: 'wiki-shrimp' },
    { termId: 'pot', assetPath: 'icons/pot.png', iconStatus: 'informed', sourceId: 'wiki-pot' },
    { termId: 'skillet', iconStatus: 'missing' },
    { termId: 'furnace', assetPath: 'icons/furnace.png', iconStatus: 'informed', sourceId: 'wiki-furnace' },
    { termId: 'mason-jar', assetPath: 'icons/mason-jar.png', iconStatus: 'informed', sourceId: 'wiki-mason-jar' },
  ],
  itemPrices: [],
  plantingFacts: [],
  recipes: [],
  recipeIngredients: [],
  ingredientGroups: [],
  ingredientGroupMembers: [],
  itemTypes: [],
  itemTypeMembers: [],
  artisanUses: [],
  templeOfferings: [],
  offeringRequirements: [],
}

function emptyState(overrides: Partial<PlayerState> = {}): PlayerState {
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

test('inventário sem estoque devolve lista vazia na busca por nome', () => {
  expect(listInventory(catalog, emptyState(), 'pt-BR', 'turnip')).toEqual([])
})

test('inventário lista item com nome, ícone e quantidade quando há estoque', () => {
  const listed = listInventory(catalog, emptyState({ inventory: { turnip: 2 } }), 'pt-BR', 'turnip')

  expect(listed.map((entry) => entry.itemId)).toEqual(['turnip'])
  expect(listed[0]?.displayName.text).toBe('Turnip')
  expect(listed[0]?.quantity).toBe(2)
  expect(listed[0]?.icon).toEqual({ status: 'informed', path: '/catalog/icons/turnip.png' })
})

test('a busca do inventário desempata nomes iguais em pt-BR com o nome em inglês', () => {
  const withStock = emptyState({ inventory: { kiln: 1, 'oven-item': 1 } })
  const listed = listInventory(catalog, withStock, 'pt-BR', 'Forno')

  expect(listed.map((entry) => entry.itemId).sort()).toEqual(['kiln', 'oven-item'])
  expect(listed.map((entry) => entry.displayName.text).sort()).toEqual(['Forno (Kiln)', 'Forno (Oven)'])
})

test('campo vazio no inventário lista só o estoque', () => {
  expect(listInventory(catalog, emptyState(), 'pt-BR', '').map((entry) => entry.itemId)).toEqual([])
  expect(listInventory(catalog, emptyState(), 'pt-BR', '   ').map((entry) => entry.itemId)).toEqual([])
  expect(
    listInventory(catalog, emptyState({ inventory: { turnip: 1, shrimp: 2 } }), 'pt-BR', '').map(
      (entry) => entry.itemId,
    ),
  ).toEqual(['shrimp', 'turnip'])
})

test('filtra o inventário pelo nome em inglês a partir da primeira letra, sem diferenciar maiúsculas', () => {
  const listed = listInventory(catalog, emptyState({ inventory: { turnip: 1 } }), 'en', 'T')

  expect(listed.map((entry) => entry.itemId)).toEqual(['turnip'])
})

test('filtra o inventário pelo nome em pt-BR confirmado', () => {
  const withPtBr: CatalogDocument = {
    ...catalog,
    terms: catalog.terms.map((term) =>
      term.id === 'turnip' ? { ...term, namePtBr: 'Nabo', ptBrStatus: 'confirmed' } : term,
    ),
  }

  const stocked = emptyState({ inventory: { turnip: 1 } })
  expect(listInventory(withPtBr, stocked, 'pt-BR', 'nab').map((entry) => entry.itemId)).toEqual(['turnip'])
  expect(listInventory(withPtBr, stocked, 'en', 'nabo').map((entry) => entry.itemId)).toEqual(['turnip'])
})

test('busca de inventário sem resultado devolve lista vazia e não inventa item', () => {
  expect(listInventory(catalog, emptyState(), 'pt-BR', 'xyzzy')).toEqual([])
})

test('lista cada utensílio do catálogo com nome, ícone e posse', () => {
  const listed = listUtensils(catalog, emptyState({ ownedUtensils: ['pot'] }), 'pt-BR')

  expect(listed.map((entry) => entry.utensilId)).toEqual(['pot', 'skillet'])
  expect(listed[0]?.displayName.text).toBe('Pot')
  expect(listed[0]?.owned).toBe(true)
  expect(listed[1]?.owned).toBe(false)
  expect(listed[1]?.icon).toEqual({ status: 'missing' })
})

test('grava uma quantidade inteira maior ou igual a zero, sem separar qualidade', () => {
  const result = applyInventoryQuantity(catalog, emptyState(), 'turnip', 4)

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }
  expect(result.state.inventory).toEqual({ turnip: 4 })
  expect(Object.keys(result.state.inventory)).toEqual(['turnip'])
})

test('quantidade zero tira o item do estoque', () => {
  const withStock = emptyState({ inventory: { turnip: 3, shrimp: 1 } })
  const result = applyInventoryQuantity(catalog, withStock, 'turnip', 0)

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }
  expect(result.state.inventory).toEqual({ shrimp: 1 })
  expect(listInventory(catalog, result.state, 'pt-BR', 'turnip')).toEqual([])
})

test('recusa quantidade que não seja inteiro maior ou igual a zero e mantém o estoque', () => {
  const current = emptyState({ inventory: { turnip: 2 } })

  for (const quantity of [-1, 1.5, Number.NaN, Number.POSITIVE_INFINITY, '3', '', '1.2', null]) {
    const result = applyInventoryQuantity(catalog, current, 'turnip', quantity)
    expect(result.ok).toBe(false)
    if (result.ok) {
      return
    }
    expect(result.error.message.length).toBeGreaterThan(0)
    expect(current.inventory).toEqual({ turnip: 2 })
  }
})

test('lista cada máquina do catálogo com nome, ícone e posse', () => {
  const listed = listMachines(catalog, emptyState({ ownedMachines: ['furnace'] }), 'pt-BR')

  expect(listed.map((entry) => entry.machineId)).toEqual(['furnace', 'mason-jar'])
  expect(listed[0]?.displayName.text).toBe('Fornalha')
  expect(listed[0]?.owned).toBe(true)
  expect(listed[1]?.owned).toBe(false)
})

test('lista cada Domínio do catálogo com nome e nível não informado', () => {
  const listed = listMasteries(catalog, emptyState(), 'pt-BR')

  expect(listed.map((entry) => entry.masteryId)).toEqual(['farming', 'mining'])
  expect(listed[0]?.displayName.text).toBe('Agricultura')
  expect(listed[0]?.level).toBeNull()
})

test('marca e desmarca máquina possuída', () => {
  const marked = applyMachineOwned(catalog, emptyState(), 'furnace', true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  expect(marked.state.ownedMachines).toEqual(['furnace'])

  const unmarked = applyMachineOwned(catalog, marked.state, 'furnace', false)
  expect(unmarked.ok).toBe(true)
  if (!unmarked.ok) {
    return
  }
  expect(unmarked.state.ownedMachines).toEqual([])
})

test('grava nível de Domínio de 0 a 10 ou deixa não informado', () => {
  const informed = applyMasteryLevel(catalog, emptyState(), 'farming', 4)
  expect(informed.ok).toBe(true)
  if (!informed.ok) {
    return
  }
  expect(informed.state.masteryLevels.farming).toBe(4)

  const cleared = applyMasteryLevel(catalog, informed.state, 'farming', null)
  expect(cleared.ok).toBe(true)
  if (!cleared.ok) {
    return
  }
  expect(cleared.state.masteryLevels.farming).toBeNull()

  for (const level of [-1, 11, 1.5, '3', '']) {
    const rejected = applyMasteryLevel(catalog, informed.state, 'farming', level)
    expect(rejected.ok).toBe(false)
    if (rejected.ok) {
      return
    }
    expect(informed.state.masteryLevels.farming).toBe(4)
  }
})

test('marca e desmarca utensílio possuído', () => {
  const marked = applyUtensilOwned(catalog, emptyState(), 'pot', true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  expect(marked.state.ownedUtensils).toEqual(['pot'])

  const unmarked = applyUtensilOwned(catalog, marked.state, 'pot', false)
  expect(unmarked.ok).toBe(true)
  if (!unmarked.ok) {
    return
  }
  expect(unmarked.state.ownedUtensils).toEqual([])
})
