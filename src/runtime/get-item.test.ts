import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { getItem } from './get-item.ts'
import { getRecipe } from './get-recipe.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

async function startSeed() {
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  expect(started.ok).toBe(true)
  return started
}

test('o Runtime devolve a ficha de Turnip do semente', async () => {
  await startSeed()

  const result = getItem({ itemId: 'turnip', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices.map((row) => row.amount)).toEqual([40, 46, 52, 60, 80])
  expect(result.item.uses.some((use) => use.recipeId === 'recipe-fish-soup')).toBe(true)
})

test('o Runtime abre a receita apontada pelo uso', async () => {
  await startSeed()

  const item = getItem({ itemId: 'turnip', language: 'en' })
  expect(item.ok).toBe(true)
  if (!item.ok) {
    return
  }

  const soupUse = item.item.uses.find((use) => use.recipeId === 'recipe-fish-soup')
  const recipe = getRecipe({ recipeId: soupUse?.recipeId ?? '', language: 'en' })
  expect(recipe.ok).toBe(true)
  if (!recipe.ok) {
    return
  }

  expect(recipe.recipe.displayName.text).toBe('Fish soup')
  expect(recipe.recipe.utensilName?.text).toBe('Pot')
})

test('item inexistente no Runtime é erro', async () => {
  await startSeed()

  const result = getItem({ itemId: 'missing-item', language: 'pt-BR' })

  expect(result.ok).toBe(false)
})

test('a ficha de Turnip do semente mostra museu, Spring Sesajen e preferência vazia', async () => {
  await startSeed()

  const result = getItem({ itemId: 'turnip', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.museum).toEqual({ donatable: false, donated: false })
  expect(result.item.offerings[0]?.offeringName.text).toBe('Spring Sesajen')
  expect(result.item.offerings[0]?.altarName.text).toBe('Crop altar')
  expect(result.item.offerings[0]?.quantity).toBe(1)
  expect(result.item.preference).toBeNull()
})
