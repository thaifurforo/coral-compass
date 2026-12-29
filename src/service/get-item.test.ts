import { dirname, join } from 'node:path'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { fileURLToPath } from 'node:url'
import { assert, expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type {
  CatalogDocument,
  CatalogItem,
  GameIcon,
  GameTerm,
  IngredientGroup,
  IngredientGroupMember,
  ItemPrice,
} from '../types/catalog.ts'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { getItem } from './get-item.ts'
import { getRecipe } from './get-recipe.ts'

function personalState(inventory: Record<string, number> = {}): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory,
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...defaultGiftPersonalFields(),
  }
}

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

function term(
  id: string,
  kind: string,
  nameEn: string,
  options?: { namePtBr?: string | null; ptBrStatus?: GameTerm['ptBrStatus'] },
): GameTerm {
  return {
    id,
    kind,
    nameEn,
    namePtBr: options?.namePtBr ?? null,
    ptBrStatus: options?.ptBrStatus ?? 'unconfirmed',
    sourceId: `wiki-${id}`,
  }
}

function icon(termId: string): GameIcon {
  return {
    termId,
    assetPath: `icons/${termId}.png`,
    iconStatus: 'informed',
    sourceId: `wiki-${termId}`,
  }
}

function item(id: string, flags?: Partial<CatalogItem>): CatalogItem {
  return {
    id,
    termId: id,
    sellable: flags?.sellable ?? true,
    hasQuality: flags?.hasQuality ?? true,
    museumDonatable: flags?.museumDonatable ?? false,
  }
}

function price(
  itemId: string,
  quality: string,
  amount: number | null,
  amountStatus = 'informed',
): ItemPrice {
  return { itemId, quality, amount, amountStatus, sourceId: `wiki-${itemId}` }
}

const qualityTerms: GameTerm[] = [
  term('quality-basic', 'quality', 'Basic'),
  term('quality-bronze', 'quality', 'Bronze'),
  term('quality-silver', 'quality', 'Silver'),
  term('quality-gold', 'quality', 'Gold'),
  term('quality-osmium', 'quality', 'Osmium'),
]

