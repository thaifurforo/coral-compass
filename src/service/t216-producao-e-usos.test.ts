import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { t216Catalog } from '../test/t216-fixture.ts'
import type { CatalogDocument, ItemProducingRecipe, ItemRecipeUse } from '../types/catalog.ts'
import { loadCatalog } from './catalog-load.ts'
import { getItem } from './get-item.ts'
import { getRecipe, getRecipeProduct } from './recipes.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

let publicCatalog: CatalogDocument

beforeAll(async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  if (!loaded.ok) throw new Error('Catálogo público indisponível.')
  publicCatalog = loaded.catalog
})

function sheet(catalog: CatalogDocument, itemId: string, language: 'pt-BR' | 'en') {
  const result = getItem({ catalog, itemId, language })
  if (!result.ok) throw new Error(`Ficha ausente: ${itemId}`)
  return result.item
}

function producer(catalog: CatalogDocument, itemId: string, language: 'pt-BR' | 'en'): ItemProducingRecipe {
  const first = sheet(catalog, itemId, language).producingRecipes[0]
  if (!first) throw new Error(`Produção ausente: ${itemId}`)
  return first
}

function useWithRecipe(
  uses: ItemRecipeUse[],
  recipeId: string,
): ItemRecipeUse {
  const matches = uses.filter((use) => use.recipeId === recipeId || use.recipeIds?.includes(recipeId))
  expect(matches).toHaveLength(1)
  return matches[0]
}

test.each(['pt-BR', 'en'] as const)(
  'T-216: Kimchi de Abóbora é processamento com Abóbora em Conserva e Barril de envelhecimento em %s',
  (language) => {
    const item = sheet(publicCatalog, 'pumpkin-kimchi', language)
    const names = language === 'pt-BR'
      ? { item: 'Kimchi de Abóbora', ingredient: 'Abóbora em Conserva', machine: 'Barril de envelhecimento' }
      : { item: 'Pumpkin kimchi', ingredient: 'Pickled pumpkin', machine: 'Aging barrel' }

    expect(item.producingRecipes).toHaveLength(1)
    const production = producer(publicCatalog, 'pumpkin-kimchi', language)
    expect(production.kind).toBe('processing')
    expect(production.recipeId).toBe('recipe-pumpkin-kimchi-aging-barrel-pickled-pumpkin')
    expect(production.recipeIds).toEqual(['recipe-pumpkin-kimchi-aging-barrel-pickled-pumpkin'])
    expect(production.recipeName.text).toBe(names.item)
    expect(production.methods).toHaveLength(1)
    expect(production.methods[0].ingredients).toMatchObject([
      {
        kind: 'item',
        quantity: 1,
        displayName: { text: names.ingredient },
        icon: { status: 'informed', path: '/catalog/icons/pickled-pumpkin.png' },
      },
    ])
    expect(production.methods[0].equipment).toMatchObject([
      {
        kind: 'machine',
        displayName: { text: names.machine },
        icon: { status: 'informed', path: '/catalog/icons/aging-barrel.png' },
      },
    ])
  },
)

test.each(['pt-BR', 'en'] as const)(
  'T-216: Apiário é Criação com Madeira e Minério de bronze e sem equipamento em %s',
  (language) => {
    const names = language === 'pt-BR'
      ? { item: 'Apiário', wood: 'Madeira', ore: 'Minério de bronze' }
      : { item: 'Bee house', wood: 'Wood', ore: 'Bronze ore' }

    const production = producer(publicCatalog, 'bee-house', language)
    expect(production.kind).toBe('crafting')
    expect(production.recipeName.text).toBe(names.item)
    expect(production.methods).toHaveLength(1)
    expect(production.methods[0].ingredients).toMatchObject([
      {
        quantity: 50,
        displayName: { text: names.wood },
        icon: { status: 'informed', path: '/catalog/icons/wood.png' },
      },
      {
        quantity: 15,
        displayName: { text: names.ore },
        icon: { status: 'informed', path: '/catalog/icons/bronze-ore.png' },
      },
    ])
    expect(production.methods[0].equipment).toEqual([])
  },
)

