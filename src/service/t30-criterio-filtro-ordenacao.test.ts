import { dirname, join } from 'node:path'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type {
  CatalogDocument,
  CatalogItem,
  GameTerm,
  ItemListControls,
  ItemPrice,
} from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { listInventory } from './inventory.ts'
import { DEFAULT_ITEM_LIST_CONTROLS } from './item-list.ts'
import { serializePlayerStateExport } from './personal-file.ts'
import { searchItems } from './search-items.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

function term(
  id: string,
  nameEn: string,
  namePtBr: string,
  kind: GameTerm['kind'] = 'item',
): GameTerm {
  return {
    id,
    kind,
    nameEn,
    namePtBr,
    ptBrStatus: 'confirmed',
    sourceId: 'game-text-fixture',
  }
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

function price(
  itemId: string,
  quality: string,
  amount: number | null,
  amountStatus = 'informed',
): ItemPrice {
  return {
    itemId,
    quality,
    amount,
    amountStatus,
    sourceId: 'wiki-fixture',
  }
}

function catalogFixture(): CatalogDocument {
  return {
    manifest: { catalogVersion: 't30-criterio', generatedAt: '2026-12-27' },
    sources: [],
    terms: [
      term('vegetable', 'Vegetable', 'Vegetal', 'item-type'),
      term('fruit', 'Fruit', 'Fruta', 'item-type'),
      term('any-organic', 'Any Organic', 'Qualquer orgânico', 'ingredient-group'),
      term('any-vegetable', 'Any vegetable', 'Qualquer vegetal', 'ingredient-group'),
      term('any-fruit', 'Any fruit', 'Qualquer fruta', 'ingredient-group'),
      term('any-fish', 'Any fish', 'Qualquer peixe', 'ingredient-group'),
      term('turnip', 'Turnip', 'Nabo'),
      term('banana', 'Banana', 'Banana'),
      term('shrimp', 'Shrimp', 'Camarão'),
      term('alpha-item', 'Zulu', 'Zulu'),
      term('beta-item', 'Zulu', 'Zulu'),
      term('mystery', 'Mystery', 'Mistério'),
      term('lonely', 'Lonely', 'Solitário'),
      term('amber', 'Amber', 'Âmbar'),
      term('relic', 'Relic', 'Relíquia'),
      term('unpriced', 'Unpriced', 'Sem preço'),
      term('cafe-plain', 'Cafe', 'Cafe'),
      term('cafe-accent', 'Café', 'Café'),
      term('apple-upper', 'Apple', 'Apple'),
      term('apple-lower', 'apple', 'apple'),
    ],
    items: [
      item('turnip'),
      item('banana'),
      item('shrimp'),
      item('alpha-item'),
      item('beta-item'),
      item('mystery'),
      item('lonely'),
      item('amber', { hasQuality: false }),
      item('relic', { sellable: false, hasQuality: false }),
      item('unpriced'),
      item('cafe-plain'),
      item('cafe-accent'),
      item('apple-upper'),
      item('apple-lower'),
    ],
    utensils: [],
    machines: [],
    masteries: [],
    icons: [],
    itemPrices: [
      price('turnip', 'basic', 40),
      price('turnip', 'silver', 52),
      price('banana', 'basic', 50),
      price('shrimp', 'basic', 35),
      price('alpha-item', 'basic', 10),
      price('beta-item', 'basic', 90),
      price('mystery', 'basic', 5),
      price('lonely', 'basic', 20),
      price('amber', 'single', 145),
      price('unpriced', 'basic', null, 'missing'),
      price('cafe-plain', 'basic', 8),
      price('cafe-accent', 'basic', 9),
      price('apple-upper', 'basic', 11),
      price('apple-lower', 'basic', 12),
    ],
    plantingFacts: [],
    recipes: [],
    recipeIngredients: [],
    ingredientGroups: [
      { id: 'any-organic', termId: 'any-organic' },
      { id: 'any-vegetable', termId: 'any-vegetable' },
      { id: 'any-fruit', termId: 'any-fruit' },
      { id: 'any-fish', termId: 'any-fish' },
    ],
    ingredientGroupMembers: [
      { groupId: 'any-organic', itemId: 'turnip' },
      { groupId: 'any-vegetable', itemId: 'turnip' },
      { groupId: 'any-organic', itemId: 'banana' },
      { groupId: 'any-fruit', itemId: 'banana' },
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

function searchIds(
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

function inventoryIds(
  controls: ItemListControls,
  inventory: Record<string, number>,
  query = '',
): string[] {
  return listInventory(
    catalogFixture(),
    personalState(inventory),
    'pt-BR',
    query,
    controls,
  ).map((entry) => entry.itemId)
}

const stocked: Record<string, number> = {
  turnip: 2,
  banana: 4,
  shrimp: 5,
  'alpha-item': 1,
  'beta-item': 1,
  mystery: 3,
  lonely: 1,
  amber: 1,
  relic: 1,
  unpriced: 1,
}

test('CA-PM-01.4: item com dois tipos publicados entra no filtro de cada tipo na Busca e no Inventário', () => {
  const fruitSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit' })
  const vegetableSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' })
  expect(fruitSearch).toContain('banana')
  expect(vegetableSearch).toContain('banana')
  expect(fruitSearch).not.toContain('turnip')
  expect(vegetableSearch).toContain('turnip')

  const fruitInventory = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit' },
    { banana: 2, turnip: 1 },
  )
  const vegetableInventory = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' },
    { banana: 2, turnip: 1, shrimp: 3 },
  )
  expect(fruitInventory).toEqual(['banana'])
  expect(vegetableInventory).toEqual(expect.arrayContaining(['banana', 'turnip', 'shrimp']))
})

test('CA-PM-01.15: item de dois grupos entra no filtro de cada grupo na Busca e no Inventário', () => {
  const organicSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-organic' })
  const vegetableSearch = searchIds({
    ...DEFAULT_ITEM_LIST_CONTROLS,
    groupFilter: 'any-vegetable',
  })
  const fruitSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-fruit' })
  const fishSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-fish' })

  expect(organicSearch).toEqual(expect.arrayContaining(['turnip', 'banana', 'shrimp']))
  expect(vegetableSearch).toContain('turnip')
  expect(vegetableSearch).not.toContain('banana')
  expect(vegetableSearch).not.toContain('shrimp')
  expect(fruitSearch).toContain('banana')
  expect(fruitSearch).not.toContain('turnip')
  expect(fishSearch).toContain('shrimp')
  expect(fishSearch).not.toContain('turnip')

  const organicInventory = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-organic' },
    stocked,
  )
  const vegetableInventory = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-vegetable' },
    stocked,
  )
  expect(organicInventory).toEqual(expect.arrayContaining(['turnip', 'banana', 'shrimp']))
  expect(vegetableInventory).toEqual(['turnip'])
})

test('CA-PM-01.16: Sem grupo lista só item sem grupo publicado e Todos não restringe', () => {
  const noGroupSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'no-group' })
  const allSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'all' })
  const noGroupInventory = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'no-group' },
    stocked,
  )

  expect(noGroupSearch).toEqual(
    expect.arrayContaining(['mystery', 'lonely', 'amber', 'relic', 'unpriced', 'alpha-item', 'beta-item']),
  )
  expect(noGroupSearch).not.toContain('turnip')
  expect(noGroupSearch).not.toContain('banana')
  expect(noGroupSearch).not.toContain('shrimp')
  expect(allSearch).toEqual(expect.arrayContaining(['turnip', 'mystery']))
  expect(noGroupInventory).not.toContain('turnip')
  expect(noGroupInventory).toContain('lonely')
})

