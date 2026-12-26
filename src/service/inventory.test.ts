import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'
import {
  applyInventoryQuantity,
  applyUtensilOwned,
  listInventory,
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
  ],
  items: [
    { id: 'turnip', termId: 'turnip', sellable: true, hasQuality: true, museumDonatable: false },
    { id: 'shrimp', termId: 'shrimp', sellable: true, hasQuality: true, museumDonatable: true },
  ],
  utensils: [
    { id: 'pot', termId: 'pot' },
    { id: 'skillet', termId: 'skillet' },
  ],
  icons: [
    { termId: 'turnip', assetPath: 'icons/turnip.png', iconStatus: 'informed', sourceId: 'wiki-turnip' },
    { termId: 'shrimp', assetPath: 'icons/shrimp.png', iconStatus: 'informed', sourceId: 'wiki-shrimp' },
    { termId: 'pot', assetPath: 'icons/pot.png', iconStatus: 'informed', sourceId: 'wiki-pot' },
    { termId: 'skillet', iconStatus: 'missing' },
  ],
  itemPrices: [],
  plantingFacts: [],
  recipes: [],
  recipeIngredients: [],
  ingredientGroups: [],
  ingredientGroupMembers: [],
  artisanUses: [],
  templeOfferings: [],
  offeringRequirements: [],
}

function emptyState(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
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
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...overrides,
  }
}

test('lista cada item do catálogo com nome, ícone e quantidade zero quando ausente', () => {
  const listed = listInventory(catalog, emptyState(), 'pt-BR')

  expect(listed.map((entry) => entry.itemId)).toEqual(['turnip', 'shrimp'])
  expect(listed[0]?.displayName.text).toBe('Turnip')
  expect(listed[0]?.quantity).toBe(0)
  expect(listed[0]?.icon).toEqual({ status: 'informed', path: '/catalog/icons/turnip.png' })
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
  expect(listInventory(catalog, result.state, 'pt-BR').find((entry) => entry.itemId === 'turnip')?.quantity).toBe(0)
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