test.each(['pt-BR', 'en'] as const)(
  'T-216: Acelga salteada mantém cozinha, ingredientes e frigideira em %s',
  (language) => {
    const names = language === 'pt-BR'
      ? { item: 'Acelga salteada', ingredient: 'Acelga', group: 'Qualquer Óleo', utensil: 'Frigideira de ferro' }
      : { item: 'Sauteed chard', ingredient: 'Chard', group: 'Any oil', utensil: 'Skillet' }
    const production = producer(publicCatalog, 'sauteed-chard', language)

    expect(production.kind).toBe('cooking')
    expect(production.recipeName.text).toBe(names.item)
    expect(production.methods[0].ingredients).toMatchObject([
      {
        kind: 'item',
        quantity: 1,
        displayName: { text: names.ingredient },
        icon: { status: 'informed', path: '/catalog/icons/chard.png' },
      },
      {
        kind: 'group',
        quantity: 1,
        displayName: { text: names.group },
        icon: { status: 'informed', path: '/catalog/icons/any-oil.png' },
      },
    ])
    expect(production.methods[0].equipment).toMatchObject([
      {
        kind: 'utensil',
        displayName: { text: names.utensil },
        icon: { status: 'informed', path: '/catalog/icons/skillet.png' },
      },
    ])
  },
)

test('T-216: Resina tem um destino de produção com três métodos e o Extrator de seiva', () => {
  const item = sheet(publicCatalog, 'resin', 'pt-BR')
  expect(item.producingRecipes).toHaveLength(1)

  const production = item.producingRecipes[0]
  expect(production.kind).toBe('processing')
  expect(production.recipeId).toBe('recipe-resin-tap-pine-tree')
  expect(production.recipeIds).toEqual([
    'recipe-resin-tap-pine-tree',
    'recipe-resin-tap-poplar-tree',
    'recipe-resin-tap-mahogany-tree',
  ])
  expect(production.methods.map((method) => method.recipeId)).toEqual(production.recipeIds)
  expect(production.methods.map((method) => method.ingredients[0]?.displayName.text)).toEqual([
    'Pinheiro',
    'Álamo',
    'Mogno',
  ])
  expect(production.methods.map((method) => method.ingredients[0]?.icon)).toEqual([
    { status: 'informed', path: '/catalog/icons/pine-cone.png' },
    { status: 'informed', path: '/catalog/icons/poplar-seeds.png' },
    { status: 'informed', path: '/catalog/icons/mahogany-seeds.png' },
  ])
  for (const method of production.methods) {
    expect(method.equipment).toEqual([
      {
        kind: 'machine',
        displayName: expect.objectContaining({ text: 'Extrator de seiva' }),
        icon: { status: 'informed', path: '/catalog/icons/tap.png' },
      },
    ])
  }
})

test('T-216: árvores usam o Extrator de seiva em Resina uma única vez', () => {
  for (const [itemId, treeName] of [
    ['pine-tree', 'Pinheiro'],
    ['poplar-tree', 'Álamo'],
    ['mahogany-tree', 'Mogno'],
  ] as const) {
    const item = sheet(publicCatalog, itemId, 'pt-BR')
    const uses = item.uses.filter((use) => use.recipeIds.includes('recipe-resin-tap-pine-tree')
      || use.recipeIds.includes('recipe-resin-tap-poplar-tree')
      || use.recipeIds.includes('recipe-resin-tap-mahogany-tree'))
    expect(uses).toHaveLength(1)
    expect(uses[0].recipeName.text).toBe('Resina')
    expect(uses[0].kind).toBe('processing')
    expect(uses[0].recipeIds).toHaveLength(1)
    expect(uses[0].groupName).toBeNull()
    expect(uses[0].relations).toEqual([
      { via: 'name', groupId: null, groupName: null, groupIcon: null },
    ])
    expect(uses[0].equipment).toEqual([
      {
        kind: 'machine',
        id: 'tap',
        displayName: expect.objectContaining({ text: 'Extrator de seiva' }),
        icon: { status: 'informed', path: '/catalog/icons/tap.png' },
      },
    ])
    expect(item.artisanUses).toHaveLength(1)
    expect(item.artisanUses[0].recipeLinked).toBe(true)
    expect(treeName.length).toBeGreaterThan(0)
  }
})

