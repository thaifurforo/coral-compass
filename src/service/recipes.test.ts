import { expect, test } from 'vitest'
import type {
  CatalogDocument,
  CatalogIngredientGroup,
  CatalogIngredientGroupMember,
  CatalogItem,
  CatalogRecipe,
  CatalogRecipeIngredient,
  CatalogUtensil,
  GameIcon,
  GameTerm,
} from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { withDefaultGiftFields } from './gift-scope.ts'
import { getRecipe, listRecipeReadiness, searchRecipes } from './recipes.ts'

function term(
  id: string,
  kind: string,
  nameEn: string,
  extras: Partial<GameTerm> = {},
): GameTerm {
  return {
    id,
    kind,
    nameEn,
    namePtBr: null,
    ptBrStatus: 'unconfirmed',
    sourceId: `wiki-${id}`,
    ...extras,
  }
}

function item(id: string): CatalogItem {
  return { id, termId: id, sellable: true, hasQuality: true, museumDonatable: false }
}

function icon(termId: string): GameIcon {
  return {
    termId,
    assetPath: `icons/${termId}.png`,
    iconStatus: 'informed',
    sourceId: `wiki-${termId}`,
  }
}

const terms: GameTerm[] = [
  term('recipe-fish-soup', 'recipe', 'Fish soup'),
  term('recipe-confirmed', 'recipe', 'Turnip stew', {
    namePtBr: 'Ensopado-fixture',
    ptBrStatus: 'confirmed',
    sourceId: 'game-text-fixture',
  }),
  term('recipe-craft', 'recipe', 'Wood plank'),
  term('recipe-mastery-craft', 'recipe', 'Bee house'),
  term('recipe-lab-craft', 'recipe', 'Auto fertilizer'),
  term('recipe-bronze-bar', 'recipe', 'Bronze bar'),
  term('recipe-alt', 'recipe', 'Seafood plate'),
  term('recipe-qty', 'recipe', 'Hearty soup'),
  term('recipe-blocked', 'recipe', 'Banquet'),
  term('fish-soup', 'item', 'Fish soup'),
  term('stew-fixture', 'item', 'Turnip stew', {
    namePtBr: 'Ensopado-fixture',
    ptBrStatus: 'confirmed',
    sourceId: 'game-text-fixture',
  }),
  term('seafood-plate', 'item', 'Seafood plate'),
  term('hearty-soup', 'item', 'Hearty soup'),
  term('banquet', 'item', 'Banquet'),
  term('sake', 'item', 'Sake'),
  term('shrimp', 'item', 'Shrimp'),
  term('crab', 'item', 'Crab'),
  term('turnip', 'item', 'Turnip'),
  term('cauliflower', 'item', 'Cauliflower'),
  term('wood', 'item', 'Wood'),
  term('flour', 'item', 'Flour'),
  term('egg', 'item', 'Egg'),
  term('milk', 'item', 'Milk'),
  term('butter', 'item', 'Butter'),
  term('any-fish', 'ingredient-group', 'Any fish'),
  term('any-vegetable', 'ingredient-group', 'Any vegetable'),
  term('pot', 'utensil', 'Pot'),
  term('furnace', 'machine', 'Furnace'),
  term('catching', 'mastery', 'Catching'),
  term('bronze-ore', 'item', 'Bronze ore'),
  term('coal', 'item', 'Coal'),
  term('bronze-bar', 'item', 'Bronze bar'),
]

const items: CatalogItem[] = [
  item('fish-soup'),
  item('stew-fixture'),
  item('seafood-plate'),
  item('hearty-soup'),
  item('banquet'),
  item('sake'),
  item('shrimp'),
  item('crab'),
  item('turnip'),
  item('cauliflower'),
  item('wood'),
  item('flour'),
  item('egg'),
  item('milk'),
  item('butter'),
  item('bronze-ore'),
  item('coal'),
  item('bronze-bar'),
]

const utensils: CatalogUtensil[] = [{ id: 'pot', termId: 'pot' }]

