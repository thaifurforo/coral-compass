import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type {
  CatalogDocument,
  CatalogItem,
  CatalogRecipe,
  GameIcon,
  GameTerm,
} from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { resolveDisplayName } from './display-name.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { getItem } from './get-item.ts'
import { getRecipe as getLegacyRecipe } from './get-recipe.ts'
import { getRecipe, getRecipeProduct, listRecipeProducts, searchRecipes } from './recipes.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

let publicCatalog: CatalogDocument

beforeAll(async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  if (!loaded.ok) throw new Error('Catálogo público indisponível.')
  publicCatalog = loaded.catalog
})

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

function term(
  id: string,
  kind: string,
  nameEn: string,
  namePtBr: string,
  extras: Partial<GameTerm> = {},
): GameTerm {
  return {
    id,
    kind,
    nameEn,
    namePtBr,
    ptBrStatus: 'confirmed',
    sourceId: `source-${id}`,
    ...extras,
  }
}

function item(id: string, termId = id): CatalogItem {
  return { id, termId, sellable: true, hasQuality: true, museumDonatable: false }
}

function icon(termId: string): GameIcon {
  return {
    termId,
    assetPath: `icons/${termId}.png`,
    iconStatus: 'informed',
    sourceId: `source-${termId}`,
  }
}

function edgeCatalog(): CatalogDocument {
  const terms: GameTerm[] = [
    term('pot', 'utensil', 'Pot', 'Panela'),
    term('stew-item', 'item', 'Hearty stew', 'Ensopado'),
    term('recipe-stew-old', 'recipe', 'Hearty stew', 'Ensopado antigo'),
    term('recipe-stew-variant', 'recipe', 'Hearty stew', 'Ensopado variante'),
    term('serving-item', 'item', 'Stew serving', 'Porção de ensopado'),
    term('recipe-serving', 'recipe', 'Stew serving', 'Porção de ensopado'),
    term('dish-a-item', 'item', 'House special', 'Especial da casa'),
    term('recipe-dish-a', 'recipe', 'Old house special', 'Especial velho A'),
    term('dish-b-item', 'item', 'House special', 'Especial da casa'),
    term('recipe-dish-b', 'recipe', 'Other house special', 'Especial velho B'),
    term('chest-item', 'item', 'Wood chest', 'Baú de madeira'),
    term('recipe-chest', 'recipe', 'Craft chest', 'Baú de criação'),
    term('smelt-item', 'item', 'Metal bar', 'Barra de metal'),
    term('recipe-smelt', 'recipe', 'Processed bar', 'Barra processada'),
    term('recipe-group-dish', 'recipe', 'Group feast', 'Festa em grupo'),
    term('missing-output-term', 'recipe', 'Lost dish', 'Prato perdido'),
    term('empty-output-term', 'recipe', 'No output dish', 'Prato sem saída'),
    term('recipe-termless', 'recipe', 'Termless recipe', 'Receita sem termo'),
  ]

  const recipes: CatalogRecipe[] = [
    {
      id: 'cooking-a',
      termId: 'recipe-stew-old',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'stew',
      outputQuantity: 1,
    },
    {
      id: 'cooking-b',
      termId: 'recipe-stew-variant',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'stew',
      outputQuantity: 2,
    },
    {
      id: 'recipe-serving',
      termId: 'recipe-serving',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'serving',
      outputQuantity: 1,
    },
    {
      id: 'recipe-dish-a',
      termId: 'recipe-dish-a',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'dish-a',
      outputQuantity: 1,
    },
    {
      id: 'recipe-dish-b',
      termId: 'recipe-dish-b',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'dish-b',
      outputQuantity: 1,
    },
    {
      id: 'recipe-chest',
      termId: 'recipe-chest',
      kind: 'crafting',
      utensilId: null,
      outputItemId: 'chest',
      outputQuantity: 1,
    },
    {
      id: 'recipe-smelt',
      termId: 'recipe-smelt',
      kind: 'processing',
      utensilId: null,
      outputItemId: 'smelt',
      outputQuantity: 1,
    },
    {
      id: 'recipe-group-dish',
      termId: 'recipe-group-dish',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'stew',
      outputQuantity: 1,
      outputGroupId: 'group-a',
    },
    {
      id: 'recipe-missing-output',
      termId: 'missing-output-term',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'ghost',
      outputQuantity: 1,
    },
    {
      id: 'recipe-empty-output',
      termId: 'empty-output-term',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: '',
      outputQuantity: 1,
    },
    {
      id: 'recipe-termless',
      termId: 'recipe-termless',
      kind: 'cooking',
      utensilId: 'pot',
      outputItemId: 'termless',
      outputQuantity: 1,
    },
  ]

  return {
    manifest: { catalogVersion: 'seed-t213', generatedAt: '2027-01-01' },
    sources: [],
    terms,
    items: [
      item('stew', 'stew-item'),
      item('serving', 'serving-item'),
      item('dish-a', 'dish-a-item'),
      item('dish-b', 'dish-b-item'),
      item('chest', 'chest-item'),
      item('smelt', 'smelt-item'),
      item('termless', 'missing-term'),
    ],
    utensils: [{ id: 'pot', termId: 'pot' }],
    machines: [],
    masteries: [],
    icons: terms.map((entry) => icon(entry.id)),
    itemPrices: [],
    plantingFacts: [],
    recipes,
    recipeIngredients: [
      {
        recipeId: 'recipe-serving',
        position: 1,
        quantity: 1,
        itemId: 'stew',
        groupId: null,
        alternativeKey: null,
      },
    ],
    ingredientGroups: [],
    ingredientGroupMembers: [],
    itemTypes: [],
    itemTypeMembers: [],
    artisanUses: [],
    templeOfferings: [],
    offeringRequirements: [],
  }
}

