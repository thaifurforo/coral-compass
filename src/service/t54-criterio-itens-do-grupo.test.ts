import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { getRecipe } from './recipes.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

function emptyState(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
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
    ...overrides,
  }
}

async function seedCatalog(): Promise<CatalogDocument> {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    throw new Error('semente indisponível')
  }
  return loaded.catalog
}

function groupIngredient(catalog: CatalogDocument, recipeId: string, groupId: string, language: 'pt-BR' | 'en', personalState?: PlayerState) {
  const sheet = getRecipe({ catalog, recipeId, language, personalState })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    throw new Error('receita indisponível')
  }
  const ingredient = sheet.recipe.ingredients.find((entry) => entry.groupId === groupId)
  expect(ingredient?.kind).toBe('group')
  return ingredient
}

test('Sushi mostra Qualquer Peixe com os 69 membros, incluindo Bacalhau', async () => {
  const catalog = await seedCatalog()
  const group = groupIngredient(catalog, 'recipe-sushi', 'any-fish', 'pt-BR')

  expect(group?.displayName.text).toBe('Qualquer Peixe')
  expect(group?.members).toHaveLength(69)
  expect(group?.members?.find((member) => member.itemId === 'cod')?.displayName.text).toBe('Bacalhau')
})

test('cada membro traz id, nome, ícone e estoque já resolvidos', async () => {
  const catalog = await seedCatalog()
  const group = groupIngredient(catalog, 'recipe-sushi', 'any-fish', 'pt-BR', emptyState({ inventory: { cod: 3 } }))
  const cod = group?.members?.find((member) => member.itemId === 'cod')

  expect(cod?.icon).toEqual({ status: 'informed', path: '/catalog/icons/cod.png' })
  expect(cod?.ownedQuantity).toBe(3)
  const salmon = group?.members?.find((member) => member.itemId === 'salmon')
  expect(salmon?.ownedQuantity).toBe(0)
})

test('membro sem estoque aparece com zero, não some da lista', async () => {
  const catalog = await seedCatalog()
  const group = groupIngredient(catalog, 'recipe-sushi', 'any-fish', 'pt-BR', emptyState())

  expect(group?.members).toHaveLength(69)
  expect(group?.members?.every((member) => member.ownedQuantity === 0)).toBe(true)
})

test('estoque somado do grupo continua sendo a soma dos membros', async () => {
  const catalog = await seedCatalog()
  const group = groupIngredient(
    catalog,
    'recipe-sushi',
    'any-fish',
    'pt-BR',
    emptyState({ inventory: { cod: 2, salmon: 3 } }),
  )

  expect(group?.ownedQuantity).toBe(5)
})

test('os membros seguem a ordem A a Z do nome exibido, com o comparador da lista', async () => {
  const catalog = await seedCatalog()
  const group = groupIngredient(catalog, 'recipe-sushi', 'any-fish', 'pt-BR')
  const names = group?.members?.map((member) => member.displayName.text) ?? []

  expect(names).toEqual([...names].sort((left, right) => left.localeCompare(right, undefined, { sensitivity: 'base' })))
})

test('em inglês o grupo e os membros usam o nome original', async () => {
  const catalog = await seedCatalog()
  const group = groupIngredient(catalog, 'recipe-sushi', 'any-fish', 'en')

  expect(group?.displayName.text).toBe('Any fish')
  const names = group?.members?.map((member) => member.displayName.text) ?? []
  expect(names).toContain('Cod')
  expect(names).not.toContain('Bacalhau')
  expect(names).toEqual([...names].sort((left, right) => left.localeCompare(right, 'en', { sensitivity: 'base' })))
})

test('membro com pt-BR confirmado mostra o nome do jogo e sinaliza resolução', async () => {
  const catalog = await seedCatalog()
  const group = groupIngredient(catalog, 'recipe-sushi', 'any-fish', 'pt-BR')
  const cod = group?.members?.find((member) => member.itemId === 'cod')

  expect(cod?.displayName.ptBrResolved).toBe(true)
  expect(cod?.displayName.ptBrConfirmed).toBe(true)
})

test('grupo sem membro cadastrado devolve lista vazia, sem item inventado', async () => {
  const catalog = await seedCatalog()
  catalog.ingredientGroupMembers = catalog.ingredientGroupMembers.filter(({ groupId }) => groupId !== 'any-edible-ingredient')
  const group = groupIngredient(catalog, 'recipe-stone-soup', 'any-edible-ingredient', 'pt-BR')

  expect(group?.members).toEqual([])
  expect(group?.ownedQuantity).toBe(0)
})

test('ingrediente que não é grupo não carrega lista de membros', async () => {
  const catalog = await seedCatalog()
  const sheet = getRecipe({ catalog, recipeId: 'recipe-sushi', language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  const rice = sheet.recipe.ingredients.find((entry) => entry.itemId === 'rice')
  expect(rice?.members).toBeUndefined()
  expect(rice?.groupId).toBeNull()
})
