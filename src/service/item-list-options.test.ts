import { expect, test } from 'vitest'
import type { CatalogDocument, GameTerm } from '../types/catalog.ts'
import { listPublishedIngredientGroupOptions, listPublishedItemTypeOptions } from './item-list-options.ts'

function term(id: string, nameEn: string, namePtBr: string | null): GameTerm {
  return {
    id,
    kind: 'item-type',
    nameEn,
    namePtBr,
    ptBrStatus: namePtBr ? 'confirmed' : 'unconfirmed',
    sourceId: 'test',
  }
}

function minimalCatalog(): CatalogDocument {
  return {
    manifest: { catalogVersion: 'test', generatedAt: '2026-01-01' },
    sources: [],
    terms: [
      term('vegetable', 'Vegetable', null),
      term('fruit', 'Fruit', 'Fruta'),
      term('any-organic', 'Any Organic', 'Qualquer Produto Orgânico'),
    ],
    icons: [],
    items: [],
    recipes: [],
    recipeIngredients: [],
    utensils: [],
    machines: [],
    masteries: [],
    itemPrices: [],
    plantingFacts: [],
    ingredientGroups: [{ id: 'any-organic', termId: 'any-organic' }],
    ingredientGroupMembers: [],
    itemTypes: [
      { id: 'fruit', termId: 'fruit' },
      { id: 'vegetable', termId: 'vegetable' },
    ],
    itemTypeMembers: [],
    artisanUses: [],
    templeOfferings: [],
    offeringRequirements: [],
  }
}

test('as opções de tipo e de grupo seguem o idioma e a ordem alfabética', () => {
  const catalog = minimalCatalog()
  const typesPt = listPublishedItemTypeOptions(catalog, 'pt-BR').map((entry) => entry.displayName.text)
  expect(typesPt).toEqual(['Fruta', 'Vegetable'])

  const groupsEn = listPublishedIngredientGroupOptions(catalog, 'en').map((entry) => entry.displayName.text)
  expect(groupsEn).toEqual(['Any Organic'])

  const groupsPt = listPublishedIngredientGroupOptions(catalog, 'pt-BR')
  expect(groupsPt[0]?.displayName.ptBrConfirmed).toBe(true)
  expect(listPublishedItemTypeOptions(catalog, 'pt-BR')[1]?.displayName.ptBrConfirmed).toBe(false)
})