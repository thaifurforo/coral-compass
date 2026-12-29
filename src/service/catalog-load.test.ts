import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { loadCatalog } from './catalog-load.ts'
import type { CatalogDocument } from '../types/catalog.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

test('a carga do semente devolve itens e os 9 utensílios do catálogo', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))

  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  expect(loaded.catalog.manifest.catalogVersion).toBe('mvp-0.8.2')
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

async function loadChanged(change: (catalog: CatalogDocument) => void) {
  const catalog = JSON.parse(await createFileCatalogReader(seedRoot).readCatalogText()) as CatalogDocument
  change(catalog)
  return loadCatalog({ readCatalogText: async () => JSON.stringify(catalog) })
}

test('a carga mantém o texto original e o termo do desbloqueio compartilhado', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  const recipes = loaded.ok ? loaded.catalog.recipes : []

  expect(recipes.find((recipe) => recipe.id === 'recipe-auto-seed')).toMatchObject({
    unlockKind: 'lab',
    unlockText: 'Lings Lab',
    unlockTermId: 'unlock-lings-lab',
  })
  expect(recipes.find((recipe) => recipe.id === 'recipe-bee-house')?.unlockTermId).toBeUndefined()
})

test('a carga recusa termo de desbloqueio vazio, inexistente ou de outro tipo e aceita receita sem o campo', async () => {
  const withTerm = (unlockTermId: unknown) =>
    loadChanged((catalog) => {
      Object.assign(catalog.recipes.find((recipe) => recipe.id === 'recipe-auto-seed') ?? {}, { unlockTermId })
    })

  for (const invalid of ['', 7, 'unlock-inexistente', 'turnip']) {
    const loaded = await withTerm(invalid)
    expect(loaded.ok ? 'carregou' : loaded.error.code, String(invalid)).toBe('invalid')
  }
  expect((await withTerm(undefined)).ok).toBe(true)
})

test('a falha da carga informa se foi leitura, conteúdo ou versão', async () => {
  const unreadable = await loadCatalog({ readCatalogText: () => Promise.reject(new Error('sem rede')) })
  const invalid = await loadCatalog({ readCatalogText: async () => '{' })
  const version = await loadChanged((catalog) => {
    catalog.manifest.catalogVersion = 'outra'
  })

  expect([unreadable, invalid, version].map((loaded) => (loaded.ok ? null : loaded.error.code))).toEqual([
    'unreadable',
    'invalid',
    'version-mismatch',
  ])
})