test('CA-PM-01.5: Sem tipo lista só item sem Type e não entra no filtro de um tipo da wiki', () => {
  const noTypeSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'no-type' })
  const vegetableSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' })
  const noTypeInventory = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'no-type' },
    stocked,
  )
  const allTypeSearch = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'all' })

  expect(noTypeSearch).toEqual(
    expect.arrayContaining(['mystery', 'lonely', 'amber', 'relic', 'unpriced', 'alpha-item', 'beta-item']),
  )
  expect(noTypeSearch).not.toContain('turnip')
  expect(noTypeSearch).not.toContain('banana')
  expect(vegetableSearch).toContain('turnip')
  expect(vegetableSearch).not.toContain('mystery')
  expect(vegetableSearch).not.toContain('amber')
  expect(noTypeInventory).toContain('amber')
  expect(noTypeInventory).not.toContain('turnip')
  expect(allTypeSearch).toEqual(expect.arrayContaining(['turnip', 'mystery']))
})

function displayedNameTieBreakIds(
  rows: Array<{ id: string; name: string }>,
  direction: 'asc' | 'desc',
): string[] {
  const ordered = [...rows].sort((left, right) => {
    const byDisplayedName = left.name.localeCompare(right.name)
    if (byDisplayedName !== 0) {
      return byDisplayedName
    }
    return left.id.localeCompare(right.id)
  })
  const ids = ordered.map((row) => row.id)
  return direction === 'asc' ? ids : [...ids].reverse()
}