test('T-216: Abóbora em Conserva → Kimchi de Abóbora aparece uma vez em Usos e preserva o fato artesanal', () => {
  const item = sheet(publicCatalog, 'pickled-pumpkin', 'pt-BR')
  const kimchi = 'recipe-pumpkin-kimchi-aging-barrel-pickled-pumpkin'

  expect(item.uses.filter((use) => use.recipeIds.includes(kimchi))).toHaveLength(1)
  const use = useWithRecipe(item.uses, kimchi)
  expect(use.recipeIds).toEqual([kimchi])
  expect(use.kind).toBe('processing')
  expect(use.recipeName.text).toBe('Kimchi de Abóbora')
  expect(use.groupName).toBeNull()
  expect(use.machineName?.text).toBe('Barril de envelhecimento')
  expect(use.equipment).toMatchObject([
    {
      kind: 'machine',
      id: 'aging-barrel',
      displayName: { text: 'Barril de envelhecimento' },
      icon: { status: 'informed', path: '/catalog/icons/aging-barrel.png' },
    },
  ])
  expect(item.artisanUses).toHaveLength(1)
  expect(item.artisanUses[0]).toMatchObject({
    productItemId: 'pumpkin-kimchi',
    machineTermId: 'aging-barrel',
    recipeLinked: true,
  })
})

test('T-216: Tomate em Purê preserva os dois grupos do catálogo em Usos', () => {
  const item = sheet(publicCatalog, 'tomato', 'pt-BR')
  const use = useWithRecipe(item.uses, 'recipe-puree')

  expect(use.recipeIds).toEqual(['recipe-puree'])
  expect(use.kind).toBe('cooking')
  expect(use.productName?.text).toBe('Purê')
  expect(use.via).toBe('group')
  expect(use.relations).toEqual([
    {
      via: 'group',
      groupId: 'any-fruit',
      groupName: expect.objectContaining({ text: 'Qualquer Fruta' }),
      groupIcon: { status: 'informed', path: '/catalog/icons/any-fruit.png' },
    },
    {
      via: 'group',
      groupId: 'any-vegetable',
      groupName: expect.objectContaining({ text: 'Qualquer Vegetal' }),
      groupIcon: { status: 'informed', path: '/catalog/icons/any-vegetable.png' },
    },
  ])
  expect(use.equipment).toMatchObject([
    {
      kind: 'utensil',
      id: 'ceramic-bowl',
      displayName: { text: 'Tigela de Cerâmica' },
      icon: { status: 'informed', path: '/catalog/icons/ceramic-bowl.png' },
    },
  ])
})

