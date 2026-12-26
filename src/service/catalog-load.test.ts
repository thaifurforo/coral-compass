import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { loadCatalog } from './catalog-load.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

test('a carga do semente devolve itens e os 9 utensílios do catálogo', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))

  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  expect(loaded.catalog.items.map((item) => item.id)).toEqual([
    'turnip',
    'cauliflower',
    'shrimp',
    'sake',
    'fish-soup',
  ])
  expect(loaded.catalog.utensils).toHaveLength(9)
  expect(loaded.catalog.utensils.map((utensil) => utensil.id)).toContain('pot')
  expect(loaded.catalog.recipes.map((recipe) => recipe.id)).toEqual(['recipe-fish-soup'])
  expect(loaded.catalog.recipeIngredients).toHaveLength(3)
  expect(loaded.catalog.ingredientGroups.map((group) => group.id)).toEqual(['any-fish', 'any-vegetable'])
  expect(loaded.catalog.ingredientGroupMembers.map((member) => member.itemId)).toEqual([
    'shrimp',
    'turnip',
    'cauliflower',
  ])
  expect(loaded.catalog.artisanUses).toEqual([])
  expect(loaded.catalog.templeOfferings).toEqual([
    { id: 'spring-sesajen', termId: 'spring-sesajen', altarTermId: 'crop-altar' },
  ])
  expect(loaded.catalog.offeringRequirements).toEqual([
    {
      offeringId: 'spring-sesajen',
      itemId: 'turnip',
      quantity: 1,
      requiredQuality: null,
    },
  ])
})