test('CA-PM-01.8: após ignorar maiúscula e acento, empate desempata pelo nome exibido e depois pelo id', () => {
  const accentAsc = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' },
    {},
    'caf',
  ).filter((id) => id === 'cafe-plain' || id === 'cafe-accent')
  const accentDesc = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-desc' },
    {},
    'caf',
  ).filter((id) => id === 'cafe-plain' || id === 'cafe-accent')
  expect(accentAsc).toEqual(['cafe-plain', 'cafe-accent'])
  expect(accentDesc).toEqual(['cafe-accent', 'cafe-plain'])

  const cafeStock = { 'cafe-plain': 1, 'cafe-accent': 1 }
  const accentInventoryAsc = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' },
    cafeStock,
    'caf',
  )
  const accentInventoryDesc = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-desc' },
    cafeStock,
    'caf',
  )
  expect(accentInventoryAsc).toEqual(['cafe-plain', 'cafe-accent'])
  expect(accentInventoryDesc).toEqual(['cafe-accent', 'cafe-plain'])

  const caseAsc = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' },
    {},
    'appl',
  ).filter((id) => id === 'apple-upper' || id === 'apple-lower')
  const caseDesc = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-desc' },
    {},
    'appl',
  ).filter((id) => id === 'apple-upper' || id === 'apple-lower')
  expect(caseAsc).toEqual(['apple-lower', 'apple-upper'])
  expect(caseDesc).toEqual(['apple-upper', 'apple-lower'])
})

test('CA-PM-01.8: Apple e apple desempatam pelo nome exibido quando o id inverteria a ordem', () => {
  const catalog = catalogFixture()
  catalog.terms.push(term('aaa-apple', 'Apple', 'Apple'), term('zzz-apple', 'apple', 'apple'))
  catalog.items.push(item('aaa-apple'), item('zzz-apple'))
  catalog.itemPrices.push(price('aaa-apple', 'basic', 13), price('zzz-apple', 'basic', 14))

  const rows = [
    { id: 'aaa-apple', name: 'Apple' },
    { id: 'zzz-apple', name: 'apple' },
  ]
  const expectedAsc = displayedNameTieBreakIds(rows, 'asc')
  const expectedDesc = displayedNameTieBreakIds(rows, 'desc')
  const idOrderAsc = ['aaa-apple', 'zzz-apple']

  expect(expectedAsc).not.toEqual(idOrderAsc)

  const searchAsc = searchItems({
    catalog,
    query: 'appl',
    language: 'pt-BR',
    personalState: personalState(),
    listControls: { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' },
  }).hits.map((hit) => hit.id)
  const searchDesc = searchItems({
    catalog,
    query: 'appl',
    language: 'pt-BR',
    personalState: personalState(),
    listControls: { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-desc' },
  }).hits.map((hit) => hit.id)
  const inventoryAsc = listInventory(
    catalog,
    personalState({ 'aaa-apple': 1, 'zzz-apple': 1 }),
    'pt-BR',
    'appl',
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' },
  ).map((entry) => entry.itemId)
  const inventoryDesc = listInventory(
    catalog,
    personalState({ 'aaa-apple': 1, 'zzz-apple': 1 }),
    'pt-BR',
    'appl',
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-desc' },
  ).map((entry) => entry.itemId)

  expect(searchAsc.filter((id) => id === 'aaa-apple' || id === 'zzz-apple')).toEqual(expectedAsc)
  expect(searchDesc.filter((id) => id === 'aaa-apple' || id === 'zzz-apple')).toEqual(expectedDesc)
  expect(inventoryAsc).toEqual(expectedAsc)
  expect(inventoryDesc).toEqual(expectedDesc)
})

test('CA-PM-01.8: empate de nome exibido desempata pelo id do item', () => {
  const searchTied = searchItems({
    catalog: catalogFixture(),
    query: 'zulu',
    language: 'pt-BR',
    personalState: personalState(),
    listControls: { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' },
  })
  const inventoryTied = listInventory(
    catalogFixture(),
    personalState({ 'alpha-item': 1, 'beta-item': 1 }),
    'pt-BR',
    'zulu',
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' },
  )

  expect(searchTied.hits.map((hit) => hit.displayName.text)).toEqual(['Zulu', 'Zulu'])
  expect(searchTied.hits.map((hit) => hit.id)).toEqual(['alpha-item', 'beta-item'])
  expect(inventoryTied.map((entry) => entry.displayName.text)).toEqual(['Zulu', 'Zulu'])
  expect(inventoryTied.map((entry) => entry.itemId)).toEqual(['alpha-item', 'beta-item'])
})

test('CA-PM-01.9: quantidade crescente e decrescente usam o estoque gravado', () => {
  const inventory = { turnip: 2, shrimp: 5, lonely: 1, banana: 2 }
  const searchAsc = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'quantity-asc' }, inventory)
  const searchDesc = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'quantity-desc' }, inventory)
  const inventoryAsc = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'quantity-asc' },
    inventory,
  )
  const inventoryDesc = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'quantity-desc' },
    inventory,
  )

  expect(searchAsc.indexOf('lonely')).toBeLessThan(searchAsc.indexOf('turnip'))
  expect(searchAsc.indexOf('turnip')).toBeLessThan(searchAsc.indexOf('shrimp'))
  expect(searchDesc.indexOf('shrimp')).toBeLessThan(searchDesc.indexOf('turnip'))
  expect(searchDesc.indexOf('turnip')).toBeLessThan(searchDesc.indexOf('lonely'))
  expect(inventoryAsc).toEqual(['lonely', 'banana', 'turnip', 'shrimp'])
  expect(inventoryDesc.indexOf('shrimp')).toBe(0)
  expect(inventoryDesc.at(-1)).toBe('lonely')
})