function productRows(list: ReturnType<typeof listRecipeProducts>) {
  return [...list.ready, ...list.almost, ...list.blocked]
}

test.each(['pt-BR', 'en'] as const)(
  'T-213: Acelga salteada usa nome e busca canônicos em %s na busca, listagem e fichas',
  (language) => {
    const expected = language === 'pt-BR' ? 'Acelga salteada' : 'Sauteed chard'
    const recipeId = 'recipe-sauteed-chard'
    const itemId = 'sauteed-chard'

    const search = searchRecipes({ catalog: publicCatalog, query: expected, language })
    const hit = search.hits.find((entry) => entry.id === recipeId)
    expect(hit?.displayName).toEqual({
      text: expected,
      language,
      ptBrConfirmed: true,
      ptBrResolved: true,
    })
    expect(hit?.icon).toEqual({
      status: 'informed',
      path: '/catalog/icons/recipe-sauteed-chard.png',
    })

    const listed = listRecipeProducts({
      catalog: publicCatalog,
      language,
      query: expected,
      kind: 'cooking',
      personalState: emptyState(),
    })
    const row = productRows(listed).find((entry) => entry.key === `item:${itemId}`)
    expect(row?.id).toBe(recipeId)
    expect(row?.displayName.text).toBe(expected)
    expect(row?.icon).toEqual({
      status: 'informed',
      path: '/catalog/icons/recipe-sauteed-chard.png',
    })

    const sheet = getRecipe({ catalog: publicCatalog, recipeId, language })
    expect(sheet.ok && sheet.recipe.displayName).toEqual({
      text: expected,
      language,
      ptBrConfirmed: true,
      ptBrResolved: true,
    })
    expect(sheet.ok && sheet.recipe.icon).toEqual({
      status: 'informed',
      path: '/catalog/icons/recipe-sauteed-chard.png',
    })

    const legacy = getLegacyRecipe({ catalog: publicCatalog, recipeId, language })
    expect(legacy.ok && legacy.recipe.displayName.text).toBe(expected)

    const product = getRecipeProduct({ catalog: publicCatalog, recipeId, language })
    if (!product.ok) throw new Error('Ficha do produto ausente.')
    expect(product.product.displayName.text).toBe(expected)
    expect(product.product.icon).toEqual({
      status: 'informed',
      path: '/catalog/icons/recipe-sauteed-chard.png',
    })
    expect(product.product.blocks.flat().map((method) => method.displayName.text)).toEqual([expected])

    const itemSheet = getItem({ catalog: publicCatalog, itemId, language })
    if (!itemSheet.ok) throw new Error('Ficha do item ausente.')
    expect(itemSheet.item.displayName.text).toBe(expected)
    expect(itemSheet.item.producingRecipes).toEqual([
      {
        recipeId,
        recipeName: {
          text: expected,
          language,
          ptBrConfirmed: true,
          ptBrResolved: true,
        },
        recipeIcon: {
          status: 'informed',
          path: '/catalog/icons/recipe-sauteed-chard.png',
        },
      },
    ])
    expect(itemSheet.item.uses).toEqual([])
  },
)