function catalogFixture(overrides?: Partial<CatalogDocument>): CatalogDocument {
  return {
    manifest: { catalogVersion: 'seed-0.1.1', generatedAt: '2026-12-26' },
    sources: [],
    terms: [
      term('turnip', 'item', 'Turnip'),
      term('cauliflower', 'item', 'Cauliflower'),
      term('shrimp', 'item', 'Shrimp'),
      term('sake', 'item', 'Sake'),
      term('fish-soup', 'item', 'Fish soup'),
      term('recipe-fish-soup', 'recipe', 'Fish soup'),
      term('any-fish', 'ingredient-group', 'Any fish'),
      term('any-vegetable', 'ingredient-group', 'Any vegetable'),
      term('pot', 'utensil', 'Pot'),
      term('wood', 'item', 'Wood'),
      term('chest', 'item', 'Chest'),
      term('recipe-chest', 'recipe', 'Chest'),
      term('jam', 'item', 'Jam'),
      term('mayonnaise', 'item', 'Mayonnaise'),
      term('keg', 'machine', 'Keg'),
      term('pebble', 'item', 'Pebble'),
      term('token', 'item', 'Token'),
      term('relic', 'item', 'Relic'),
      term('spring-sesajen', 'offering', 'Spring Sesajen'),
      term('crop-altar', 'altar', 'Crop altar'),
      ...qualityTerms,
    ],
    items: [
      item('turnip'),
      item('cauliflower'),
      item('shrimp', { museumDonatable: true }),
      item('sake'),
      item('fish-soup'),
      item('wood', { hasQuality: false }),
      item('chest', { hasQuality: false }),
      item('jam'),
      item('mayonnaise'),
      item('pebble', { hasQuality: false }),
      item('token', { hasQuality: false }),
      item('relic', { sellable: false, hasQuality: false }),
    ],
    utensils: [{ id: 'pot', termId: 'pot' }],
    machines: [],
    masteries: [],
    icons: [
      icon('turnip'),
      icon('cauliflower'),
      icon('shrimp'),
      icon('sake'),
      icon('fish-soup'),
      icon('recipe-fish-soup'),
      icon('any-fish'),
      icon('any-vegetable'),
      icon('pot'),
      icon('wood'),
      icon('chest'),
      icon('recipe-chest'),
      icon('jam'),
      icon('mayonnaise'),
      icon('keg'),
      icon('pebble'),
      icon('token'),
      icon('relic'),
    ],
    itemPrices: [
      price('turnip', 'basic', 40),
      price('turnip', 'bronze', 46),
      price('turnip', 'silver', 52),
      price('turnip', 'gold', 60),
      price('turnip', 'osmium', 80),
      price('cauliflower', 'basic', 175),
      price('cauliflower', 'bronze', 201),
      price('cauliflower', 'silver', 228),
      price('cauliflower', 'gold', 263),
      price('cauliflower', 'osmium', 350),
      price('shrimp', 'basic', 35),
      price('shrimp', 'bronze', 40),
      price('shrimp', 'silver', 46),
      price('shrimp', 'gold', 53),
      price('shrimp', 'osmium', 70),
      price('sake', 'basic', 460),
      price('sake', 'bronze', 530),
      price('sake', 'silver', 600),
      price('sake', 'gold', 690),
      price('sake', 'osmium', 920),
      price('fish-soup', 'basic', 260),
      price('fish-soup', 'bronze', 299),
      price('fish-soup', 'silver', 325),
      price('fish-soup', 'gold', 390),
      price('fish-soup', 'osmium', 520),
      price('wood', 'single', 12),
      price('jam', 'basic', 50),
      price('pebble', 'basic', 50),
      price('relic', 'single', null, 'not-sellable'),
    ],
    plantingFacts: [],
    recipes: [
      {
        id: 'recipe-fish-soup',
        termId: 'recipe-fish-soup',
        kind: 'cooking',
        utensilId: 'pot',
        outputItemId: 'fish-soup',
        outputQuantity: 2,
      },
      {
        id: 'recipe-chest',
        termId: 'recipe-chest',
        kind: 'crafting',
        utensilId: null,
        outputItemId: 'chest',
        outputQuantity: 1,
      },
    ],
    recipeIngredients: [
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
        recipeId: 'recipe-chest',
        position: 1,
        quantity: 20,
        itemId: 'wood',
        groupId: null,
        alternativeKey: null,
      },
    ],
    ingredientGroups: [
      { id: 'any-fish', termId: 'any-fish' },
      { id: 'any-vegetable', termId: 'any-vegetable' },
    ] satisfies IngredientGroup[],
    ingredientGroupMembers: [
      { groupId: 'any-fish', itemId: 'shrimp' },
      { groupId: 'any-vegetable', itemId: 'turnip' },
      { groupId: 'any-vegetable', itemId: 'cauliflower' },
    ] satisfies IngredientGroupMember[],
    itemTypes: [],
    itemTypeMembers: [],
    artisanUses: [],
    templeOfferings: [
      { id: 'spring-sesajen', termId: 'spring-sesajen', altarTermId: 'crop-altar' },
    ],
    offeringRequirements: [
      {
        offeringId: 'spring-sesajen',
        itemId: 'turnip',
        quantity: 1,
        requiredQuality: null,
      },
    ],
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

test('CA-05: item com qualidade mostra Basic, Bronze, Silver, Gold e Osmium', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'turnip', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices.map((row) => row.quality)).toEqual([
    'basic',
    'bronze',
    'silver',
    'gold',
    'osmium',
  ])
  expect(result.item.prices.map((row) => row.qualityName?.text)).toEqual([
    'Basic',
    'Bronze',
    'Silver',
    'Gold',
    'Osmium',
  ])
})

test('CA-05: em pt-BR a qualidade sem texto do jogo aparece em inglês com aviso', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'turnip', language: 'pt-BR' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices[0]?.qualityName).toEqual({
    text: 'Basic',
    language: 'pt-BR',
    ptBrConfirmed: false,
    ptBrResolved: false,
  })
})

