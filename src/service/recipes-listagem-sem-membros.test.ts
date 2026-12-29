import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test, vi } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { compareAlphabeticOrder } from './item-list.ts'
import { getRecipe, listRecipeReadiness } from './recipes.ts'

vi.mock('./item-list.ts', async (importOriginal) => {
  const actual = await importOriginal<typeof import('./item-list.ts')>()
  return { ...actual, compareAlphabeticOrder: vi.fn(actual.compareAlphabeticOrder) }
})

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

function emptyState(): PlayerState {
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

test('a listagem de receitas não monta nem ordena os membros dos grupos', async () => {
  const catalog = await seedCatalog()
  vi.mocked(compareAlphabeticOrder).mockClear()

  const listed = listRecipeReadiness({ catalog, language: 'pt-BR', personalState: emptyState() })

  expect(listed.blocked.length + listed.almost.length + listed.ready.length).toBeGreaterThan(0)
  expect(compareAlphabeticOrder).not.toHaveBeenCalled()
})

test('a ficha da receita monta e ordena os membros do grupo', async () => {
  const catalog = await seedCatalog()
  vi.mocked(compareAlphabeticOrder).mockClear()

  const sheet = getRecipe({ catalog, recipeId: 'recipe-sushi', language: 'pt-BR', personalState: emptyState() })

  expect(sheet.ok && sheet.recipe.ingredients.find((entry) => entry.groupId === 'any-fish')?.members).toHaveLength(69)
  expect(compareAlphabeticOrder).toHaveBeenCalled()
})