test('T-213: o nome antigo do prato não volta como alias na busca em português', () => {
  expect(searchRecipes({ catalog: publicCatalog, query: 'Acelga Refogada', language: 'pt-BR' })).toEqual({
    status: 'no-result',
    hits: [],
  })
  expect(
    productRows(
      listRecipeProducts({
        catalog: publicCatalog,
        language: 'pt-BR',
        query: 'Acelga Refogada',
        kind: 'cooking',
        personalState: emptyState(),
      }),
    ),
  ).toEqual([])
})

test.each(['pt-BR', 'en'] as const)(
  'T-213: todos os vínculos publicados de cozinha usam o termo do item em %s sem alterar o catálogo',
  (language) => {
    const snapshot = JSON.stringify(publicCatalog)
    const terms = new Map(publicCatalog.terms.map((entry) => [entry.id, entry]))
    const items = new Map(publicCatalog.items.map((entry) => [entry.id, entry]))
    const cooking = publicCatalog.recipes.filter((recipe) => recipe.kind === 'cooking')
    expect(cooking).toHaveLength(106)
    expect(cooking.every((recipe) => !recipe.outputGroupId && recipe.outputItemId)).toBe(true)

    for (const recipe of cooking) {
      const outputItem = items.get(recipe.outputItemId)
      const outputTerm = outputItem ? terms.get(outputItem.termId) : undefined
      if (!outputItem || !outputTerm) throw new Error(`Produto ausente para ${recipe.id}.`)
      const expected = resolveDisplayName(outputTerm, language)

      const sheet = getRecipe({ catalog: publicCatalog, recipeId: recipe.id, language })
      if (!sheet.ok) throw new Error(`Ficha ausente para ${recipe.id}.`)
      expect(sheet.recipe.displayName).toEqual(expected)

      const legacy = getLegacyRecipe({ catalog: publicCatalog, recipeId: recipe.id, language })
      if (!legacy.ok) throw new Error(`Ficha legada ausente para ${recipe.id}.`)
      expect(legacy.recipe.displayName).toEqual(expected)

      const product = getRecipeProduct({ catalog: publicCatalog, recipeId: recipe.id, language })
      if (!product.ok) throw new Error(`Produto ausente para ${recipe.id}.`)
      expect(product.product.displayName).toEqual(expected)
      expect(product.product.blocks.flat().map((method) => method.displayName)).toEqual([expected])

      const hit = searchRecipes({ catalog: publicCatalog, query: expected.text, language }).hits
        .find((entry) => entry.id === recipe.id)
      expect(hit?.displayName).toEqual(expected)

      const listed = productRows(
        listRecipeProducts({
          catalog: publicCatalog,
          language,
          query: expected.text,
          kind: 'cooking',
          personalState: emptyState(),
        }),
      ).find((entry) => entry.key === `item:${recipe.outputItemId}`)
      expect(listed?.displayName).toEqual(expected)

      const itemSheet = getItem({ catalog: publicCatalog, itemId: recipe.outputItemId, language })
      if (!itemSheet.ok) throw new Error(`Ficha ausente para ${recipe.outputItemId}.`)
      const expectedProducers = publicCatalog.recipes
        .filter((entry) => entry.kind === 'cooking' && entry.outputItemId === recipe.outputItemId && !entry.outputGroupId)
        .map((entry) => entry.id)
      expect(itemSheet.item.producingRecipes.map((entry) => entry.recipeId)).toEqual(expectedProducers)
      const producer = itemSheet.item.producingRecipes.find((entry) => entry.recipeId === recipe.id)
      expect(producer?.recipeName).toEqual(expected)
      expect(producer?.recipeIcon.status).toBe('informed')
    }

    expect(JSON.stringify(publicCatalog)).toBe(snapshot)
  },
)

