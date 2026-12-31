import { fileURLToPath } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { getRecipeProduct, listRecipeProducts } from './recipes.ts'

let catalog: CatalogDocument
const personalState: PlayerState = {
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

beforeAll(async () => {
  const reader = createFileCatalogReader(fileURLToPath(new URL('../../catalog', import.meta.url)))
  const loaded = await loadCatalog(reader)
  if (!loaded.ok) throw new Error('Catálogo de teste indisponível.')
  catalog = loaded.catalog
})

const glassScrap = 'recipe-glass-kiln-scrap'
const glassStone = 'recipe-glass-kiln-stone'
const compostTrash = 'recipe-compost-compost-bin-trash'
const compostOrganic = 'recipe-compost-compost-bin-any-organic'
const silverFurnace = 'recipe-silver-bar-furnace-silver-ore'
const silverSlime = 'recipe-silver-bar-slime-of-transmutation-bronze-bar'

function product(recipeId: string, document = catalog) {
  const result = getRecipeProduct({ catalog: document, recipeId, language: 'pt-BR', personalState })
  if (!result.ok) throw new Error(`Ficha ausente: ${recipeId}`)
  return result.product
}

test('todos os produtos repetidos do catálogo têm uma linha e todos os métodos na ficha', () => {
  const byOutput = new Map<string, string[]>()
  for (const recipe of catalog.recipes) {
    if (!recipe.outputItemId || recipe.outputGroupId) continue
    byOutput.set(recipe.outputItemId, [...(byOutput.get(recipe.outputItemId) ?? []), recipe.id])
  }
  const repeated = [...byOutput.values()].filter((ids) => ids.length > 1)
  expect(repeated.length).toBeGreaterThan(0)

  const { ready, almost, blocked } = listRecipeProducts({ catalog, language: 'pt-BR', personalState })
  const allRows = [...ready, ...almost, ...blocked]
  expect(allRows).toHaveLength(catalog.recipes.length - repeated.reduce((sum, ids) => sum + ids.length - 1, 0))
  for (const ids of repeated) {
    expect(allRows.filter((row) => ids.includes(row.id))).toHaveLength(1)
    for (const id of ids) {
      expect(product(id).blocks.flat().map((method) => method.id).sort()).toEqual(ids.toSorted())
    }
  }
})

test.each([
  { inventory: { scrap: 2, stone: 9 }, machines: ['kiln'], status: 'almost', method: glassScrap, missing: ['Sucata'] },
  { inventory: { scrap: 0, stone: 10 }, machines: ['kiln'], status: 'ready', method: glassStone, missing: [] },
  { inventory: { scrap: 3, stone: 0 }, machines: ['kiln'], status: 'ready', method: glassScrap, missing: [] },
  { inventory: { scrap: 3, stone: 0 }, machines: [], status: 'almost', method: glassScrap, missing: ['Forno'] },
] as const)('Vidro usa a disponibilidade de um método real: $inventory / $machines', ({
  inventory, machines, status, method, missing,
}) => {
  const result = listRecipeProducts({
    catalog,
    language: 'pt-BR',
    query: 'Vidro',
    personalState: { ...personalState, inventory, ownedMachines: [...machines] },
  })
  expect(result[status]).toEqual([
    expect.objectContaining({
      id: method,
      key: 'item:glass',
      missing: missing.map((text) => expect.objectContaining({ displayName: expect.objectContaining({ text }) })),
    }),
  ])
  expect(result[status === 'ready' ? 'almost' : 'ready']).toEqual([])
  expect(result.blocked).toEqual([])
})

test('filtro de processamento mantém o agrupamento e a prontidão do Vidro', () => {
  const result = listRecipeProducts({
    catalog,
    language: 'pt-BR',
    query: 'Vidro',
    kind: 'processing',
    personalState: { ...personalState, inventory: { stone: 10 }, ownedMachines: ['kiln'] },
  })

  expect(result.ready).toEqual([expect.objectContaining({ id: glassStone, key: 'item:glass' })])
  expect(result.almost).toEqual([])
  expect(result.blocked).toEqual([])
})

test('tipo selecionado restringe os produtos sem alterar a prontidão', () => {
  const document = {
    ...catalog,
    recipes: catalog.recipes.filter(({ id }) => [glassScrap, glassStone, 'recipe-burrito'].includes(id)),
  }
  const input = {
    catalog: document,
    language: 'pt-BR' as const,
    personalState: { ...personalState, inventory: { stone: 10 }, ownedMachines: ['kiln'] },
  }
  const processing = listRecipeProducts({ ...input, kind: 'processing' })
  const cooking = listRecipeProducts({ ...input, kind: 'cooking' })
  const all = listRecipeProducts(input)

  expect(processing.ready.map(({ key }) => key)).toEqual(['item:glass'])
  expect([...processing.almost, ...processing.blocked]).toEqual([])
  expect([...cooking.ready, ...cooking.almost, ...cooking.blocked].map(({ key }) => key))
    .toEqual(['item:burrito'])
  expect(all.ready.map(({ key }) => key)).toEqual(['item:glass'])
  expect([...all.ready, ...all.almost, ...all.blocked].map(({ key }) => key).sort())
    .toEqual(['item:burrito', 'item:glass'])
})

test('filtro de cozinha e busca por Vidro não têm interseção', () => {
  const result = listRecipeProducts({
    catalog,
    language: 'pt-BR',
    query: 'Vidro',
    kind: 'cooking',
    personalState: { ...personalState, inventory: { stone: 10 }, ownedMachines: ['kiln'] },
  })

  expect([...result.ready, ...result.almost, ...result.blocked]).toEqual([])
})

test('tipo omitido mantém o agrupamento e a prontidão do Vidro', () => {
  const result = listRecipeProducts({
    catalog,
    language: 'pt-BR',
    query: 'Vidro',
    personalState: { ...personalState, inventory: { stone: 10 }, ownedMachines: ['kiln'] },
  })

  expect(result.ready).toEqual([expect.objectContaining({ id: glassStone, key: 'item:glass' })])
  expect(result.almost).toEqual([])
  expect(result.blocked).toEqual([])
})

test('Vidro compartilha o preparo, mas preserva as quantidades independentes', () => {
  const { blocks } = product(glassStone)
  expect(blocks).toHaveLength(1)
  expect(blocks[0]?.map((method) => ({
    yield: method.outputQuantity,
    machine: method.machine?.machineId,
    time: method.processingTime,
    ingredients: method.ingredients.map(({ itemId, quantity }) => [itemId, quantity]),
  }))).toEqual([
    { yield: 1, machine: 'kiln', time: '30m', ingredients: [['scrap', 3]] },
    { yield: 1, machine: 'kiln', time: '30m', ingredients: [['stone', 10]] },
  ])
})

test('Adubo preserva rendimento, tempo, alternativas explícitas e membros do grupo', () => {
  const fromTrash = product(compostTrash)
  expect(product(compostOrganic)).toEqual(fromTrash)
  expect(fromTrash.blocks.map((block) => block.length)).toEqual([1, 1])
  const [trash, organic] = fromTrash.blocks.map(([method]) => method)
  expect([organic?.outputQuantity, organic?.processingTime]).toEqual([5, '2h 30m'])
  expect([trash?.outputQuantity, trash?.processingTime]).toEqual([1, '30m'])
  expect(organic?.ingredients[0]).toMatchObject({
    groupId: 'any-organic',
    quantity: 1,
    members: expect.arrayContaining([expect.objectContaining({ itemId: 'turnip' })]),
  })
  expect(trash?.ingredients[0]?.quantity).toBe(2)
  expect(trash?.ingredients[0]?.alternatives?.map((option) => option.id)).toEqual(['trash', 'flyer'])
})

test('Sucata e Adubo não somam Lixo e Panfleto para cumprir uma alternativa', () => {
  const result = listRecipeProducts({
    catalog,
    language: 'pt-BR',
    personalState: { ...personalState, inventory: { trash: 1, flyer: 1 }, ownedMachines: ['recycling-machine', 'compost-bin'] },
  })
  expect(result.almost.map(({ key }) => key)).toEqual(expect.arrayContaining(['item:scrap', 'item:compost']))
  expect(result.ready.map(({ key }) => key)).not.toContain('item:scrap')
  expect(result.ready.map(({ key }) => key)).not.toContain('item:compost')
})

test('máquinas distintas têm blocos próprios e só a máquina do método escolhido conta', () => {
  expect(product(silverSlime).blocks.map(([method]) => method.machine?.machineId))
    .toEqual(['furnace', 'slime-of-transmutation'])
  const result = listRecipeProducts({
    catalog,
    language: 'en',
    query: 'Silver bar',
    personalState: { ...personalState, inventory: { 'bronze-bar': 3 }, ownedMachines: ['furnace'] },
  })
  expect(result.ready).toEqual([])
  expect(result.almost).toEqual([
    expect.objectContaining({
      id: silverSlime,
      missing: [expect.objectContaining({ kind: 'machine' })],
    }),
  ])
})

test('busca por um método mantém o melhor método do produto; nomes iguais e saídas genéricas ficam separados', () => {
  const first = catalog.recipes.find((recipe) => recipe.id === glassScrap)!
  const second = catalog.recipes.find((recipe) => recipe.id === glassStone)!
  const document = {
    ...catalog,
    recipes: [
      first,
      second,
      { ...first, id: 'other-item', outputItemId: 'stone' },
      { ...first, id: 'group-a', outputItemId: '', outputGroupId: 'any-fish' },
      { ...first, id: 'group-b', outputItemId: '', outputGroupId: 'any-fish' },
      { ...first, id: 'no-output', outputItemId: '' },
    ],
    terms: catalog.terms.map((term) => term.id === first.termId
      ? { ...term, nameEn: 'Method alias' }
      : term),
  }
  const list = listRecipeProducts({
    catalog: document,
    language: 'en',
    query: 'Method alias',
    personalState: { ...personalState, inventory: { stone: 10 }, ownedMachines: ['kiln'] },
  })
  expect(list.ready.map((entry) => entry.id)).toContain(glassStone)
  expect([...list.ready, ...list.almost, ...list.blocked].map((entry) => entry.id).sort())
    .toEqual([glassStone, 'group-a', 'group-b', 'no-output', 'other-item'].sort())
  expect(product('group-a', document).blocks.flat().map(({ id }) => id)).toEqual(['group-a'])
})

test('insumos de métodos com várias exigências não viram combinações novas', () => {
  const first = catalog.recipes.find((recipe) => recipe.id === silverFurnace)!
  const second = { ...first, id: 'recipe-silver-alternative' }
  const document = {
    ...catalog,
    recipes: [first, second],
    recipeIngredients: [
      ...catalog.recipeIngredients,
      { recipeId: second.id, position: 1, itemId: 'bronze-ore', groupId: null, quantity: 5, alternativeKey: null },
      { recipeId: second.id, position: 2, itemId: 'wood', groupId: null, quantity: 1, alternativeKey: null },
    ],
  }
  const state = { ...personalState, inventory: { 'silver-ore': 5, wood: 1 }, ownedMachines: ['furnace'] }
  const result = listRecipeProducts({ catalog: document, language: 'en', personalState: state })
  expect(result.ready).toEqual([])
  expect(product(first.id, document).blocks.map(([method]) => method.ingredients.map(({ itemId }) => itemId)))
    .toEqual([['silver-ore', 'coal'], ['bronze-ore', 'wood']])
})

test('um produto quase pronto ignora o método bloqueado e respeita o desbloqueio do método quase pronto', () => {
  const glass = catalog.recipes.find((recipe) => recipe.id === glassScrap)!
  const locked = {
    ...glass, id: glassStone, kind: 'crafting', machineId: null,
    unlockKind: 'mastery', unlockMasteryId: 'catching', unlockLevel: 3,
  }
  const document = {
    ...catalog,
    recipes: [glass, locked],
    recipeIngredients: [
      ...catalog.recipeIngredients,
      { recipeId: glass.id, position: 2, itemId: 'coal', groupId: null, quantity: 1, alternativeKey: null },
      { recipeId: glass.id, position: 3, itemId: 'wood', groupId: null, quantity: 1, alternativeKey: null },
    ],
  }
  const state = { ...personalState, inventory: { stone: 10 }, ownedMachines: ['kiln'] }
  const result = listRecipeProducts({ catalog: document, language: 'en', personalState: state })
  expect(result.blocked).toEqual([])
  expect(result.ready).toEqual([])
  expect(result.almost).toEqual([
    expect.objectContaining({ id: glassStone, missing: [expect.objectContaining({ kind: 'mastery' })] }),
  ])
})
