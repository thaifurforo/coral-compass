import { expect, test } from 'vitest'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import type { CatalogDocument, CatalogItem, GameIcon, GameTerm } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { searchItems } from './search-items.ts'

const turnipTerm: GameTerm = {
  id: 'turnip',
  kind: 'item',
  nameEn: 'Turnip',
  namePtBr: 'Nabo-fixture',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const editorialTerm: GameTerm = {
  id: 'editorial-fixture', kind: 'item', nameEn: 'Fixture', namePtBr: 'Nome editorial',
  ptBrStatus: 'editorial-approved', sourceId: 'wiki-fixture', ptBrSourceId: 'editorial-fixture', ptBrReference: 'Referência fixture',
}

const cauliflowerTerm: GameTerm = {
  id: 'cauliflower',
  kind: 'item',
  nameEn: 'Cauliflower',
  namePtBr: null,
  ptBrStatus: 'unconfirmed',
  sourceId: 'wiki-cauliflower',
}

const shrimpTerm: GameTerm = {
  id: 'shrimp',
  kind: 'item',
  nameEn: 'Shrimp',
  namePtBr: null,
  ptBrStatus: 'unconfirmed',
  sourceId: 'wiki-shrimp',
}

const potTerm: GameTerm = {
  id: 'pot',
  kind: 'utensil',
  nameEn: 'Pot',
  namePtBr: null,
  ptBrStatus: 'unconfirmed',
  sourceId: 'wiki-pot',
}

const turnipItem: CatalogItem = {
  id: 'turnip',
  termId: 'turnip',
  sellable: true,
  hasQuality: true,
  museumDonatable: false,
}

const cauliflowerItem: CatalogItem = {
  id: 'cauliflower',
  termId: 'cauliflower',
  sellable: true,
  hasQuality: true,
  museumDonatable: false,
}

const editorialItem: CatalogItem = {
  id: 'editorial-fixture', termId: 'editorial-fixture', sellable: true, hasQuality: false, museumDonatable: false,
}

const shrimpItem: CatalogItem = {
  id: 'shrimp',
  termId: 'shrimp',
  sellable: true,
  hasQuality: true,
  museumDonatable: true,
}

const icons: GameIcon[] = [
  {
    termId: 'turnip',
    assetPath: 'icons/turnip.png',
    iconStatus: 'informed',
    sourceId: 'wiki-turnip',
  },
  {
    termId: 'cauliflower',
    assetPath: 'icons/cauliflower.png',
    iconStatus: 'informed',
    sourceId: 'wiki-cauliflower',
  },
  {
    termId: 'shrimp',
    iconStatus: 'missing',
  },
]

function catalogFixture(overrides?: Partial<CatalogDocument>): CatalogDocument {
  return {
    manifest: { catalogVersion: 'seed-0.1.1', generatedAt: '2026-12-26' },
    sources: [],
    terms: [turnipTerm, editorialTerm, cauliflowerTerm, shrimpTerm, potTerm],
    items: [turnipItem, editorialItem, cauliflowerItem, shrimpItem],
    utensils: [],
    machines: [],
    masteries: [],
    icons,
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
    ...overrides,
  }
}

test('a busca pelo nome editorial aprovado encontra e exibe o item em pt-BR', () => {
  const result = searchItems({
    catalog: catalogFixture(), query: 'Nome editorial', language: 'pt-BR', personalState: emptyPersonalState(),
  })
  expect(result.status).toBe('results')
  expect(result.hits[0]?.displayName).toMatchObject({ text: 'Nome editorial', ptBrConfirmed: false, ptBrResolved: true })
})

function emptyPersonalState(): PlayerState {
  return {
    schemaVersion: 1,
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
    ...defaultGiftPersonalFields(),
  }
}

test('a busca pelo nome completo em inglês encontra Turnip', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Turnip',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toEqual(['turnip'])
})

test('a busca pelo nome em pt-BR confirmado encontra o mesmo item', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Nabo-fixture',
    language: 'en',
    personalState: emptyPersonalState(),
  })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toEqual(['turnip'])
  expect(result.hits[0]?.displayName.text).toBe('Turnip')
})

test('um trecho do nome encontra o item sem diferenciar maiúsculas', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'URN',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toEqual(['turnip'])
})