test.each(['pt-BR', 'en'] as const)(
  'T-213: item que também é ingrediente separa receitas produtoras de usos em %s',
  (language) => {
    const expectedName = language === 'pt-BR' ? 'Pão' : 'Bread'
    const result = getItem({ catalog: publicCatalog, itemId: 'bread', language })
    if (!result.ok) throw new Error('Ficha de Pão ausente.')

    expect(result.item.producingRecipes.map((entry) => entry.recipeId)).toEqual(['recipe-bread'])
    expect(result.item.producingRecipes[0]?.recipeName.text).toBe(expectedName)
    expect(result.item.producingRecipes[0]?.recipeIcon).toEqual({
      status: 'informed',
      path: '/catalog/icons/recipe-bread.png',
    })
    expect(result.item.uses.map((entry) => entry.recipeId).sort()).toEqual([
      'recipe-fish-sandwich',
      'recipe-rainbow-sandwich',
      'recipe-summer-burger',
    ])
    expect(result.item.uses.map((entry) => entry.recipeId)).not.toContain('recipe-bread')
  },
)

test('T-213: item existente sem produção de cozinha não ganha receitas produtoras', () => {
  for (const itemId of ['turnip', 'glass']) {
    for (const language of ['pt-BR', 'en'] as const) {
      const result = getItem({ catalog: publicCatalog, itemId, language })
      if (!result.ok) throw new Error(`Ficha ausente: ${itemId}.`)
      expect(result.item.producingRecipes).toEqual([])
    }
  }
})

test.each(['pt-BR', 'en'] as const)(
  'T-213: métodos múltiplos são preservados e deduplicados por ID da receita em %s',
  (language) => {
    const catalog = edgeCatalog()
    const expected = language === 'pt-BR'
      ? { text: 'Ensopado', ptBrConfirmed: true }
      : { text: 'Hearty stew', ptBrConfirmed: true }
    const withDuplicate = {
      ...catalog,
      recipes: [...catalog.recipes, { ...catalog.recipes[0] }],
    }

    const itemSheet = getItem({ catalog: withDuplicate, itemId: 'stew', language })
    if (!itemSheet.ok) throw new Error('Ficha de ensopado ausente.')
    expect(itemSheet.item.producingRecipes.map((entry) => entry.recipeId)).toEqual([
      'cooking-a',
      'cooking-b',
    ])
    expect(itemSheet.item.producingRecipes.map((entry) => entry.recipeName)).toEqual([
      expect.objectContaining(expected),
      expect.objectContaining(expected),
    ])
    expect(itemSheet.item.producingRecipes.map((entry) => entry.recipeIcon)).toEqual([
      { status: 'informed', path: '/catalog/icons/recipe-stew-old.png' },
      { status: 'informed', path: '/catalog/icons/recipe-stew-variant.png' },
    ])
    expect(itemSheet.item.uses.map((entry) => entry.recipeId)).toEqual(['recipe-serving'])
    expect(itemSheet.item.uses[0]?.recipeName.text)
      .toBe(language === 'pt-BR' ? 'Porção de ensopado' : 'Stew serving')

    const product = getRecipeProduct({ catalog, recipeId: 'cooking-b', language })
    if (!product.ok) throw new Error('Produto de ensopado ausente.')
    expect(product.product.displayName).toEqual(expect.objectContaining(expected))
    expect(product.product.blocks.flat().map((method) => method.id)).toEqual([
      'cooking-a',
      'cooking-b',
    ])
    expect(product.product.blocks.flat().map((method) => method.displayName.text))
      .toEqual([expected.text, expected.text])

    const listed = productRows(
      listRecipeProducts({ catalog, language, query: expected.text, kind: 'cooking', personalState: emptyState() }),
    )
    const stew = listed.find((entry) => entry.key === 'item:stew')
    expect(stew?.displayName).toEqual(expect.objectContaining(expected))
    expect(stew?.id === 'cooking-a' || stew?.id === 'cooking-b').toBe(true)

    const oldName = language === 'pt-BR' ? 'Ensopado variante' : 'Other house special'
    expect(searchRecipes({ catalog, query: oldName, language }).hits.map((hit) => hit.id))
      .not.toContain('cooking-b')
  },
)