test('CA-PM-01.9: valor de venda usa preço base ou preço único, sem qualidade maior', () => {
  const priced = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-asc' },
    { shrimp: 1, turnip: 1, banana: 1, amber: 1 },
    '',
  ).filter((id) => ['shrimp', 'turnip', 'banana', 'amber'].includes(id))
  const pricedDesc = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-desc' },
    { shrimp: 1, turnip: 1, banana: 1, amber: 1 },
  ).filter((id) => ['shrimp', 'turnip', 'banana', 'amber'].includes(id))

  expect(priced).toEqual(['shrimp', 'turnip', 'banana', 'amber'])
  expect(pricedDesc).toEqual(['amber', 'banana', 'turnip', 'shrimp'])
})

test('CA-PM-01.9: item não vendável e item sem preço ficam por último nos dois sentidos', () => {
  const ids = {
    turnip: 1,
    shrimp: 1,
    amber: 1,
    relic: 1,
    unpriced: 1,
  }
  const searchAsc = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-asc' }, ids)
  const searchDesc = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-desc' }, ids)
  const inventoryAsc = inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-asc' }, ids)
  const inventoryDesc = inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-desc' }, ids)

  const lastTwoSearchAsc = searchAsc.slice(-2).sort()
  const lastTwoSearchDesc = searchDesc.slice(-2).sort()
  const lastTwoInventoryAsc = inventoryAsc.slice(-2).sort()
  const lastTwoInventoryDesc = inventoryDesc.slice(-2).sort()

  expect(lastTwoSearchAsc).toEqual(['relic', 'unpriced'])
  expect(lastTwoSearchDesc).toEqual(['relic', 'unpriced'])
  expect(searchAsc.indexOf('shrimp')).toBeLessThan(searchAsc.indexOf('relic'))
  expect(searchDesc.indexOf('amber')).toBeLessThan(searchDesc.indexOf('unpriced'))
  expect(lastTwoInventoryAsc).toEqual(['relic', 'unpriced'])
  expect(lastTwoInventoryDesc).toEqual(['relic', 'unpriced'])
  expect(inventoryAsc[0]).toBe('shrimp')
  expect(inventoryDesc[0]).toBe('amber')
})