test('um trecho do nome em pt-BR confirmado também encontra o item', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'nabo',
    language: 'en',
    personalState: emptyPersonalState(),
  })

  expect(result.hits.map((hit) => hit.id)).toEqual(['turnip'])
})

test('com consulta vazia a busca devolve o catálogo inteiro', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: '',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id).sort()).toEqual(['cauliflower', 'editorial-fixture', 'shrimp', 'turnip'])
})

test('uma letra já filtra o catálogo', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'T',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toEqual(['turnip', 'editorial-fixture'])
})

test('o hit da busca traz a quantidade gravada, inclusive zero fora do estoque', () => {
  const personalState = emptyPersonalState()
  personalState.inventory.turnip = 3

  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Turnip',
    language: 'pt-BR',
    personalState,
  })

  expect(result.hits[0]?.quantity).toBe(3)

  const shrimpOnly = searchItems({
    catalog: catalogFixture(),
    query: 'Shrimp',
    language: 'en',
    personalState: emptyPersonalState(),
  })

  expect(shrimpOnly.hits[0]?.quantity).toBe(0)
})

test('busca sem resultado devolve lista vazia e nenhum outro item', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'zzzz',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.status).toBe('no-result')
  expect(result.hits).toEqual([])
})

test('nome pt-BR não confirmado não entra na busca', () => {
  const unconfirmed = catalogFixture({
    terms: [
      {
        ...turnipTerm,
        namePtBr: 'Nabo-inventado',
        ptBrStatus: 'unconfirmed',
      },
      cauliflowerTerm,
      shrimpTerm,
      potTerm,
    ],
  })

  const result = searchItems({
    catalog: unconfirmed,
    query: 'Nabo-inventado',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.status).toBe('no-result')
  expect(result.hits).toEqual([])
})

test('em pt-BR, o resultado mostra o texto confirmado do jogo', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Turnip',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.hits[0]?.displayName).toEqual({
    text: 'Nabo-fixture',
    language: 'pt-BR',
    ptBrConfirmed: true,
    ptBrResolved: true,
  })
})

test('em pt-BR, nome sem confirmação aparece em inglês com aviso', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Cauliflower',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.hits[0]?.displayName.text).toBe('Cauliflower')
  expect(result.hits[0]?.displayName.ptBrConfirmed).toBe(false)
})

test('o resultado traz a referência do ícone do catálogo', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Turnip',
    language: 'en',
    personalState: emptyPersonalState(),
  })

  expect(result.hits[0]?.icon).toEqual({
    status: 'informed',
    path: '/catalog/icons/turnip.png',
  })
})

test('ícone ausente não esconde o nome do resultado', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Shrimp',
    language: 'en',
    personalState: emptyPersonalState(),
  })

  expect(result.hits[0]?.displayName.text).toBe('Shrimp')
  expect(result.hits[0]?.icon).toEqual({ status: 'missing' })
})

test('a preferência aparece quando não está vazia', () => {
  const personalState = emptyPersonalState()
  personalState.preferences.turnip = 'keep'

  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Turnip',
    language: 'pt-BR',
    personalState,
  })

  expect(result.hits[0]?.preference).toBe('keep')
})

test('sem preferência o resultado não inventa valor', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Turnip',
    language: 'pt-BR',
    personalState: emptyPersonalState(),
  })

  expect(result.hits[0]?.preference).toBeNull()
})

test('item doável mostra a marca de museu quando já foi doado', () => {
  const personalState = emptyPersonalState()
  personalState.museumMarks.shrimp = true

  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Shrimp',
    language: 'en',
    personalState,
  })

  expect(result.hits[0]?.museum).toEqual({ donated: true })
})

test('item que não é doável no museu não recebe marca de museu', () => {
  const personalState = emptyPersonalState()
  personalState.museumMarks.turnip = true

  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Turnip',
    language: 'en',
    personalState,
  })

  expect(result.hits[0]?.museum).toBeNull()
})

test('utensílio não entra no resultado da busca de item', () => {
  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Pot',
    language: 'en',
    personalState: emptyPersonalState(),
  })

  expect(result.status).toBe('no-result')
  expect(result.hits).toEqual([])
})