test.each(['pt-BR', 'en'] as const)(
  'T-213: homônimos com IDs distintos continuam separados em %s',
  (language) => {
    const catalog = edgeCatalog()
    const expected = language === 'pt-BR' ? 'Especial da casa' : 'House special'

    const sheetA = getItem({ catalog, itemId: 'dish-a', language })
    const sheetB = getItem({ catalog, itemId: 'dish-b', language })
    if (!sheetA.ok || !sheetB.ok) throw new Error('Fichas homônimas ausentes.')
    expect(sheetA.item.producingRecipes.map((entry) => entry.recipeId)).toEqual(['recipe-dish-a'])
    expect(sheetB.item.producingRecipes.map((entry) => entry.recipeId)).toEqual(['recipe-dish-b'])
    expect(sheetA.item.producingRecipes[0]?.recipeName.text).toBe(expected)
    expect(sheetB.item.producingRecipes[0]?.recipeName.text).toBe(expected)

    const listed = productRows(
      listRecipeProducts({ catalog, language, query: expected, kind: 'cooking', personalState: emptyState() }),
    )
    expect(listed.map((entry) => entry.key).sort()).toEqual(['item:dish-a', 'item:dish-b'])
    expect(listed.map((entry) => entry.displayName.text)).toEqual([expected, expected])

    const hits = searchRecipes({ catalog, query: expected, language }).hits
    expect(hits.filter((hit) => hit.id === 'recipe-dish-a' || hit.id === 'recipe-dish-b'))
      .toMatchObject([
        { id: 'recipe-dish-a', displayName: { text: expected } },
        { id: 'recipe-dish-b', displayName: { text: expected } },
      ])
  },
)

