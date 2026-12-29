import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { rememberAppSession } from './app-session.ts'
import { setInventoryQuantity, setMachineOwned, setMasteryLevel, setUtensilOwned } from './inventory.ts'
import { getRecipe, listRecipeReadiness, searchRecipes } from './recipes.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

async function startSeed() {
  const storage = createMemoryPersonalStorage()
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  return { started, storage }
}

test('o semente encontra Fish soup pelo nome em inglês', async () => {
  await startSeed()

  const result = searchRecipes({ query: 'Fish soup', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toEqual(['recipe-fish-soup'])
  expect(result.hits[0]?.displayName.text).toBe('Sopa de peixe')
  expect(result.hits[0]?.displayName.ptBrConfirmed).toBe(true)
})

test('o semente encontra Fish soup por trecho, sem diferenciar maiúsculas', async () => {
  await startSeed()

  const result = searchRecipes({ query: 'fish', language: 'en' })

  expect(result.hits.map((hit) => hit.id)).toContain('recipe-fish-soup')
})

test('o semente encontra Fish soup pelo nome em pt-BR confirmado', async () => {
  await startSeed()

  const result = searchRecipes({ query: 'Sopa de peixe', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toEqual(['recipe-fish-soup'])
  expect(result.hits[0]?.displayName.text).toBe('Sopa de peixe')
})

test('busca de receita sem resultado não devolve outra receita do semente', async () => {
  await startSeed()

  const result = searchRecipes({ query: 'xyzzy', language: 'pt-BR' })

  expect(result.status).toBe('no-result')
  expect(result.hits).toEqual([])
})

test('a ficha do semente mostra Sake, Any fish, Any vegetable, Pot e rendimento 2', async () => {
  await startSeed()

  const sheet = getRecipe({ recipeId: 'recipe-fish-soup', language: 'en' })

  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.ingredients.map((entry) => entry.displayName.text)).toEqual([
    'Sake',
    'Any fish',
    'Any vegetable',
  ])
  expect(sheet.recipe.utensil?.displayName.text).toBe('Pot')
  expect(sheet.recipe.outputQuantity).toBe(2)
  expect(sheet.recipe.icon.status).toBe('informed')
})

test('com Shrimp, Sake, Turnip e Pot a Fish soup fica pronta no semente', async () => {
  const { started, storage } = await startSeed()
  if (!started.ok) {
    return
  }

  let current = started
  for (const itemId of ['sake', 'shrimp', 'turnip'] as const) {
    const quantity = setInventoryQuantity({ itemId, quantity: 1 }, { started: current, personalStorage: storage })
    expect(quantity.ok).toBe(true)
    if (!quantity.ok) {
      return
    }
    current = quantity.started
  }

  const owned = setUtensilOwned({ utensilId: 'pot', owned: true }, { started: current, personalStorage: storage })
  expect(owned.ok).toBe(true)
  if (!owned.ok) {
    return
  }

  rememberAppSession({
    catalog: owned.started.catalog,
    language: owned.started.language,
    personalState: owned.started.personalState,
  })

  const listed = listRecipeReadiness({ language: 'en' })
  expect(listed.ready.map((entry) => entry.id)).toContain('recipe-fish-soup')
})

test('mudar o inventário muda a classificação da receita no semente', async () => {
  const { started, storage } = await startSeed()
  if (!started.ok) {
    return
  }

  const empty = listRecipeReadiness({ language: 'en' })
  expect(empty.ready.map((entry) => entry.id)).not.toContain('recipe-fish-soup')
  expect(empty.blocked.map((entry) => entry.id)).toContain('recipe-fish-soup')

  let current = started
  for (const itemId of ['sake', 'shrimp', 'turnip'] as const) {
    const quantity = setInventoryQuantity({ itemId, quantity: 1 }, { started: current, personalStorage: storage })
    expect(quantity.ok).toBe(true)
    if (!quantity.ok) {
      return
    }
    current = quantity.started
  }
  const owned = setUtensilOwned({ utensilId: 'pot', owned: true }, { started: current, personalStorage: storage })
  expect(owned.ok).toBe(true)
  if (!owned.ok) {
    return
  }

  rememberAppSession({
    catalog: owned.started.catalog,
    language: owned.started.language,
    personalState: owned.started.personalState,
  })

  const ready = listRecipeReadiness({ language: 'en' })
  expect(ready.ready.map((entry) => entry.id)).toContain('recipe-fish-soup')

  const unmarked = setUtensilOwned(
    { utensilId: 'pot', owned: false },
    { started: owned.started, personalStorage: storage },
  )
  expect(unmarked.ok).toBe(true)
  if (!unmarked.ok) {
    return
  }

  rememberAppSession({
    catalog: unmarked.started.catalog,
    language: unmarked.started.language,
    personalState: unmarked.started.personalState,
  })

  const almost = listRecipeReadiness({ language: 'en' })
  const almostSoup = almost.almost.find((entry) => entry.id === 'recipe-fish-soup')
  expect(almostSoup).toBeDefined()
  expect(almostSoup?.missing.map((entry) => entry.displayName.text)).toEqual(['Pot'])
})

test('a ficha do semente mostra Bee house com Captura 3', async () => {
  await startSeed()

  const sheet = getRecipe({ recipeId: 'recipe-bee-house', language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.kind).toBe('crafting')
  expect(sheet.recipe.unlock?.displayName.text).toBe('Captura 3')
  expect(sheet.recipe.utensil).toBeNull()
})

test('a ficha do semente mostra Bronze bar com Fornalha e 1h', async () => {
  await startSeed()

  const sheet = getRecipe({ recipeId: 'recipe-bronze-bar-furnace-bronze-ore', language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.kind).toBe('processing')
  expect(sheet.recipe.machine?.displayName.text).toBe('Fornalha')
  expect(sheet.recipe.processingTime).toBe('1h')
  expect(sheet.recipe.ingredients.map((entry) => entry.quantity)).toEqual([5, 1])
})

test('Bee house e Bronze bar classificam com Domínio e máquina no semente', async () => {
  const { started, storage } = await startSeed()
  if (!started.ok) {
    return
  }

  let current = started
  for (const [itemId, quantity] of [
    ['wood', 50],
    ['bronze-ore', 20],
    ['coal', 1],
  ] as const) {
    const written = setInventoryQuantity({ itemId, quantity }, { started: current, personalStorage: storage })
    expect(written.ok).toBe(true)
    if (!written.ok) {
      return
    }
    current = written.started
  }

  rememberAppSession({
    catalog: current.catalog,
    language: current.language,
    personalState: current.personalState,
  })
  const blockedUnlock = listRecipeReadiness({ language: 'en' })
  expect(blockedUnlock.ready.map((entry) => entry.id)).not.toContain('recipe-bee-house')
  expect(blockedUnlock.almost.map((entry) => entry.id)).toContain('recipe-bee-house')
  expect(blockedUnlock.almost.map((entry) => entry.id)).toContain('recipe-bronze-bar-furnace-bronze-ore')

  const catching = setMasteryLevel({ masteryId: 'catching', level: 3 }, { started: current, personalStorage: storage })
  expect(catching.ok).toBe(true)
  if (!catching.ok) {
    return
  }
  current = catching.started

  const furnace = setMachineOwned({ machineId: 'furnace', owned: true }, { started: current, personalStorage: storage })
  expect(furnace.ok).toBe(true)
  if (!furnace.ok) {
    return
  }

  rememberAppSession({
    catalog: furnace.started.catalog,
    language: furnace.started.language,
    personalState: furnace.started.personalState,
  })
  const ready = listRecipeReadiness({ language: 'en' })
  expect(ready.ready.map((entry) => entry.id)).toContain('recipe-bee-house')
  expect(ready.ready.map((entry) => entry.id)).toContain('recipe-bronze-bar-furnace-bronze-ore')
})

test('a ficha do semente lista os 69 membros de Qualquer Peixe, com Bacalhau', async () => {
  await startSeed()

  const sheet = getRecipe({ recipeId: 'recipe-sushi', language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  const group = sheet.recipe.ingredients.find((entry) => entry.kind === 'group')
  expect(group?.displayName.text).toBe('Qualquer Peixe')
  expect(group?.members).toHaveLength(69)
  expect(group?.members?.map((member) => member.displayName.text)).toContain('Bacalhau')
})

test('o estoque dos membros de Qualquer Peixe vem do estado pessoal do aplicativo', async () => {
  const { started, storage } = await startSeed()
  if (!started.ok) {
    return
  }

  const written = setInventoryQuantity({ itemId: 'cod', quantity: 2 }, { started, personalStorage: storage })
  expect(written.ok).toBe(true)
  if (!written.ok) {
    return
  }

  rememberAppSession({
    catalog: written.started.catalog,
    language: written.started.language,
    personalState: written.started.personalState,
  })

  const sheet = getRecipe({ recipeId: 'recipe-sushi', language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  const group = sheet.recipe.ingredients.find((entry) => entry.kind === 'group')
  expect(group?.ownedQuantity).toBe(2)
  expect(group?.members?.find((member) => member.itemId === 'cod')?.ownedQuantity).toBe(2)
  expect(group?.members?.find((member) => member.itemId === 'salmon')?.ownedQuantity).toBe(0)
})

test('Qualquer Ingrediente Comestível não tem membro cadastrado no semente', async () => {
  await startSeed()

  const sheet = getRecipe({ recipeId: 'recipe-stone-soup', language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  const group = sheet.recipe.ingredients.find((entry) => entry.kind === 'group')
  expect(group?.members).toEqual([])
})

test('sem catálogo carregado a busca de receita não inventa resultado', async () => {
  const { clearAppSession } = await import('./app-session.ts')
  clearAppSession()

  const result = searchRecipes({ query: 'Fish soup', language: 'pt-BR' })

  expect(result.hits).toEqual([])
})
