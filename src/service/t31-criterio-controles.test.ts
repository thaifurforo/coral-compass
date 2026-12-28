import { expect, test } from 'vitest'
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
import { listInventory, listMachines, listMasteries, listUtensils } from './inventory.ts'
import { DEFAULT_ITEM_LIST_CONTROLS } from './item-list.ts'
import {
  listPublishedIngredientGroupOptions,
  listPublishedItemTypeOptions,
} from './item-list-options.ts'
import { searchItems } from './search-items.ts'

function term(
  id: string,
  kind: GameTerm['kind'],
  nameEn: string,
  namePtBr: string | null,
): GameTerm {
  return {
    id,
    kind,
    nameEn,
    namePtBr,
    ptBrStatus: namePtBr ? 'confirmed' : 'unconfirmed',
    sourceId: 't31-fixture',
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

function price(itemId: string, amount: number | null, amountStatus = 'informed'): ItemPrice {
  return {
    itemId,
    quality: 'basic',
    amount,
    amountStatus,
    sourceId: 't31-fixture',
  }
}

function catalogFixture(): CatalogDocument {
  return {
    manifest: { catalogVersion: 't31-fixture', generatedAt: '2026-12-27' },
    sources: [],
    terms: [
      term('vegetable', 'item-type', 'Vegetable', null),
      term('fruit', 'item-type', 'Fruit', 'Fruta'),
      term('fish', 'item-type', 'Fish', null),
      term('any-organic', 'ingredient-group', 'Any Organic', 'Qualquer Produto Orgânico'),
      term('any-vegetable', 'ingredient-group', 'Any vegetable', 'Qualquer Vegetal'),
      term('any-fruit', 'ingredient-group', 'Any fruit', 'Qualquer Fruta'),
      term('any-gem', 'ingredient-group', 'Any gem', null),
      term('turnip', 'item', 'Turnip', 'Nabo'),
      term('banana', 'item', 'Banana', 'Banana'),
      term('shrimp', 'item', 'Shrimp', 'Camarão'),
      term('amber', 'item', 'Amber', 'Âmbar'),
      term('apple-jam', 'item', 'Apple jam', 'Geleia de maçã'),
      term('dual-crop', 'item', 'Dual crop', 'Cultivo duplo'),
    ],
    icons: [],
    items: [
      item('turnip'),
      item('banana'),
      item('shrimp'),
      item('amber', { hasQuality: false }),
      item('apple-jam', { sellable: false, hasQuality: false }),
      item('dual-crop'),
    ],
    recipes: [],
    recipeIngredients: [],
    utensils: [{ id: 'chef-knife', termId: 'chef-knife' }],
    machines: [{ id: 'aging-barrel', termId: 'aging-barrel' }],
    masteries: [{ id: 'farming', termId: 'farming' }],
    itemPrices: [
      price('turnip', 40),
      price('banana', 50),
      price('shrimp', 35),
      { itemId: 'amber', quality: 'single', amount: 145, amountStatus: 'informed', sourceId: 't31-fixture' },
      price('dual-crop', 20),
    ],
    plantingFacts: [],
    ingredientGroups: [
      { id: 'any-organic', termId: 'any-organic' },
      { id: 'any-vegetable', termId: 'any-vegetable' },
      { id: 'any-fruit', termId: 'any-fruit' },
      { id: 'any-gem', termId: 'any-gem' },
    ],
    ingredientGroupMembers: [
      { groupId: 'any-vegetable', itemId: 'turnip' },
      { groupId: 'any-organic', itemId: 'turnip' },
      { groupId: 'any-fruit', itemId: 'banana' },
      { groupId: 'any-organic', itemId: 'banana' },
      { groupId: 'any-gem', itemId: 'amber' },
      { groupId: 'any-vegetable', itemId: 'dual-crop' },
      { groupId: 'any-fruit', itemId: 'dual-crop' },
    ],
    itemTypes: [
      { id: 'fruit', termId: 'fruit' },
      { id: 'vegetable', termId: 'vegetable' },
      { id: 'fish', termId: 'fish' },
    ],
    itemTypeMembers: [
      { itemId: 'turnip', typeId: 'vegetable' },
      { itemId: 'banana', typeId: 'fruit' },
      { itemId: 'shrimp', typeId: 'fish' },
      { itemId: 'dual-crop', typeId: 'fruit' },
      { itemId: 'dual-crop', typeId: 'vegetable' },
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
  query = '',
  inventory: Record<string, number> = {},
): string[] {
  return searchItems({
    catalog: catalogFixture(),
    query,
    language: 'pt-BR',
    personalState: personalState(inventory),
    listControls: controls,
  }).hits.map((hit) => hit.id)
}

function inventoryIds(
  controls: ItemListControls,
  inventory: Record<string, number>,
  query = '',
): string[] {
  return listInventory(catalogFixture(), personalState(inventory), 'pt-BR', query, controls).map(
    (entry) => entry.itemId,
  )
}

const stocked = {
  turnip: 2,
  banana: 4,
  shrimp: 5,
  amber: 1,
  'apple-jam': 3,
  'dual-crop': 1,
}

test('CA-PM-01.3: opções de tipo saem do catálogo, uma escolha, com nome no idioma', () => {
  const typesPt = listPublishedItemTypeOptions(catalogFixture(), 'pt-BR')
  expect(typesPt.map((option) => option.id).sort()).toEqual(['fish', 'fruit', 'vegetable'])
  expect(typesPt.find((option) => option.id === 'fruit')?.displayName.text).toBe('Fruta')
  expect(typesPt.find((option) => option.id === 'fruit')?.displayName.ptBrConfirmed).toBe(true)

  const typesEn = listPublishedItemTypeOptions(catalogFixture(), 'en')
  expect(typesEn.find((option) => option.id === 'vegetable')?.displayName.text).toBe('Vegetable')
})

test('CA-PM-01.2 falha: tipo sem pt-BR confirmado devolve o inglês e marca o aviso', () => {
  const vegetable = listPublishedItemTypeOptions(catalogFixture(), 'pt-BR').find(
    (option) => option.id === 'vegetable',
  )
  expect(vegetable?.displayName.text).toBe('Vegetable')
  expect(vegetable?.displayName.ptBrConfirmed).toBe(false)
})

test('CA-PM-01.18: opções de grupo usam o texto do jogo e o inglês quando falta confirmação', () => {
  const groupsPt = listPublishedIngredientGroupOptions(catalogFixture(), 'pt-BR')
  expect(groupsPt.find((option) => option.id === 'any-vegetable')?.displayName.text).toBe(
    'Qualquer Vegetal',
  )
  const gem = groupsPt.find((option) => option.id === 'any-gem')
  expect(gem?.displayName.text).toBe('Any gem')
  expect(gem?.displayName.ptBrConfirmed).toBe(false)
})

test('CA-PM-01.3 limite: catálogo sem tipo nem grupo devolve lista vazia de opções', () => {
  const empty = catalogFixture()
  empty.itemTypes = []
  empty.ingredientGroups = []
  expect(listPublishedItemTypeOptions(empty, 'pt-BR')).toEqual([])
  expect(listPublishedIngredientGroupOptions(empty, 'en')).toEqual([])
})

test('CA-PM-01.5: Todos não restringe; Sem tipo lista só item sem Type', () => {
  const all = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'all' })
  expect(all).toEqual(expect.arrayContaining(['turnip', 'amber', 'apple-jam']))

  const noType = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'no-type' })
  expect(noType).toEqual(expect.arrayContaining(['amber', 'apple-jam']))
  expect(noType).not.toContain('turnip')
  expect(noType).not.toContain('banana')

  const vegetable = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' })
  expect(vegetable).toContain('turnip')
  expect(vegetable).not.toContain('amber')
})