test('T-216: equipamento fora do catálogo não aparece na produção nem em Usos e preserva os grupos', () => {
  const catalog = t216Catalog()
  const methodA = catalog.recipes.find((recipe) => recipe.id === 'recipe-method-a')
  const mixed = catalog.recipes.find((recipe) => recipe.id === 'recipe-mixed')
  if (!methodA || !mixed) throw new Error('Receitas do fixture ausentes.')
  methodA.machineId = 'ghost-machine'
  mixed.utensilId = 'ghost-utensil'

  const processedProduction = producer(catalog, 'processed', 'pt-BR')
  expect(processedProduction.methods.map((method) => method.recipeId)).toEqual([
    'recipe-method-a',
    'recipe-method-b',
  ])
  expect(processedProduction.methods[0].equipment).toEqual([])
  expect(processedProduction.methods[1].equipment).toMatchObject([
    { kind: 'machine', displayName: { text: 'Máquina B' } },
  ])
  expect(processedProduction.methods[1].ingredients).toMatchObject([
    { kind: 'group', displayName: { text: 'Qualquer material' } },
    { kind: 'alternative', displayName: { text: 'Alternativa A ou Alternativa B' } },
  ])

  const mixedProduction = producer(catalog, 'mixed-product', 'pt-BR')
  expect(mixedProduction.methods[0].equipment).toEqual([])
  expect(mixedProduction.methods[0].ingredients).toMatchObject([
    { kind: 'item', displayName: { text: 'Madeira' } },
    { kind: 'group', displayName: { text: 'Qualquer material' } },
  ])

  const wood = sheet(catalog, 'wood', 'pt-BR')
  const processedUse = useWithRecipe(wood.uses, 'recipe-method-a')
  expect(processedUse.recipeIds).toEqual(['recipe-method-a', 'recipe-method-b'])
  expect(processedUse.relations).toMatchObject([
    { via: 'name' },
    { via: 'group', groupId: 'any-material' },
  ])
  expect(processedUse.equipment).toMatchObject([
    { kind: 'machine', id: 'machine-b', displayName: { text: 'Máquina B' } },
  ])
  expect(processedUse.machineName?.text).toBe('Máquina B')

  const mixedUse = useWithRecipe(wood.uses, 'recipe-mixed')
  expect(mixedUse.relations).toMatchObject([
    { via: 'name' },
    { via: 'group', groupId: 'any-material' },
  ])
  expect(mixedUse.equipment).toEqual([])
  expect(mixedUse.utensilName).toBeNull()

  const recipeSheet = getRecipe({ catalog, recipeId: 'recipe-method-a', language: 'pt-BR' })
  expect(recipeSheet.ok).toBe(true)
  if (recipeSheet.ok) {
    expect(recipeSheet.recipe.machine).toMatchObject({
      machineId: 'ghost-machine',
      displayName: { text: 'ghost-machine' },
    })
  }
})

test('T-216: homônimos com IDs distintos não compartilham produção nem usos', () => {
  const catalog = t216Catalog()
  const twinA = sheet(catalog, 'twin-a', 'pt-BR')
  const twinB = sheet(catalog, 'twin-b', 'pt-BR')

  expect(twinA.displayName.text).toBe('Prato gêmeo')
  expect(twinB.displayName.text).toBe('Prato gêmeo')
  expect(twinA.producingRecipes.map((entry) => entry.recipeId)).toEqual(['recipe-twin-a'])
  expect(twinB.producingRecipes.map((entry) => entry.recipeId)).toEqual(['recipe-twin-b'])
  expect(twinA.uses.map((entry) => entry.recipeId)).toEqual(['recipe-consume-a'])
  expect(twinB.uses.map((entry) => entry.recipeId)).toEqual(['recipe-consume-b'])
  expect(twinA.producingRecipes[0].kind).toBe('crafting')
  expect(twinA.producingRecipes[0].methods[0].equipment).toEqual([])
  expect(twinB.producingRecipes[0].kind).toBe('cooking')
  expect(twinB.producingRecipes[0].methods[0].equipment).toMatchObject([
    { kind: 'utensil', displayName: { text: 'Panela' } },
  ])
})

test('T-216: saída de grupo e tipo desconhecido não viram produção e item sem receita fica vazio', () => {
  const catalog = t216Catalog()
  const twinA = sheet(catalog, 'twin-a', 'pt-BR')
  expect(twinA.producingRecipes.map((entry) => entry.recipeId)).not.toContain('recipe-group-output')

  const plain = sheet(catalog, 'plain', 'pt-BR')
  expect(plain.producingRecipes).toEqual([])
  expect(plain.uses).toEqual([])
})