const recipes: CatalogRecipe[] = [
  {
    id: 'recipe-fish-soup',
    termId: 'recipe-fish-soup',
    kind: 'cooking',
    utensilId: 'pot',
    outputItemId: 'fish-soup',
    outputQuantity: 2,
  },
  {
    id: 'recipe-confirmed',
    termId: 'recipe-confirmed',
    kind: 'cooking',
    utensilId: 'pot',
    outputItemId: 'stew-fixture',
    outputQuantity: 1,
  },
  {
    id: 'recipe-craft',
    termId: 'recipe-craft',
    kind: 'crafting',
    utensilId: null,
    outputItemId: 'wood',
    outputQuantity: 1,
    unlockKind: 'initially',
    unlockText: 'Started with',
  },
  {
    id: 'recipe-mastery-craft',
    termId: 'recipe-mastery-craft',
    kind: 'crafting',
    utensilId: null,
    outputItemId: 'wood',
    outputQuantity: 1,
    unlockKind: 'mastery',
    unlockMasteryId: 'catching',
    unlockLevel: 3,
    unlockText: 'Catching level 3',
  },
  {
    id: 'recipe-lab-craft',
    termId: 'recipe-lab-craft',
    kind: 'crafting',
    utensilId: null,
    outputItemId: 'wood',
    outputQuantity: 1,
    unlockKind: 'lab',
    unlockText: 'Lab',
  },
  {
    id: 'recipe-bronze-bar',
    termId: 'recipe-bronze-bar',
    kind: 'processing',
    utensilId: null,
    machineId: 'furnace',
    processingTime: '1h',
    processingTimeStatus: 'informed',
    outputItemId: 'bronze-bar',
    outputQuantity: 1,
  },
  {
    id: 'recipe-alt',
    termId: 'recipe-alt',
    kind: 'cooking',
    utensilId: 'pot',
    outputItemId: 'seafood-plate',
    outputQuantity: 1,
  },
  {
    id: 'recipe-qty',
    termId: 'recipe-qty',
    kind: 'cooking',
    utensilId: 'pot',
    outputItemId: 'hearty-soup',
    outputQuantity: 1,
  },
  {
    id: 'recipe-blocked',
    termId: 'recipe-blocked',
    kind: 'cooking',
    utensilId: 'pot',
    outputItemId: 'banquet',
    outputQuantity: 1,
  },
]

const recipeIngredients: CatalogRecipeIngredient[] = [
  {
    recipeId: 'recipe-fish-soup',
    position: 1,
    quantity: 1,
    itemId: 'sake',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-fish-soup',
    position: 2,
    quantity: 1,
    itemId: null,
    groupId: 'any-fish',
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-fish-soup',
    position: 3,
    quantity: 1,
    itemId: null,
    groupId: 'any-vegetable',
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-confirmed',
    position: 1,
    quantity: 1,
    itemId: 'turnip',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-craft',
    position: 1,
    quantity: 2,
    itemId: 'wood',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-mastery-craft',
    position: 1,
    quantity: 2,
    itemId: 'wood',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-lab-craft',
    position: 1,
    quantity: 2,
    itemId: 'wood',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-bronze-bar',
    position: 1,
    quantity: 5,
    itemId: 'bronze-ore',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-bronze-bar',
    position: 2,
    quantity: 1,
    itemId: 'coal',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-alt',
    position: 1,
    quantity: 1,
    itemId: 'shrimp',
    groupId: null,
    alternativeKey: 'seafood',
  },
  {
    recipeId: 'recipe-alt',
    position: 2,
    quantity: 1,
    itemId: 'crab',
    groupId: null,
    alternativeKey: 'seafood',
  },
  {
    recipeId: 'recipe-qty',
    position: 1,
    quantity: 10,
    itemId: 'flour',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-blocked',
    position: 1,
    quantity: 1,
    itemId: 'flour',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-blocked',
    position: 2,
    quantity: 1,
    itemId: 'egg',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-blocked',
    position: 3,
    quantity: 1,
    itemId: 'milk',
    groupId: null,
    alternativeKey: null,
  },
  {
    recipeId: 'recipe-blocked',
    position: 4,
    quantity: 1,
    itemId: 'butter',
    groupId: null,
    alternativeKey: null,
  },
]

const ingredientGroups: CatalogIngredientGroup[] = [
  { id: 'any-fish', termId: 'any-fish' },
  { id: 'any-vegetable', termId: 'any-vegetable' },
]

const ingredientGroupMembers: CatalogIngredientGroupMember[] = [
  { groupId: 'any-fish', itemId: 'shrimp' },
  { groupId: 'any-vegetable', itemId: 'turnip' },
  { groupId: 'any-vegetable', itemId: 'cauliflower' },
]

const catalog: CatalogDocument = {
  manifest: { catalogVersion: 'seed-0.1.1', generatedAt: '2026-12-26' },
  sources: [],
  terms,
  items,
  utensils,
  machines: [{ id: 'furnace', termId: 'furnace' }],
  masteries: [{ id: 'catching', termId: 'catching' }],
  icons: terms.map((entry) => icon(entry.id)),
  itemPrices: [],
  plantingFacts: [],
  recipes,
  recipeIngredients,
  ingredientGroups,
  ingredientGroupMembers,
  itemTypes: [],
  itemTypeMembers: [],
  artisanUses: [],
  templeOfferings: [],
  offeringRequirements: [],
}

