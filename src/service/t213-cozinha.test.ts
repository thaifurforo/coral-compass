import { fileURLToPath } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { loadCatalog } from './catalog-load.ts'
import { getItem } from './get-item.ts'
import { getRecipe } from './get-recipe.ts'
import { searchItems } from './search-items.ts'
import { listRecipeProducts } from './recipes.ts'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { emptyMasteryLevels } from '../types/player-state.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'

const personalState = {
  schemaVersion: PERSONAL_SCHEMA_VERSION, language: 'pt-BR' as const,
  day: null, season: null, year: null, townRank: null, greenhouseUnlocked: false,
  oceanFarmUnlocked: false, inventory: {}, ownedUtensils: [], ownedMachines: [],
  masteryLevels: emptyMasteryLevels(), museumMarks: {}, offeringMarks: {}, preferences: {},
  ...defaultGiftPersonalFields(),
}

let catalog: CatalogDocument
beforeAll(async () => {
  const result = await loadCatalog(createFileCatalogReader(fileURLToPath(new URL('../../catalog', import.meta.url))))
  if (!result.ok) throw new Error('Catálogo indisponível')
  catalog = result.catalog
})

test.each([['pt-BR', 'Acelga salteada'], ['en', 'Sauteed chard']] as const)('o prato e sua receita se conectam em %s', (language, name) => {
  const item = getItem({ catalog, itemId: 'sauteed-chard', language })
  const recipe = getRecipe({ catalog, recipeId: 'recipe-sauteed-chard', language })
  if (!item.ok || !recipe.ok) throw new Error('Ficha ausente')
  expect(item.item.displayName.text).toBe(name)
  expect(recipe.recipe.displayName.text).toBe(name)
  expect(recipe.recipe.outputItemId).toBe('sauteed-chard')
  expect(item.item.producingRecipes.map((entry) => entry.recipeId)).toContain('recipe-sauteed-chard')
})

test('receitas de cozinha aparecem apenas no produto, sem apagar usos como ingrediente', () => {
  const first = catalog.recipes.find((entry) => entry.id === 'recipe-sauteed-chard')!
  const other = catalog.recipes.find((entry) => entry.id === 'recipe-burrito')!
  const document = { ...catalog, recipes: [...catalog.recipes, { ...first, id: 'second-method' }, { ...other, id: 'different-product' }] }
  const item = getItem({ catalog: document, itemId: 'sauteed-chard', language: 'en' })
  const ingredient = getItem({ catalog: document, itemId: 'chard', language: 'en' })
  if (!item.ok || !ingredient.ok) throw new Error('Ficha ausente')
  expect(item.item.producingRecipes.map((entry) => entry.recipeId).sort()).toEqual(['recipe-sauteed-chard', 'second-method'])
  expect(ingredient.item.uses.map((entry) => entry.recipeId)).toContain('recipe-sauteed-chard')
  expect(ingredient.item.producingRecipes.map((entry) => entry.recipeId)).not.toContain('recipe-sauteed-chard')
})

test.each([['pt-BR', 'Acelga salteada'], ['en', 'Sauteed chard']] as const)('as buscas encontram o prato em %s', (language, name) => {
  const items = searchItems({ catalog, language, query: name, personalState })
  expect(items.hits).toContainEqual(expect.objectContaining({ id: 'sauteed-chard', displayName: expect.objectContaining({ text: name }) }))
  const recipes = listRecipeProducts({ catalog, language, query: name, personalState })
  expect([...recipes.ready, ...recipes.almost, ...recipes.blocked]).toContainEqual(
    expect.objectContaining({ key: 'item:sauteed-chard', displayName: expect.objectContaining({ text: name }) }),
  )
})

test('cada receita de cozinha do catálogo possui vínculo no item produzido', () => {
  const cooking = catalog.recipes.filter((recipe) => recipe.kind === 'cooking')
  expect(cooking.length).toBeGreaterThan(0)
  for (const recipe of cooking) {
    const item = getItem({ catalog, itemId: recipe.outputItemId, language: 'en' })
    expect(item.ok, recipe.id).toBe(true)
    if (!item.ok) continue
    expect(item.item.producingRecipes.map((entry) => entry.recipeId)).toContain(recipe.id)
  }
})

test('produtos com o mesmo nome não compartilham receitas e item desconhecido falha', () => {
  const original = catalog.items.find((entry) => entry.id === 'sauteed-chard')!
  const recipe = catalog.recipes.find((entry) => entry.id === 'recipe-sauteed-chard')!
  const document = {
    ...catalog,
    items: [...catalog.items, { ...original, id: 'outro-prato' }],
    recipes: [...catalog.recipes, { ...recipe, id: 'outra-receita', outputItemId: 'outro-prato' }],
  }
  const first = getItem({ catalog: document, itemId: original.id, language: 'pt-BR' })
  const second = getItem({ catalog: document, itemId: 'outro-prato', language: 'pt-BR' })
  if (!first.ok || !second.ok) throw new Error('Ficha ausente')
  expect(first.item.producingRecipes.map((entry) => entry.recipeId)).toEqual(['recipe-sauteed-chard'])
  expect(second.item.producingRecipes.map((entry) => entry.recipeId)).toEqual(['outra-receita'])
  expect(getItem({ catalog: document, itemId: 'item-inexistente', language: 'pt-BR' }).ok).toBe(false)
})
