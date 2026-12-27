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

  expect(loaded.catalog.manifest.catalogVersion).toBe('mvp-0.7.0')
  expect(loaded.catalog.items.map((item) => item.id)).toEqual(
    expect.arrayContaining(['turnip', 'cauliflower', 'shrimp', 'sake', 'fish-soup']),
  )
  expect(loaded.catalog.items.length).toBeGreaterThan(5)
  expect(loaded.catalog.utensils).toHaveLength(9)
  expect(loaded.catalog.utensils.map((utensil) => utensil.id)).toContain('pot')
  expect(loaded.catalog.machines.map((machine) => machine.id)).toEqual(
    expect.arrayContaining(['furnace', 'mason-jar', 'dehydrator', 'bee-house']),
  )
  const beeHouse = loaded.catalog.recipes.find((recipe) => recipe.id === 'recipe-bee-house')
  expect(beeHouse?.kind).toBe('crafting')
  expect(beeHouse?.unlockKind).toBe('mastery')
  expect(beeHouse?.unlockMasteryId).toBe('catching')
  expect(beeHouse?.unlockLevel).toBe(3)
  const bronzeBar = loaded.catalog.recipes.find((recipe) => recipe.id === 'recipe-bronze-bar-furnace-bronze-ore')
  expect(bronzeBar?.kind).toBe('processing')
  expect(bronzeBar?.machineId).toBe('furnace')
  expect(bronzeBar?.processingTime).toBe('1h')
  expect(loaded.catalog.masteries.map((mastery) => mastery.id)).toEqual([
    'farming',
    'ranching',
    'foraging',
    'mining',
    'diving',
    'catching',
    'fishing',
    'combat',
  ])
  expect(loaded.catalog.recipes.map((recipe) => recipe.id)).toContain('recipe-fish-soup')
  expect(loaded.catalog.recipeIngredients.filter((entry) => entry.recipeId === 'recipe-fish-soup')).toHaveLength(3)
  expect(loaded.catalog.ingredientGroups.map((group) => group.id)).toEqual(
    expect.arrayContaining(['any-fish', 'any-vegetable']),
  )
  expect(loaded.catalog.ingredientGroupMembers.map((member) => member.itemId)).toEqual(
    expect.arrayContaining(['shrimp', 'turnip', 'cauliflower']),
  )
  expect(loaded.catalog.itemTypes.map((type) => type.id)).toContain('vegetable')
  expect(
    loaded.catalog.itemTypeMembers.some(
      (member) => member.itemId === 'turnip' && member.typeId === 'vegetable',
    ),
  ).toBe(true)
  expect(
    loaded.catalog.itemTypeMembers.some(
      (member) => member.itemId === 'fish-soup' && member.typeId === 'consumable',
    ),
  ).toBe(true)
  expect(loaded.catalog.itemTypeMembers.some((member) => member.itemId === 'explosive-i')).toBe(false)
  expect(
    loaded.catalog.itemTypeMembers.some(
      (member) => member.itemId === 'sake' && member.typeId === 'artisan-product',
    ),
  ).toBe(true)
  expect(loaded.catalog.artisanUses.length).toBeGreaterThan(0)
  expect(loaded.catalog.templeOfferings).toEqual(
    expect.arrayContaining([{ id: 'spring-sesajen', termId: 'spring-sesajen', altarTermId: 'crop-altar' }]),
  )
  expect(loaded.catalog.offeringRequirements).toEqual(
    expect.arrayContaining([
      {
        offeringId: 'spring-sesajen',
        itemId: 'turnip',
        quantity: 1,
        requiredQuality: null,
      },
    ]),
  )
})

test('a carga do catálogo ampliado não confere cada arquivo de ícone', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))

  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  expect(loaded.catalog.items.map((item) => item.id)).toContain('banana')
  expect(loaded.catalog.items.length).toBeGreaterThan(5)
})