test('CA-PM-01.5 falha: item com Type da wiki não entra em Sem tipo', () => {
  const noTypeInventory = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'no-type' },
    stocked,
  )
  expect(noTypeInventory).toContain('amber')
  expect(noTypeInventory).not.toContain('turnip')
  expect(noTypeInventory).not.toContain('shrimp')
})

test('CA-PM-01.16: Sem grupo lista só item sem grupo; Todos inclui quem tem grupo', () => {
  const noGroup = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'no-group' })
  expect(noGroup).toEqual(expect.arrayContaining(['shrimp', 'apple-jam']))
  expect(noGroup).not.toContain('turnip')
  expect(noGroup).not.toContain('banana')

  const all = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'all' })
  expect(all).toEqual(expect.arrayContaining(['turnip', 'apple-jam']))
})

test('CA-PM-01.16 falha: membro de grupo publicado não entra em Sem grupo', () => {
  const noGroupInventory = inventoryIds(
    { ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'no-group' },
    stocked,
  )
  expect(noGroupInventory).toContain('apple-jam')
  expect(noGroupInventory).not.toContain('turnip')
  expect(noGroupInventory).not.toContain('amber')
})

test('CA-PM-01.4: item de dois tipos entra no filtro de cada tipo na Busca e no Inventário', () => {
  expect(searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit' })).toContain('dual-crop')
  expect(searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' })).toContain('dual-crop')
  expect(
    inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit' }, stocked),
  ).toContain('dual-crop')
  expect(
    inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' }, stocked),
  ).toContain('dual-crop')
})

test('CA-PM-01.4 falha: item de dois tipos não entra no filtro de um terceiro tipo', () => {
  expect(searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fish' })).not.toContain('dual-crop')
  expect(searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fruit' })).not.toContain('turnip')
})

test('CA-PM-01.15: item de dois grupos entra no filtro de cada grupo', () => {
  expect(searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-vegetable' })).toContain(
    'turnip',
  )
  expect(searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-organic' })).toContain('turnip')
  expect(
    inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-vegetable' }, stocked),
  ).toContain('turnip')
  expect(
    inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-organic' }, stocked),
  ).toContain('turnip')
})

test('CA-PM-01.15 falha: nabo não entra no grupo de fruta', () => {
  expect(searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, groupFilter: 'any-fruit' })).not.toContain(
    'turnip',
  )
})

test('CA-PM-01.10: busca, tipo, grupo e ordenação combinam na mesma lista', () => {
  const combined = searchIds(
    {
      typeFilter: 'vegetable',
      groupFilter: 'any-organic',
      sort: 'name-desc',
    },
    'nabo',
  )
  expect(combined).toEqual(['turnip'])

  const inventoryCombined = inventoryIds(
    {
      typeFilter: 'vegetable',
      groupFilter: 'any-vegetable',
      sort: 'quantity-desc',
    },
    stocked,
    'nabo',
  )
  expect(inventoryCombined).toEqual(['turnip'])
})

test('CA-PM-01.10 falha: busca de nabo com tipo Fish zera a lista', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'nabo',
    language: 'pt-BR',
    personalState: personalState(stocked),
    listControls: { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'fish' },
  })
  expect(result.status).toBe('no-result')
  expect(result.hits).toEqual([])
})