function emptyState(overrides: Partial<PlayerState> = {}): PlayerState {
  return withDefaultGiftFields({
    schemaVersion: 1,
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
    ...overrides,
  })
}

function namesOf(entries: { displayName: { text: string } }[]): string[] {
  return entries.map((entry) => entry.displayName.text)
}

test('a busca pelo nome completo em inglês encontra Fish soup', () => {
  const result = searchRecipes({
    catalog,
    query: 'Fish soup',
    language: 'pt-BR',
  })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toEqual(['recipe-fish-soup'])
  expect(result.hits[0]?.displayName.text).toBe('Fish soup')
  expect(result.hits[0]?.displayName.ptBrConfirmed).toBe(false)
  expect(result.hits[0]?.icon).toEqual({
    status: 'informed',
    path: '/catalog/icons/recipe-fish-soup.png',
  })
})

test('um trecho do nome encontra a receita sem diferenciar maiúsculas', () => {
  const result = searchRecipes({
    catalog,
    query: 'SOUP',
    language: 'en',
  })

  expect(result.hits.map((hit) => hit.id)).toContain('recipe-fish-soup')
})

test('a busca pelo nome em pt-BR confirmado encontra a receita', () => {
  const result = searchRecipes({
    catalog,
    query: 'Ensopado-fixture',
    language: 'en',
  })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toEqual(['recipe-confirmed'])
})

test('nome pt-BR não confirmado não entra na busca de receita', () => {
  const result = searchRecipes({
    catalog,
    query: 'Sopa-inventada',
    language: 'pt-BR',
  })

  expect(result.status).toBe('no-result')
  expect(result.hits).toEqual([])
})

test('com menos de duas letras a busca de receita fica vazia', () => {
  const result = searchRecipes({
    catalog,
    query: 'F',
    language: 'pt-BR',
  })

  expect(result.status).toBe('idle')
  expect(result.hits).toEqual([])
})

test('busca de receita sem resultado devolve lista vazia', () => {
  const result = searchRecipes({
    catalog,
    query: 'zzzz',
    language: 'pt-BR',
  })

  expect(result.status).toBe('no-result')
  expect(result.hits).toEqual([])
})

test('a ficha da receita devolve estoque do item, soma do grupo e do produto', () => {
  const sheet = getRecipe({
    catalog,
    recipeId: 'recipe-fish-soup',
    language: 'en',
    personalState: emptyState({ inventory: { sake: 2, shrimp: 3, turnip: 4, 'fish-soup': 1 } }),
  })

  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.ingredients[0]?.itemId).toBe('sake')
  expect(sheet.recipe.ingredients[0]?.ownedQuantity).toBe(2)
  expect(sheet.recipe.ingredients[1]?.kind).toBe('group')
  expect(sheet.recipe.ingredients[1]?.ownedQuantity).toBe(3)
  expect(sheet.recipe.ingredients[1]?.itemId).toBeNull()
  expect(sheet.recipe.ingredients[2]?.ownedQuantity).toBe(4)
  expect(sheet.recipe.outputItemId).toBe('fish-soup')
  expect(sheet.recipe.ownedQuantity).toBe(1)
})

test('a ficha de Fish soup mostra Sake, Any fish, Any vegetable, Pot e rendimento 2', () => {
  const sheet = getRecipe({
    catalog,
    recipeId: 'recipe-fish-soup',
    language: 'en',
  })

  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.displayName.text).toBe('Fish soup')
  expect(sheet.recipe.kind).toBe('cooking')
  expect(sheet.recipe.outputQuantity).toBe(2)
  expect(sheet.recipe.ingredients.map((entry) => entry.displayName.text)).toEqual([
    'Sake',
    'Any fish',
    'Any vegetable',
  ])
  expect(sheet.recipe.ingredients.map((entry) => entry.quantity)).toEqual([1, 1, 1])
  expect(sheet.recipe.ingredients[1]?.kind).toBe('group')
  expect(sheet.recipe.ingredients[1]?.displayName.text).toBe('Any fish')
  expect(sheet.recipe.ingredients[1]?.displayName.text).not.toBe('Shrimp')
  expect(sheet.recipe.utensil?.displayName.text).toBe('Pot')
  expect(sheet.recipe.icon).toEqual({
    status: 'informed',
    path: '/catalog/icons/recipe-fish-soup.png',
  })
  expect(sheet.recipe.ingredients[0]?.icon.status).toBe('informed')
  expect(sheet.recipe.utensil?.icon.status).toBe('informed')
})