test('CA-05: qualidade com texto do jogo confirmado segue o idioma', () => {
  const catalog = catalogFixture({
    terms: catalogFixture().terms.map((entry) =>
      entry.id === 'quality-basic'
        ? { ...entry, namePtBr: 'Básico-fixture', ptBrStatus: 'confirmed' }
        : entry,
    ),
  })

  const result = getItem({ catalog, itemId: 'turnip', language: 'pt-BR' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices[0]?.qualityName?.text).toBe('Básico-fixture')
  expect(result.item.prices[0]?.qualityName?.ptBrConfirmed).toBe(true)
})

test('CA-06: preço próprio da fonte vence o multiplicador', () => {
  const catalog = catalogFixture({
    itemPrices: [
      price('jam', 'basic', 40),
      price('jam', 'bronze', 99),
      price('jam', 'silver', 52),
      price('jam', 'gold', 60),
      price('jam', 'osmium', 80),
    ],
  })

  const result = getItem({ catalog, itemId: 'jam', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices.map((row) => row.amount)).toEqual([40, 99, 52, 60, 80])
  expect(result.item.prices.every((row) => row.amountStatus === 'informed')).toBe(true)
})

test('CA-07: Basic 50 calcula 58, 65, 75 e 100 quando a fonte só informa Basic', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'jam', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices.map((row) => row.amount)).toEqual([50, 58, 65, 75, 100])
  expect(result.item.prices[0]?.amountStatus).toBe('informed')
  expect(result.item.prices.slice(1).every((row) => row.amountStatus === 'calculated')).toBe(true)
})

test('CA-08: item sem qualidade mostra o preço único', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'wood', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices).toEqual([
    {
      quality: 'single',
      qualityName: null,
      amount: 12,
      amountStatus: 'informed',
    },
  ])
})

test('CA-09: item não vendável mostra a condição e não inventa preço', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'relic', language: 'en' })

  assert(result.ok, 'A ficha da relíquia deve ser obtida.')

  expect(result.item.sellable).toBe(false)
  expect(result.item.prices).toEqual([
    { quality: 'single', qualityName: null, amount: null, amountStatus: 'not-sellable' },
  ])
})

test('CA-10: a ficha não aplica Crop Price', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'turnip', language: 'en' })

  assert(result.ok, 'A ficha do nabo deve ser obtida.')

  expect(result.item.prices.map((row) => row.amount)).toEqual([40, 46, 52, 60, 80])
  expect(JSON.stringify(result.item).toLowerCase()).not.toContain('crop price')
})

test('CA-10: a ficha não aplica Crop Price ao calcular preços a partir do básico', () => {
  const catalog = catalogFixture()
  catalog.itemPrices = catalog.itemPrices.filter((row) => row.itemId !== 'turnip' || row.quality === 'basic')
  const result = getItem({ catalog, itemId: 'turnip', language: 'en' })

  assert(result.ok, 'A ficha do nabo com apenas o básico deve ser obtida.')
  expect(result.item.prices.map(({ amount, amountStatus }) => [amount, amountStatus])).toEqual([
    [40, 'informed'], [46, 'calculated'], [52, 'calculated'], [60, 'calculated'], [80, 'calculated'],
  ])
})

test('CA-11: a ficha lista receita de cozinha que pede o item pelo nome', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'sake', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.uses).toHaveLength(1)
  expect(result.item.uses[0]?.recipeId).toBe('recipe-fish-soup')
  expect(result.item.uses[0]?.recipeName.text).toBe('Fish soup')
  expect(result.item.uses[0]?.kind).toBe('cooking')
  expect(result.item.uses[0]?.via).toBe('name')
  expect(result.item.uses[0]?.groupName).toBeNull()
})

test('CA-12: a ficha lista receita de crafting que pede o item pelo nome', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'wood', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.uses).toHaveLength(1)
  expect(result.item.uses[0]?.recipeId).toBe('recipe-chest')
  expect(result.item.uses[0]?.recipeName.text).toBe('Chest')
  expect(result.item.uses[0]?.kind).toBe('crafting')
  expect(result.item.uses[0]?.via).toBe('name')
  expect(result.item.uses[0]?.utensilName).toBeNull()
})

test('CA-13: membro de Any vegetable vê Fish soup pelo grupo', () => {
  const turnip = getItem({ catalog: catalogFixture(), itemId: 'turnip', language: 'en' })
  const cauliflower = getItem({ catalog: catalogFixture(), itemId: 'cauliflower', language: 'en' })

  expect(turnip.ok && cauliflower.ok).toBe(true)
  if (!turnip.ok || !cauliflower.ok) {
    return
  }

  expect(turnip.item.uses[0]?.recipeName.text).toBe('Fish soup')
  expect(turnip.item.uses[0]?.via).toBe('group')
  expect(turnip.item.uses[0]?.groupName?.text).toBe('Any vegetable')
  expect(turnip.item.uses[0]?.utensilName?.text).toBe('Pot')
  expect(cauliflower.item.uses[0]?.groupName?.text).toBe('Any vegetable')
})