test('CA-PM-01.10 limite: busca de banana com tipo Fruit e grupo Any fruit permanece', () => {
  expect(
    searchIds(
      { typeFilter: 'fruit', groupFilter: 'any-fruit', sort: 'name-asc' },
      'banana',
    ),
  ).toEqual(['banana'])
})

test('CA-PM-01.9: as seis ordenações valem na Busca e no Inventário', () => {
  const ids = ['turnip', 'banana', 'shrimp', 'amber']
  const inventory = { turnip: 2, banana: 4, shrimp: 5, amber: 1 }

  const nameAsc = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-asc' }).filter((id) =>
    ids.includes(id),
  )
  const nameDesc = searchIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'name-desc' }).filter((id) =>
    ids.includes(id),
  )
  expect(nameAsc).toEqual(['amber', 'banana', 'shrimp', 'turnip'])
  expect(nameDesc).toEqual(['turnip', 'shrimp', 'banana', 'amber'])

  expect(
    inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'quantity-asc' }, inventory),
  ).toEqual(['amber', 'turnip', 'banana', 'shrimp'])
  expect(
    inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'quantity-desc' }, inventory),
  ).toEqual(['shrimp', 'banana', 'turnip', 'amber'])

  expect(
    inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-asc' }, inventory),
  ).toEqual(['shrimp', 'turnip', 'banana', 'amber'])
  expect(
    inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-desc' }, inventory),
  ).toEqual(['amber', 'banana', 'turnip', 'shrimp'])
})