test('a ficha usa o nome do idioma escolhido quando o pt-BR está confirmado', () => {
  const sheet = getRecipe({
    catalog,
    recipeId: 'recipe-confirmed',
    language: 'pt-BR',
  })

  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }
  expect(sheet.recipe.displayName.text).toBe('Ensopado-fixture')
})

test('alternativa explícita da fonte aparece como alternativa', () => {
  const sheet = getRecipe({
    catalog,
    recipeId: 'recipe-alt',
    language: 'en',
  })

  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.ingredients).toHaveLength(1)
  expect(sheet.recipe.ingredients[0]?.kind).toBe('alternative')
  expect(sheet.recipe.ingredients[0]?.displayName.text).toBe('Shrimp or Crab')
  expect(sheet.recipe.ingredients[0]?.alternatives?.map((entry) => entry.displayName.text)).toEqual([
    'Shrimp',
    'Crab',
  ])
})

test('receita de crafting mostra ingredientes, quantidades e rendimento, sem utensílio', () => {
  const sheet = getRecipe({
    catalog,
    recipeId: 'recipe-craft',
    language: 'en',
  })

  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.kind).toBe('crafting')
  expect(sheet.recipe.outputQuantity).toBe(1)
  expect(sheet.recipe.ingredients).toEqual([
    expect.objectContaining({
      kind: 'item',
      quantity: 2,
      displayName: expect.objectContaining({ text: 'Wood' }),
    }),
  ])
  expect(sheet.recipe.utensil).toBeNull()
  expect(sheet.recipe.unlock?.displayName.text).toBe('Started with')
})

test('receita de processamento mostra máquina, tempo e rendimento', () => {
  const sheet = getRecipe({
    catalog,
    recipeId: 'recipe-bronze-bar',
    language: 'en',
  })

  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.kind).toBe('processing')
  expect(sheet.recipe.machine?.displayName.text).toBe('Furnace')
  expect(sheet.recipe.processingTime).toBe('1h')
  expect(sheet.recipe.outputQuantity).toBe(1)
  expect(sheet.recipe.utensil).toBeNull()
})

test('receita do menu Criação mostra o Domínio e o nível de desbloqueio', () => {
  const sheet = getRecipe({
    catalog,
    recipeId: 'recipe-mastery-craft',
    language: 'en',
  })

  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.recipe.unlock?.kind).toBe('mastery')
  expect(sheet.recipe.unlock?.displayName.text).toBe('Catching 3')
})

test('receita inexistente não devolve ficha', () => {
  const sheet = getRecipe({
    catalog,
    recipeId: 'recipe-missing',
    language: 'pt-BR',
  })

  expect(sheet.ok).toBe(false)
})

test('Fish soup fica pronta com Sake, Shrimp, Turnip e Pot', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { sake: 1, shrimp: 1, turnip: 1 },
      ownedUtensils: ['pot'],
    }),
  })

  expect(listed.ready.map((entry) => entry.id)).toContain('recipe-fish-soup')
  expect(listed.almost.map((entry) => entry.id)).not.toContain('recipe-fish-soup')
  expect(listed.blocked.map((entry) => entry.id)).not.toContain('recipe-fish-soup')
})

test('Any fish fica cumprido com a quantidade pedida de Shrimp', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { sake: 1, shrimp: 1, cauliflower: 1 },
      ownedUtensils: ['pot'],
    }),
  })

  const ready = listed.ready.find((entry) => entry.id === 'recipe-fish-soup')
  expect(ready).toBeDefined()
  expect(ready?.missing).toEqual([])
})

test('sem estoque, Fish soup fica bloqueada e mostra o que falta', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState(),
  })

  const blocked = listed.blocked.find((entry) => entry.id === 'recipe-fish-soup')
  expect(listed.ready.map((entry) => entry.id)).not.toContain('recipe-fish-soup')
  expect(blocked).toBeDefined()
  expect(namesOf(blocked?.missing ?? [])).toEqual(
    expect.arrayContaining(['Sake', 'Any fish', 'Any vegetable']),
  )
})

test('quase pronta falta no máximo 2 ingredientes distintos e mostra o que falta', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { sake: 1 },
      ownedUtensils: ['pot'],
    }),
  })

  const almost = listed.almost.find((entry) => entry.id === 'recipe-fish-soup')
  expect(almost).toBeDefined()
  expect(namesOf(almost?.missing ?? [])).toEqual(['Any fish', 'Any vegetable'])
})

