import { expect, test } from 'vitest'
import type { CatalogDocument } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { withDefaultGiftFields } from './gift-scope.ts'
import { listPlantings } from './plantings.ts'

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
      id: 'cauliflower',
      kind: 'item',
      nameEn: 'Cauliflower',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-cauliflower',
    },
    {
      id: 'season-spring',
      kind: 'season',
      nameEn: 'Spring',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'town-rank-f',
      kind: 'town-rank',
      nameEn: 'F',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'quality-basic',
      kind: 'quality',
      nameEn: 'Basic',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-produce-quality',
    },
  ],
  icons: [
    { termId: 'turnip', assetPath: 'icons/turnip.png', iconStatus: 'informed', sourceId: 'wiki-turnip' },
    {
      termId: 'cauliflower',
      assetPath: 'icons/cauliflower.png',
      iconStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
  ],
  items: [
    { id: 'turnip', termId: 'turnip', sellable: true, hasQuality: true, museumDonatable: false },
    { id: 'cauliflower', termId: 'cauliflower', sellable: true, hasQuality: true, museumDonatable: false },
  ],
  utensils: [],
  machines: [],
  masteries: [],
  itemPrices: [
    { itemId: 'turnip', quality: 'basic', amount: 40, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    { itemId: 'turnip', quality: 'bronze', amount: 46, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    { itemId: 'turnip', quality: 'silver', amount: 52, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    { itemId: 'turnip', quality: 'gold', amount: 60, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    { itemId: 'turnip', quality: 'osmium', amount: 80, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    {
      itemId: 'cauliflower',
      quality: 'basic',
      amount: 175,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
    {
      itemId: 'cauliflower',
      quality: 'bronze',
      amount: 201,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
    {
      itemId: 'cauliflower',
      quality: 'silver',
      amount: 228,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
    {
      itemId: 'cauliflower',
      quality: 'gold',
      amount: 263,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
    {
      itemId: 'cauliflower',
      quality: 'osmium',
      amount: 350,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
  ],
  plantingFacts: [
    {
      itemId: 'turnip',
      cropKind: 'land',
      growthDays: 4,
      growthDaysStatus: 'informed',
      regrows: false,
      regrowIntervalDays: null,
      seasons: 'spring',
      townRankRequired: 'F',
      sourceId: 'wiki-turnip',
    },
    {
      itemId: 'cauliflower',
      cropKind: 'land',
      growthDays: 10,
      growthDaysStatus: 'informed',
      regrows: false,
      regrowIntervalDays: null,
      seasons: 'spring',
      townRankRequired: 'F',
      sourceId: 'wiki-cauliflower',
    },
  ],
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

function state(overrides: Partial<PlayerState> = {}): PlayerState {
  return withDefaultGiftFields({
    schemaVersion: 1,
    language: 'pt-BR',
    day: 20,
    season: 'spring',
    year: 1,
    townRank: 'F',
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

test('sem data válida, o calendário pede a data e não lista plantio', () => {
  const listed = listPlantings(catalog, state({ day: null, season: null, year: null, townRank: null }), 'pt-BR')

  expect(listed.needsDate).toBe(true)
  expect(listed.viable).toEqual([])
  expect(listed.unviable).toEqual([])
})

test('no dia 20, a cultura de 4 dias é viável e a de 10 dias é inviável', () => {
  const listed = listPlantings(catalog, state(), 'pt-BR')
  const turnip = listed.viable.find((row) => row.itemId === 'turnip')
  const cauliflower = listed.unviable.find((row) => row.itemId === 'cauliflower')

  expect(listed.needsDate).toBe(false)
  expect(turnip?.harvestDay).toBe(24)
  expect(turnip?.reason).toContain('20')
  expect(turnip?.reason).toContain('24')
  expect(cauliflower?.harvestDay).toBe(30)
  expect(cauliflower?.reason).toContain('30')
  expect(listed.viable.some((row) => row.itemId === 'cauliflower')).toBe(false)
})

test('a regra D+N marca viável só quando a colheita cabe até o dia 28', () => {
  const day24 = listPlantings(catalog, state({ day: 24 }), 'pt-BR')
  const day25 = listPlantings(catalog, state({ day: 25 }), 'pt-BR')

  expect(day24.viable.some((row) => row.itemId === 'turnip')).toBe(true)
  expect(day25.unviable.some((row) => row.itemId === 'turnip')).toBe(true)
})

test('a lista mostra fatos, ícone e preço, sem lucro', () => {
  const listed = listPlantings(catalog, state(), 'pt-BR')
  const turnip = listed.viable.find((row) => row.itemId === 'turnip')
  const serialized = JSON.stringify(listed)

  expect(turnip?.displayName.text).toBe('Turnip')
  expect(turnip?.icon).toEqual({ status: 'informed', path: '/catalog/icons/turnip.png' })
  expect(turnip?.growthDays).toBe(4)
  expect(turnip?.prices.find((price) => price.quality === 'basic')?.amount).toBe(40)
  expect(serialized.toLowerCase()).not.toContain('lucro')
  expect(serialized.toLowerCase()).not.toContain('profit')
  expect(serialized.toLowerCase()).not.toContain('ranking')
})

test('rank abaixo do exigido marca a semente como bloqueada e não a remove', () => {
  const lockedCatalog: CatalogDocument = {
    ...catalog,
    terms: [
      ...catalog.terms,
      {
        id: 'town-rank-c',
        kind: 'town-rank',
        nameEn: 'C',
        namePtBr: null,
        ptBrStatus: 'unconfirmed',
        sourceId: 'wiki-turnip',
      },
    ],
    plantingFacts: catalog.plantingFacts.map((fact) =>
      fact.itemId === 'cauliflower' ? { ...fact, townRankRequired: 'C' } : fact,
    ),
  }

  const listed = listPlantings(lockedCatalog, state({ townRank: 'F' }), 'pt-BR')
  const cauliflower = [...listed.viable, ...listed.unviable].find((row) => row.itemId === 'cauliflower')

  expect(cauliflower).toBeDefined()
  expect(cauliflower?.seedLocked).toBe(true)
  expect(cauliflower?.seedLockedLabel).toBe('Semente ainda bloqueada pelo Town Rank.')
})