test('CA-13: Shrimp entra em Fish soup por Any fish', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'shrimp', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.uses[0]?.recipeName.text).toBe('Fish soup')
  expect(result.item.uses[0]?.groupName?.text).toBe('Any fish')
})

test('CA-13: o nome do grupo e da receita segue o idioma', () => {
  const catalog = catalogFixture({
    terms: catalogFixture().terms.map((entry) => {
      if (entry.id === 'any-vegetable') {
        return { ...entry, namePtBr: 'Qualquer vegetal-fixture', ptBrStatus: 'confirmed' }
      }
      if (entry.id === 'recipe-fish-soup') {
        return { ...entry, namePtBr: 'Sopa-fixture', ptBrStatus: 'confirmed' }
      }
      return entry
    }),
  })

  const result = getItem({ catalog, itemId: 'turnip', language: 'pt-BR' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.uses[0]?.recipeName.text).toBe('Sopa-fixture')
  expect(result.item.uses[0]?.groupName?.text).toBe('Qualquer vegetal-fixture')
})

test('CA-14: cada uso aponta para a receita correspondente', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'turnip', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  const recipe = getRecipe({
    catalog: catalogFixture(),
    recipeId: result.item.uses[0]?.recipeId ?? '',
    language: 'en',
  })

  expect(recipe.ok).toBe(true)
  if (!recipe.ok) {
    return
  }

  expect(recipe.recipe.id).toBe('recipe-fish-soup')
  expect(recipe.recipe.displayName.text).toBe('Fish soup')
})

test('CA-15: item sem uso informa que não entra nessas receitas', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'fish-soup', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.uses).toEqual([])
})

test('CA-16: uso artesanal mostra produto e máquina quando a fonte tem o dado', () => {
  const catalog = catalogFixture({
    artisanUses: [
      {
        itemId: 'jam',
        machineTermId: 'keg',
        productItemId: 'mayonnaise',
        sourceId: 'wiki-jam',
      },
    ],
  })

  const result = getItem({ catalog, itemId: 'jam', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.artisanInformed).toBe(true)
  expect(result.item.artisanUses).toHaveLength(1)
  expect(result.item.artisanUses[0]?.productName.text).toBe('Mayonnaise')
  expect(result.item.artisanUses[0]?.machineName.text).toBe('Keg')
})

test('CA-16: sem uso artesanal na fonte a ficha não inventa máquina nem produto', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'turnip', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.artisanInformed).toBe(false)
  expect(result.item.artisanUses).toEqual([])
})

test('item inexistente é erro', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'missing-item', language: 'en' })

  expect(result.ok).toBe(false)
  if (result.ok) {
    return
  }

  expect(result.error.message.length).toBeGreaterThan(0)
})

test('preço ausente de item vendável aparece como não informado', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'token', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices[0]?.amount).toBeNull()
  expect(result.item.prices[0]?.amountStatus).toBe('missing')
})