test.each(['pt-BR', 'en'] as const)(
  'T-213: Criação, processamento e saída de grupo não herdam o nome do item em %s',
  (language) => {
    const catalog = edgeCatalog()
    const craftingName = language === 'pt-BR' ? 'Baú de criação' : 'Craft chest'
    const craftingItemName = language === 'pt-BR' ? 'Baú de madeira' : 'Wood chest'
    const processingName = language === 'pt-BR' ? 'Barra processada' : 'Processed bar'
    const processingItemName = language === 'pt-BR' ? 'Barra de metal' : 'Metal bar'
    const groupName = language === 'pt-BR' ? 'Festa em grupo' : 'Group feast'
    const itemName = language === 'pt-BR' ? 'Ensopado' : 'Hearty stew'

    const crafting = getRecipe({ catalog, recipeId: 'recipe-chest', language })
    expect(crafting.ok && crafting.recipe.displayName.text).toBe(craftingName)
    const craftingProduct = getRecipeProduct({ catalog, recipeId: 'recipe-chest', language })
    expect(craftingProduct.ok && craftingProduct.product.displayName.text).toBe(craftingName)
    expect(
      searchRecipes({ catalog, query: craftingName, language }).hits.map((hit) => hit.id),
    ).toContain('recipe-chest')
    expect(
      searchRecipes({ catalog, query: craftingItemName, language }).hits.map((hit) => hit.id),
    ).not.toContain('recipe-chest')

    const processing = getRecipe({ catalog, recipeId: 'recipe-smelt', language })
    expect(processing.ok && processing.recipe.displayName.text).toBe(processingName)
    const processingProduct = getRecipeProduct({ catalog, recipeId: 'recipe-smelt', language })
    expect(processingProduct.ok && processingProduct.product.displayName.text).toBe(processingName)
    expect(
      searchRecipes({ catalog, query: processingItemName, language }).hits.map((hit) => hit.id),
    ).not.toContain('recipe-smelt')

    const group = getRecipe({ catalog, recipeId: 'recipe-group-dish', language })
    expect(group.ok && group.recipe.displayName.text).toBe(groupName)
    const groupProduct = getRecipeProduct({ catalog, recipeId: 'recipe-group-dish', language })
    expect(groupProduct.ok && groupProduct.product.displayName.text).toBe(groupName)
    expect(
      searchRecipes({ catalog, query: groupName, language }).hits.map((hit) => hit.id),
    ).toContain('recipe-group-dish')
    expect(
      searchRecipes({ catalog, query: itemName, language }).hits.map((hit) => hit.id),
    ).not.toContain('recipe-group-dish')
    const productGroupRow = productRows(
      listRecipeProducts({ catalog, language, query: groupName, personalState: emptyState() }),
    ).find((entry) => entry.key === 'recipe:recipe-group-dish')
    expect(productGroupRow?.displayName.text).toBe(groupName)

    for (const itemId of ['chest', 'smelt']) {
      const itemSheet = getItem({ catalog, itemId, language })
      expect(itemSheet.ok && itemSheet.item.producingRecipes).toEqual([])
    }
    const stew = getItem({ catalog, itemId: 'stew', language })
    expect(stew.ok && stew.item.producingRecipes.map((entry) => entry.recipeId))
      .not.toContain('recipe-group-dish')
  },
)

test('T-213: saída ausente ou termo ausente cai para o termo da receita sem quebrar', () => {
  const catalog = edgeCatalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const missingOutput = getRecipe({ catalog, recipeId: 'recipe-missing-output', language })
    expect(missingOutput.ok && missingOutput.recipe.displayName.text)
      .toBe(language === 'pt-BR' ? 'Prato perdido' : 'Lost dish')
    const missingProduct = getRecipeProduct({ catalog, recipeId: 'recipe-missing-output', language })
    expect(missingProduct.ok && missingProduct.product.displayName.text)
      .toBe(language === 'pt-BR' ? 'Prato perdido' : 'Lost dish')

    const emptyOutput = getRecipe({ catalog, recipeId: 'recipe-empty-output', language })
    expect(emptyOutput.ok && emptyOutput.recipe.displayName.text)
      .toBe(language === 'pt-BR' ? 'Prato sem saída' : 'No output dish')

    const termless = getRecipe({ catalog, recipeId: 'recipe-termless', language })
    expect(termless.ok && termless.recipe.displayName.text)
      .toBe(language === 'pt-BR' ? 'Receita sem termo' : 'Termless recipe')
  }

  expect(searchRecipes({ catalog, query: 'Lost dish', language: 'en' }).hits.map((hit) => hit.id))
    .toContain('recipe-missing-output')
  expect(searchRecipes({ catalog, query: 'Prato sem saída', language: 'pt-BR' }).hits.map((hit) => hit.id))
    .toContain('recipe-empty-output')
  const termlessItem = getItem({ catalog, itemId: 'termless', language: 'en' })
  expect(termlessItem.ok && termlessItem.item.producingRecipes.map((entry) => entry.recipeId))
    .toEqual(['recipe-termless'])
})

test('T-213: item ausente continua sendo erro', () => {
  const result = getItem({ catalog: edgeCatalog(), itemId: 'absent-item', language: 'pt-BR' })
  expect(result.ok).toBe(false)
  if (result.ok) return
  expect(result.error.message.length).toBeGreaterThan(0)
})