test('T-216: Produto duplo preserva cozinha e processamento com um único controle para o mesmo destino', () => {
  const catalog = t216Catalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const item = sheet(catalog, 'dual-product', language)
    expect(item.producingRecipes.map((entry) => entry.kind)).toEqual(['cooking', 'processing'])
    expect(item.producingRecipes.map((entry) => entry.opensRecipe)).toEqual([true, false])
    expect(item.producingRecipes.map((entry) => entry.recipeIds)).toEqual([
      ['recipe-dual-cook'],
      ['recipe-dual-process'],
    ])
    expect(item.producingRecipes[0].methods[0]).toMatchObject({
      recipeId: 'recipe-dual-cook',
      equipment: [{ kind: 'utensil', displayName: { text: language === 'pt-BR' ? 'Panela' : 'Pot' } }],
    })
    expect(item.producingRecipes[1].methods[0]).toMatchObject({
      recipeId: 'recipe-dual-process',
      equipment: [{ kind: 'machine', displayName: { text: language === 'pt-BR' ? 'Máquina A' : 'Machine A' } }],
    })

    for (const recipeId of ['recipe-dual-cook', 'recipe-dual-process']) {
      const product = getRecipeProduct({ catalog, recipeId, language })
      expect(product.ok).toBe(true)
      if (product.ok) {
        const ids = product.product.blocks.flat().map((recipe) => recipe.id).sort()
        expect(ids).toEqual(['recipe-dual-cook', 'recipe-dual-process'])
      }
    }
  }
})

test('T-216: Resina tem três métodos reais sob um único controle no serviço', () => {
  const item = sheet(publicCatalog, 'resin', 'pt-BR')
  expect(item.producingRecipes).toHaveLength(1)
  expect(item.producingRecipes.filter((entry) => entry.opensRecipe)).toHaveLength(1)
  expect(item.producingRecipes[0].opensRecipe).toBe(true)
  expect(item.producingRecipes[0].methods).toHaveLength(3)
})

test('T-216: Processado separa ingredientes e equipamentos por método, sem misturar alternativas', () => {
  const production = producer(t216Catalog(), 'processed', 'pt-BR')
  expect(production.kind).toBe('processing')
  expect(production.recipeIds).toEqual(['recipe-method-a', 'recipe-method-b'])
  expect(production.methods).toHaveLength(2)

  const [methodA, methodB] = production.methods
  expect(methodA.recipeId).toBe('recipe-method-a')
  expect(methodA.ingredients).toMatchObject([
    { kind: 'item', quantity: 1, displayName: { text: 'Madeira' } },
  ])
  expect(methodA.equipment).toMatchObject([
    { kind: 'machine', displayName: { text: 'Máquina A' } },
  ])

  expect(methodB.recipeId).toBe('recipe-method-b')
  expect(methodB.ingredients).toHaveLength(2)
  expect(methodB.ingredients[0]).toMatchObject({
    kind: 'group',
    quantity: 1,
    displayName: { text: 'Qualquer material' },
  })
  expect(methodB.ingredients[1]).toMatchObject({
    kind: 'alternative',
    quantity: 2,
    displayName: { text: 'Alternativa A ou Alternativa B' },
    alternatives: [
      { id: 'alt-a', displayName: { text: 'Alternativa A' }, icon: { status: 'informed', path: '/catalog/icons/alt-a.png' } },
      { id: 'alt-b', displayName: { text: 'Alternativa B' }, icon: { status: 'informed', path: '/catalog/icons/alt-b.png' } },
    ],
  })
  expect(methodB.equipment).toMatchObject([
    { kind: 'machine', displayName: { text: 'Máquina B' } },
  ])
})