test('a ficha devolve ícone do item, da receita, do grupo e do utensílio', () => {
  const result = getItem({ catalog: catalogFixture(), itemId: 'turnip', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.icon).toEqual({ status: 'informed', path: '/catalog/icons/turnip.png' })
  expect(result.item.uses[0]?.recipeIcon).toEqual({
    status: 'informed',
    path: '/catalog/icons/recipe-fish-soup.png',
  })
  expect(result.item.uses[0]?.groupIcon).toEqual({
    status: 'informed',
    path: '/catalog/icons/any-vegetable.png',
  })
  expect(result.item.uses[0]?.utensilIcon).toEqual({
    status: 'informed',
    path: '/catalog/icons/pot.png',
  })
})

test('a ficha de Turnip do semente mostra preço próprio e uso em Fish soup', async () => {
  const catalog = await seedCatalog()
  const result = getItem({ catalog, itemId: 'turnip', language: 'pt-BR' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.displayName.text).toBe('Nabo')
  expect(result.item.prices.map((row) => row.amount)).toEqual([40, 46, 52, 60, 80])
  const fishSoup = result.item.uses.find((use) => use.recipeId === 'recipe-fish-soup')
  expect(fishSoup?.recipeName.text).toBe('Sopa de peixe')
  expect(fishSoup?.groupName?.text).toBe('Qualquer Vegetal')
  expect(fishSoup?.utensilName?.text).toBe('Panela')
  expect(fishSoup?.recipeIcon.status).toBe('informed')
  expect(fishSoup?.groupIcon?.status).toBe('informed')
  expect(fishSoup?.utensilIcon?.status).toBe('informed')
  expect(result.item.artisanInformed).toBe(true)
})

test('a receita Fish soup do semente lista ingredientes, grupo e utensílio', async () => {
  const catalog = await seedCatalog()
  const result = getRecipe({ catalog, recipeId: 'recipe-fish-soup', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.recipe.displayName.text).toBe('Fish soup')
  expect(result.recipe.kind).toBe('cooking')
  expect(result.recipe.outputQuantity).toBe(2)
  expect(result.recipe.ingredients.map((entry) => entry.displayName.text)).toEqual([
    'Sake',
    'Any fish',
    'Any vegetable',
  ])
  expect(result.recipe.ingredients.map((entry) => entry.quantity)).toEqual([1, 1, 1])
  expect(result.recipe.ingredients.map((entry) => entry.kind)).toEqual(['item', 'group', 'group'])
  expect(result.recipe.utensilName?.text).toBe('Pot')
  expect(result.recipe.icon.status).toBe('informed')
})

test('a receita Bee house do semente mostra desbloqueio de Domínio', async () => {
  const catalog = await seedCatalog()
  const result = getRecipe({ catalog, recipeId: 'recipe-bee-house', language: 'pt-BR' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.recipe.kind).toBe('crafting')
  expect(result.recipe.unlockName?.text).toBe('Captura 3')
  expect(result.recipe.utensilName).toBeNull()
})

test('a receita Bronze bar do semente mostra máquina e tempo', async () => {
  const catalog = await seedCatalog()
  const result = getRecipe({ catalog, recipeId: 'recipe-bronze-bar-furnace-bronze-ore', language: 'pt-BR' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.recipe.kind).toBe('processing')
  expect(result.recipe.machineName?.text).toBe('Fornalha')
  expect(result.recipe.processingTime).toBe('1h')
})

test('receita inexistente é erro', () => {
  const result = getRecipe({ catalog: catalogFixture(), recipeId: 'missing-recipe', language: 'en' })

  expect(result.ok).toBe(false)
})

test('a ficha do item mostra a quantidade em estoque, e zero quando ausente', () => {
  const missing = getItem({ catalog: catalogFixture(), itemId: 'turnip', language: 'en' })
  const stocked = getItem({
    catalog: catalogFixture(),
    itemId: 'turnip',
    language: 'en',
    personalState: personalState({ turnip: 4 }),
  })

  expect(missing.ok).toBe(true)
  expect(stocked.ok).toBe(true)
  if (!missing.ok || !stocked.ok) {
    return
  }

  expect(missing.item.quantity).toBe(0)
  expect(stocked.item.quantity).toBe(4)
})

test('a ficha da receita mostra estoque do ingrediente, soma do grupo e do item produzido', () => {
  const result = getRecipe({
    catalog: catalogFixture(),
    recipeId: 'recipe-fish-soup',
    language: 'en',
    personalState: personalState({ sake: 2, shrimp: 3, turnip: 1, 'fish-soup': 5 }),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  const sake = result.recipe.ingredients.find((entry) => entry.kind === 'item')
  const fish = result.recipe.ingredients.find((entry) => entry.displayName.text === 'Any fish')
  const vegetable = result.recipe.ingredients.find((entry) => entry.displayName.text === 'Any vegetable')

  expect(sake?.itemId).toBe('sake')
  expect(sake?.ownedQuantity).toBe(2)
  expect(fish?.ownedQuantity).toBe(3)
  expect(fish?.itemId).toBeNull()
  expect(vegetable?.ownedQuantity).toBe(1)
  expect(result.recipe.outputItemId).toBe('fish-soup')
  expect(result.recipe.ownedQuantity).toBe(5)
})

test('metade do cálculo de preço arredonda para cima', () => {
  const catalog = catalogFixture({
    itemPrices: [price('pebble', 'basic', 10)],
    items: catalogFixture().items.map((entry) =>
      entry.id === 'pebble' ? { ...entry, hasQuality: true } : entry,
    ),
  })

  const result = getItem({ catalog, itemId: 'pebble', language: 'en' })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.prices.map((row) => row.amount)).toEqual([10, 12, 13, 15, 20])
})