test('CA-PM-01.10: busca, tipo e grupo se combinam e um controle não descarta o outro', () => {
  const searchCombined = searchIds(
    {
      typeFilter: 'vegetable',
      groupFilter: 'any-organic',
      sort: 'name-asc',
    },
    stocked,
    'nab',
  )
  const inventoryCombined = inventoryIds(
    {
      typeFilter: 'vegetable',
      groupFilter: 'any-organic',
      sort: 'quantity-desc',
    },
    stocked,
    'a',
  )
  const inventorySearchMiss = inventoryIds(
    {
      typeFilter: 'vegetable',
      groupFilter: 'any-fish',
      sort: 'name-asc',
    },
    stocked,
    'banana',
  )
  const searchTypeOnlyWouldKeepBanana = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit', groupFilter: 'any-organic' },
    stocked,
    'banana',
  )
  const searchGroupKeepsDualType = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable', groupFilter: 'any-fruit' },
    stocked,
    '',
  )
  const searchGroupDropsWrongType = searchIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit', groupFilter: 'any-vegetable' },
    stocked,
    '',
  )

  expect(searchCombined).toEqual(['turnip'])
  expect(inventoryCombined).toEqual(['shrimp', 'banana', 'turnip'])
  expect(inventorySearchMiss).toEqual([])
  expect(searchTypeOnlyWouldKeepBanana).toEqual(['banana'])
  expect(searchGroupKeepsDualType).toEqual(['banana'])
  expect(searchGroupDropsWrongType).toEqual([])
})

test('CA-PM-01.11: a exportação do estado pessoal não guarda filtro nem ordenação', () => {
  const exported = JSON.parse(
    serializePlayerStateExport(personalState({ turnip: 3, shrimp: 1 })),
  ) as Record<string, unknown>
  const keys = Object.keys(exported)

  expect(keys).not.toContain('typeFilter')
  expect(keys).not.toContain('groupFilter')
  expect(keys).not.toContain('sort')
  expect(keys).not.toContain('listControls')
  expect(keys).not.toContain('itemListControls')
  expect(exported.inventory).toEqual({ turnip: 3, shrimp: 1 })
})

test('CA-PM-01.15 no catálogo publicado: Nabo, Banana e Camarão entram nos dois grupos', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  const catalog = loaded.catalog
  const state = personalState({ turnip: 1, banana: 1, shrimp: 1 })
  const searchGroup = (groupFilter: string) =>
    searchItems({
      catalog,
      query: '',
      language: 'pt-BR',
      personalState: state,
      listControls: { ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter },
    }).hits.map((hit) => hit.id)
  const inventoryGroup = (groupFilter: string) =>
    listInventory(catalog, state, 'pt-BR', '', {
      ...DEFAULT_ITEM_LIST_CONTROLS,
      groupFilter,
    }).map((entry) => entry.itemId)

  expect(searchGroup('any-vegetable')).toContain('turnip')
  expect(searchGroup('any-organic')).toContain('turnip')
  expect(searchGroup('any-fruit')).toContain('banana')
  expect(searchGroup('any-organic')).toContain('banana')
  expect(searchGroup('any-fish')).toContain('shrimp')
  expect(searchGroup('any-organic')).toContain('shrimp')
  expect(inventoryGroup('any-vegetable')).toContain('turnip')
  expect(inventoryGroup('any-organic')).toEqual(expect.arrayContaining(['turnip', 'banana', 'shrimp']))
  expect(searchGroup('any-vegetable')).not.toContain('banana')
  expect(searchGroup('no-group')).not.toContain('turnip')
})

test('catálogo publicado: preço base do Nabo e preço único do Âmbar ordenam a lista', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  const catalog = loaded.catalog
  const state = personalState({ shrimp: 1, turnip: 1, banana: 1, amber: 1 })
  const asc = listInventory(catalog, state, 'pt-BR', '', {
    ...DEFAULT_ITEM_LIST_CONTROLS,
    sort: 'sell-value-asc',
  }).map((entry) => entry.itemId)
  const desc = listInventory(catalog, state, 'pt-BR', '', {
    ...DEFAULT_ITEM_LIST_CONTROLS,
    sort: 'sell-value-desc',
  }).map((entry) => entry.itemId)

  expect(asc).toEqual(['shrimp', 'turnip', 'banana', 'amber'])
  expect(desc).toEqual(['amber', 'banana', 'turnip', 'shrimp'])
})