test('T-216: Usos agrega o mesmo destino preservando relação direta, grupo e equipamentos aceitos', () => {
  const catalog = t216Catalog()
  const wood = sheet(catalog, 'wood', 'pt-BR')
  const processed = useWithRecipe(wood.uses, 'recipe-method-a')

  expect(processed.recipeIds).toEqual(['recipe-method-a', 'recipe-method-b'])
  expect(processed.recipeName.text).toBe('Processado')
  expect(processed.via).toBe('name')
  expect(processed.relations).toEqual([
    { via: 'name', groupId: null, groupName: null, groupIcon: null },
    {
      via: 'group',
      groupId: 'any-material',
      groupName: expect.objectContaining({ text: 'Qualquer material' }),
      groupIcon: { status: 'informed', path: '/catalog/icons/any-material.png' },
    },
  ])
  expect(processed.equipment).toMatchObject([
    { kind: 'machine', id: 'machine-a', displayName: { text: 'Máquina A' } },
    { kind: 'machine', id: 'machine-b', displayName: { text: 'Máquina B' } },
  ])
  expect(processed.machineName?.text).toBe('Máquina A')

  const mixed = useWithRecipe(wood.uses, 'recipe-mixed')
  expect(mixed.via).toBe('name')
  expect(mixed.relations).toMatchObject([
    { via: 'name', groupId: null },
    { via: 'group', groupId: 'any-material' },
  ])
  expect(mixed.utensilName?.text).toBe('Panela')

  const altA = sheet(catalog, 'alt-a', 'pt-BR')
  const altUse = useWithRecipe(altA.uses, 'recipe-method-b')
  expect(altUse.recipeIds).toEqual(['recipe-method-b'])
  expect(altUse.equipment).toMatchObject([
    { kind: 'machine', id: 'machine-b', displayName: { text: 'Máquina B' } },
  ])

  const groupOnly = sheet(catalog, 'group-only', 'pt-BR')
  const groupOnlyUse = useWithRecipe(groupOnly.uses, 'recipe-method-b')
  expect(groupOnlyUse.relations).toEqual([
    {
      via: 'group',
      groupId: 'any-material',
      groupName: expect.objectContaining({ text: 'Qualquer material' }),
      groupIcon: { status: 'informed', path: '/catalog/icons/any-material.png' },
    },
  ])
})

test('T-216: receita de outro tipo com referência equivalente não esconde fato artesanal', () => {
  const catalog = t216Catalog()
  const linkedRecipe = catalog.recipes.find((recipe) => recipe.id === 'recipe-linked')
  if (!linkedRecipe) throw new Error('Receita do fixture ausente.')
  linkedRecipe.kind = 'cooking'
  linkedRecipe.utensilId = 'pot'

  const item = sheet(catalog, 'artisan-item', 'pt-BR')
  const linked = item.artisanUses.find((use) => use.productItemId === 'linked-product')
  expect(linked).toMatchObject({ recipeLinked: false })
})

test('T-216: máquina sem cadastro não deduplica fato artesanal por texto literal', () => {
  const catalog = t216Catalog()
  const linkedRecipe = catalog.recipes.find((recipe) => recipe.id === 'recipe-linked')
  const linkedRow = catalog.artisanUses.find(
    (row) => row.itemId === 'artisan-item' && row.productItemId === 'linked-product',
  )
  if (!linkedRecipe || !linkedRow) throw new Error('Dados do fixture ausentes.')
  linkedRecipe.machineId = 'ghost-machine'
  linkedRow.machineTermId = 'ghost-machine'

  const item = sheet(catalog, 'artisan-item', 'pt-BR')
  const linked = item.artisanUses.find((use) => use.productItemId === 'linked-product')
  expect(linked).toMatchObject({ recipeLinked: false })
})

test('T-216: fato artesanal sem receita equivalente fica marcado como sem link e o vinculado mantém o link', () => {
  const item = sheet(t216Catalog(), 'artisan-item', 'pt-BR')

  expect(item.uses).toHaveLength(1)
  expect(item.uses[0].recipeIds).toEqual(['recipe-linked'])
  expect(item.uses[0].machineName?.text).toBe('Máquina A')

  expect(item.artisanInformed).toBe(true)
  expect(item.artisanUses).toHaveLength(2)
  const linked = item.artisanUses.find((use) => use.productItemId === 'linked-product')
  const unlinked = item.artisanUses.find((use) => use.productItemId === 'unlinked-product')
  expect(linked).toMatchObject({
    productName: { text: 'Produto ligado' },
    machineName: { text: 'Máquina A' },
    recipeLinked: true,
  })
  expect(unlinked).toMatchObject({
    productName: { text: 'Produto sem receita' },
    machineName: { text: 'Máquina B' },
    recipeLinked: false,
  })
})