test('falta só o utensílio com ingredientes completos deixa a receita quase pronta', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { sake: 1, shrimp: 1, turnip: 1 },
      ownedUtensils: [],
    }),
  })

  const almost = listed.almost.find((entry) => entry.id === 'recipe-fish-soup')
  expect(almost).toBeDefined()
  expect(namesOf(almost?.missing ?? [])).toEqual(['Pot'])
})

test('faltar o utensílio e 1 ou 2 ingredientes continua quase pronta', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { sake: 1 },
      ownedUtensils: [],
    }),
  })

  const almost = listed.almost.find((entry) => entry.id === 'recipe-fish-soup')
  expect(almost).toBeDefined()
  expect(namesOf(almost?.missing ?? [])).toEqual(
    expect.arrayContaining(['Any fish', 'Any vegetable', 'Pot']),
  )
  expect(listed.blocked.map((entry) => entry.id)).not.toContain('recipe-fish-soup')
})

test('falta de quantidade conta como falta daquele ingrediente', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { flour: 8 },
      ownedUtensils: ['pot'],
    }),
  })

  const almost = listed.almost.find((entry) => entry.id === 'recipe-qty')
  expect(almost).toBeDefined()
  expect(namesOf(almost?.missing ?? [])).toEqual(['Flour'])
})

test('três ou mais ingredientes distintos faltando deixam a receita bloqueada', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      ownedUtensils: ['pot'],
    }),
  })

  const blocked = listed.blocked.find((entry) => entry.id === 'recipe-blocked')
  expect(blocked).toBeDefined()
  expect(namesOf(blocked?.missing ?? [])).toEqual(['Flour', 'Egg', 'Milk', 'Butter'])
})

test('crafting fica pronto sem utensílio de cozinha', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { wood: 2 },
      ownedUtensils: [],
    }),
  })

  expect(listed.ready.map((entry) => entry.id)).toContain('recipe-craft')
})

test('craft de Domínio só fica pronto com o nível informado suficiente', () => {
  const unset = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({ inventory: { wood: 2 } }),
  })
  expect(unset.ready.map((entry) => entry.id)).not.toContain('recipe-mastery-craft')
  expect(unset.almost.find((entry) => entry.id === 'recipe-mastery-craft')?.missing.map((entry) => entry.displayName.text)).toEqual([
    'Catching 3',
  ])

  const ready = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { wood: 2 },
      masteryLevels: { ...emptyMasteryLevels(), catching: 3 },
    }),
  })
  expect(ready.ready.map((entry) => entry.id)).toContain('recipe-mastery-craft')
})

test('craft de laboratório mostra o requisito e não entra como pronto', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({ inventory: { wood: 2 } }),
  })

  expect(listed.ready.map((entry) => entry.id)).not.toContain('recipe-lab-craft')
  expect(listed.almost.find((entry) => entry.id === 'recipe-lab-craft')?.missing.map((entry) => entry.displayName.text)).toEqual([
    'Lab',
  ])
})

test('processamento fica pronto com ingredientes e máquina possuída', () => {
  const missingMachine = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { 'bronze-ore': 5, coal: 1 },
    }),
  })
  expect(missingMachine.almost.find((entry) => entry.id === 'recipe-bronze-bar')?.missing.map((entry) => entry.displayName.text)).toEqual([
    'Furnace',
  ])

  const ready = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { 'bronze-ore': 5, coal: 1 },
      ownedMachines: ['furnace'],
    }),
  })
  expect(ready.ready.map((entry) => entry.id)).toContain('recipe-bronze-bar')
})

test('a classificação muda quando o inventário ou os utensílios mudam', () => {
  const empty = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState(),
  })
  const ready = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { sake: 1, shrimp: 1, turnip: 1 },
      ownedUtensils: ['pot'],
    }),
  })

  expect(empty.blocked.map((entry) => entry.id)).toContain('recipe-fish-soup')
  expect(ready.ready.map((entry) => entry.id)).toContain('recipe-fish-soup')
})

test('alternativa explícita pode ser cumprida por qualquer um dos itens', () => {
  const listed = listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({
      inventory: { crab: 1 },
      ownedUtensils: ['pot'],
    }),
  })

  expect(listed.ready.map((entry) => entry.id)).toContain('recipe-alt')
})

test('a prontidão lê o estoque e não grava o catálogo', () => {
  const snapshot = JSON.stringify(catalog)
  listRecipeReadiness({
    catalog,
    language: 'en',
    personalState: emptyState({ inventory: { shrimp: 1 } }),
  })
  expect(JSON.stringify(catalog)).toBe(snapshot)
})