test('CA-PM-01.9 falha: item sem preço fica por último nos dois sentidos de valor', () => {
  const inventory = { turnip: 1, 'apple-jam': 1, shrimp: 1 }
  const asc = inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-asc' }, inventory)
  const desc = inventoryIds({ ...DEFAULT_ITEM_LIST_CONTROLS, sort: 'sell-value-desc' }, inventory)
  expect(asc.at(-1)).toBe('apple-jam')
  expect(desc.at(-1)).toBe('apple-jam')
})

test('CA-PM-01.9 limite: A a Z é o padrão quando o controle omite a ordenação', () => {
  const names = searchItems({
    catalog: catalogFixture(),
    query: '',
    language: 'pt-BR',
    personalState: personalState(),
  }).hits.map((hit) => hit.displayName.text)
  const sorted = [...names].sort((left, right) =>
    left.localeCompare(right, 'pt-BR', { sensitivity: 'base' }),
  )
  expect(names).toEqual(sorted)
})

test('CA-PM-01.13: utensílio, máquina e Domínio não entram na lista filtrada de itens', () => {
  const catalog = catalogFixture()
  const state = personalState(stocked)
  const filtered = listInventory(
    catalog,
    state,
    'pt-BR',
    '',
    { ...DEFAULT_ITEM_LIST_CONTROLS, typeFilter: 'vegetable' },
  ).map((entry) => entry.itemId)

  expect(filtered).not.toContain('chef-knife')
  expect(filtered).not.toContain('aging-barrel')
  expect(filtered).not.toContain('farming')

  expect(listUtensils(catalog, state, 'pt-BR').map((entry) => entry.utensilId)).toEqual([
    'chef-knife',
  ])
  expect(listMachines(catalog, state, 'pt-BR').map((entry) => entry.machineId)).toEqual([
    'aging-barrel',
  ])
  expect(listMasteries(catalog, state, 'pt-BR').map((entry) => entry.masteryId)).toEqual(['farming'])
})

test('CA-PM-01.13 falha: filtrar tipo vegetable não esvazia utensílios, máquinas e Domínio', () => {
  const catalog = catalogFixture()
  const state = personalState({ turnip: 1 })
  expect(listUtensils(catalog, state, 'pt-BR')).toHaveLength(1)
  expect(listMachines(catalog, state, 'en')).toHaveLength(1)
  expect(listMasteries(catalog, state, 'pt-BR')).toHaveLength(1)
})

test('CA-PM-01.13 limite: Todos no tipo e no grupo ainda deixa as três listas laterais intactas', () => {
  const catalog = catalogFixture()
  const state = personalState(stocked)
  const items = inventoryIds(DEFAULT_ITEM_LIST_CONTROLS, stocked)
  expect(items).toEqual(expect.arrayContaining(['turnip', 'banana']))
  expect(listUtensils(catalog, state, 'pt-BR')[0]?.utensilId).toBe('chef-knife')
  expect(listMachines(catalog, state, 'pt-BR')[0]?.machineId).toBe('aging-barrel')
  expect(listMasteries(catalog, state, 'pt-BR')[0]?.masteryId).toBe('farming')
})
