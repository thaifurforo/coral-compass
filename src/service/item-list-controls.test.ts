import { expect, test, vi } from 'vitest'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import type {
  CatalogDocument,
  CatalogItem,
  GameTerm,
  ItemListControls,
  ItemPrice,
} from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { listInventory } from './inventory.ts'
import { DEFAULT_ITEM_LIST_CONTROLS, sellValueForListSort, sortItemListRows } from './item-list.ts'
import { serializePlayerStateExport } from './personal-file.ts'
import { searchItems } from './search-items.ts'

const vegetableTypeTerm: GameTerm = {
  id: 'vegetable',
  kind: 'item-type',
  nameEn: 'Vegetable',
  namePtBr: 'Vegetal',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const fruitTypeTerm: GameTerm = {
  id: 'fruit',
  kind: 'item-type',
  nameEn: 'Fruit',
  namePtBr: 'Fruta',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const organicGroupTerm: GameTerm = {
  id: 'any-organic',
  kind: 'ingredient-group',
  nameEn: 'Any Organic',
  namePtBr: 'Qualquer orgânico',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const fishGroupTerm: GameTerm = {
  id: 'any-fish',
  kind: 'ingredient-group',
  nameEn: 'Any fish',
  namePtBr: 'Qualquer peixe',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const turnipTerm: GameTerm = {
  id: 'turnip',
  kind: 'item',
  nameEn: 'Turnip',
  namePtBr: 'Nabo',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const bananaTerm: GameTerm = {
  id: 'banana',
  kind: 'item',
  nameEn: 'Banana',
  namePtBr: 'Banana',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const shrimpTerm: GameTerm = {
  id: 'shrimp',
  kind: 'item',
  nameEn: 'Shrimp',
  namePtBr: 'Camarão',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const alphaTerm: GameTerm = {
  id: 'alpha-item',
  kind: 'item',
  nameEn: 'Zulu',
  namePtBr: 'Zulu',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const betaTerm: GameTerm = {
  id: 'beta-item',
  kind: 'item',
  nameEn: 'Zulu',
  namePtBr: 'Zulu',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const noTypeTerm: GameTerm = {
  id: 'mystery',
  kind: 'item',
  nameEn: 'Mystery',
  namePtBr: 'Mistério',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const noGroupTerm: GameTerm = {
  id: 'lonely',
  kind: 'item',
  nameEn: 'Lonely',
  namePtBr: 'Solitário',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const relicTerm: GameTerm = {
  id: 'relic',
  kind: 'item',
  nameEn: 'Relic',
  namePtBr: 'Relíquia',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

function item(id: string, overrides?: Partial<CatalogItem>): CatalogItem {
  return {
    id,
    termId: id,
    sellable: true,
    hasQuality: true,
    museumDonatable: false,
    ...overrides,
  }
}

function price(itemId: string, amount: number | null, amountStatus = 'informed'): ItemPrice {
  return {
    itemId,
    quality: 'basic',
    amount,
    amountStatus,
    sourceId: 'wiki-fixture',
  }
}

function catalogFixture(): CatalogDocument {
  return {
    manifest: { catalogVersion: 't30-fixture', generatedAt: '2026-12-27' },
    sources: [],
    terms: [
      vegetableTypeTerm,
      fruitTypeTerm,
      organicGroupTerm,
      fishGroupTerm,
      turnipTerm,
      bananaTerm,
      shrimpTerm,
      alphaTerm,
      betaTerm,
      noTypeTerm,
      noGroupTerm,
      relicTerm,
    ],
    items: [
      item('turnip'),
      item('banana'),
      item('shrimp'),
      item('alpha-item'),
      item('beta-item'),
      item('mystery'),
      item('lonely'),
      item('relic', { sellable: false, hasQuality: false }),
    ],
    utensils: [],
    machines: [],
    masteries: [],
    icons: [],
    itemPrices: [
      price('turnip', 35),
      price('shrimp', 120),
      price('alpha-item', 10),
      price('beta-item', 90),
      price('mystery', 5),
      price('lonely', 50),
    ],
    plantingFacts: [],
    recipes: [],
    recipeIngredients: [],
    ingredientGroups: [
      { id: 'any-organic', termId: 'any-organic' },
      { id: 'any-fish', termId: 'any-fish' },
      { id: 'any-vegetable', termId: 'any-vegetable' },
    ],
    ingredientGroupMembers: [
      { groupId: 'any-organic', itemId: 'turnip' },
      { groupId: 'any-vegetable', itemId: 'turnip' },
      { groupId: 'any-organic', itemId: 'shrimp' },
      { groupId: 'any-fish', itemId: 'shrimp' },
    ],
    itemTypes: [
      { id: 'vegetable', termId: 'vegetable' },
      { id: 'fruit', termId: 'fruit' },
    ],
    itemTypeMembers: [
      { itemId: 'turnip', typeId: 'vegetable' },
      { itemId: 'banana', typeId: 'fruit' },
      { itemId: 'banana', typeId: 'vegetable' },
      { itemId: 'shrimp', typeId: 'vegetable' },
    ],
    artisanUses: [],
    templeOfferings: [],
    offeringRequirements: [],
  }
}

test('ordenação por venda resolve cada item uma vez e preserva empates e ausências', () => {
  const catalog = catalogFixture()
  catalog.itemPrices.push(price('banana', 35))
  const names = { turnip: 'C', banana: 'B', shrimp: 'A', relic: 'D' }
  const rows = Object.entries(names).map(([itemId, text]) => ({
    itemId, quantity: 0, displayName: { text, language: 'en' as const, ptBrConfirmed: false, ptBrResolved: false },
  }))
  const findItem = vi.spyOn(catalog.items, 'find')
  const findPrice = vi.spyOn(catalog.itemPrices, 'find')
  const asc = ['banana', 'turnip', 'shrimp', 'relic']
  const desc = ['shrimp', 'banana', 'turnip', 'relic']
  for (const [direction, expected] of [['sell-value-asc', asc], ['sell-value-desc', desc]] as const) {
    findItem.mockClear()
    findPrice.mockClear()
    expect(sortItemListRows(rows, direction, catalog).map(({ itemId }) => itemId)).toEqual(expected)
    expect(findItem.mock.calls.length).toBeLessThanOrEqual(rows.length)
    expect(findPrice.mock.calls.length).toBeLessThanOrEqual(rows.length)
  }
})

function personalState(inventory: Record<string, number> = {}): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory,
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...defaultGiftPersonalFields(),
  }
}

function idsFromSearch(
  controls: ItemListControls,
  inventory: Record<string, number> = {},
  query = '',
): string[] {
  const result = searchItems({
    catalog: catalogFixture(),
    query,
    language: 'pt-BR',
    personalState: personalState(inventory),
    listControls: controls,
  })
  return result.hits.map((hit) => hit.id)
}

test('item com dois tipos publicados entra no filtro de cada tipo na Busca e no Inventário', () => {
  const fruitSearch = idsFromSearch({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit' })
  const vegetableSearch = idsFromSearch({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' })
  expect(fruitSearch).toContain('banana')
  expect(vegetableSearch).toContain('banana')
  expect(fruitSearch).not.toContain('turnip')

  const stock = { banana: 2, turnip: 1, shrimp: 3 }
  const fruitInventory = listInventory(
    catalogFixture(),
    personalState(stock),
    'pt-BR',
    '',
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit' },
  ).map((entry) => entry.itemId)
  const vegetableInventory = listInventory(
    catalogFixture(),
    personalState(stock),
    'pt-BR',
    '',
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' },
  ).map((entry) => entry.itemId)
  expect(fruitInventory).toEqual(['banana'])
  expect(vegetableInventory).toEqual(expect.arrayContaining(['banana', 'turnip', 'shrimp']))
})

test('Sem tipo lista apenas item sem Type publicado', () => {
  const noType = idsFromSearch({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'no-type' })
  expect(noType).toEqual(expect.arrayContaining(['mystery', 'lonely', 'relic', 'alpha-item', 'beta-item']))
  expect(noType).not.toContain('turnip')
  expect(noType).not.toContain('shrimp')
})

test('item com dois grupos entra no filtro de cada grupo', () => {
  const organic = idsFromSearch({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-organic' })
  expect(organic).toEqual(expect.arrayContaining(['turnip', 'shrimp']))
  const fish = idsFromSearch({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-fish' })
  expect(fish).toContain('shrimp')
  expect(fish).not.toContain('turnip')
  const vegetableGroup = idsFromSearch({
    ...DEFAULT_ITEM_LIST_CONTROLS,
    groupFilter: 'any-vegetable',
  })
  expect(vegetableGroup).toContain('turnip')
  expect(vegetableGroup).not.toContain('shrimp')
})

test('Sem grupo lista apenas item sem grupo publicado', () => {
  const noGroup = idsFromSearch({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'no-group' })
  expect(noGroup).toEqual(expect.arrayContaining(['mystery', 'lonely', 'relic', 'alpha-item', 'beta-item']))
  expect(noGroup).not.toContain('turnip')
  expect(noGroup).not.toContain('shrimp')
})

test('empate de nome exibido desempata pelo id do item', () => {
  const controls: ItemListControls = { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' }
  const result = searchItems({
    catalog: catalogFixture(),
    query: '',
    language: 'pt-BR',
    personalState: personalState(),
    listControls: controls,
  })
  const tied = result.hits.filter((hit) => hit.displayName.text === 'Zulu')
  expect(tied.map((hit) => hit.id)).toEqual(['alpha-item', 'beta-item'])
})

test('quantidade crescente e decrescente usam o estoque gravado', () => {
  const stock = { turnip: 2, shrimp: 5, lonely: 1 }
  const asc = listInventory(
    catalogFixture(),
    personalState(stock),
    'pt-BR',
    '',
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'quantity-asc' },
  ).map((entry) => entry.itemId)
  expect(asc.indexOf('lonely')).toBeLessThan(asc.indexOf('turnip'))
  expect(asc.indexOf('turnip')).toBeLessThan(asc.indexOf('shrimp'))

  const desc = listInventory(
    catalogFixture(),
    personalState(stock),
    'pt-BR',
    '',
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'quantity-desc' },
  ).map((entry) => entry.itemId)
  expect(desc.indexOf('shrimp')).toBeLessThan(desc.indexOf('turnip'))
})

test('valor de venda usa preço base e item não vendável fica por último', () => {
  const catalog = catalogFixture()
  expect(sellValueForListSort(catalog, 'turnip')).toBe(35)
  expect(sellValueForListSort(catalog, 'relic')).toBeNull()

  const asc = idsFromSearch(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-asc' },
    { turnip: 1, shrimp: 1, relic: 1, lonely: 1 },
  )
  expect(asc.at(-1)).toBe('relic')

  const desc = idsFromSearch(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-desc' },
    { turnip: 1, shrimp: 1, relic: 1, lonely: 1 },
  )
  expect(desc.at(-1)).toBe('relic')
  expect(desc.indexOf('shrimp')).toBeLessThan(desc.indexOf('relic'))
})

test('exportação não inclui filtro nem ordenação', () => {
  const exported = JSON.parse(serializePlayerStateExport(personalState({ turnip: 1 }))) as Record<
    string,
    unknown
  >
  expect(exported).not.toHaveProperty('typeFilter')
  expect(exported).not.toHaveProperty('groupFilter')
  expect(exported).not.toHaveProperty('sort')
  expect(exported).not.toHaveProperty('listControls')
  expect(exported).not.toHaveProperty('itemListControls')
})

test('busca, tipo, grupo e ordenação se combinam na mesma lista', () => {
  const combined = idsFromSearch(
    {
      typeFilter: 'vegetable',
      groupFilter: 'any-organic',
      sort: 'name-asc',
    },
    { turnip: 1, shrimp: 1, mystery: 1 },
    'nab',
  )
  expect(combined).toEqual(['turnip'])
})
