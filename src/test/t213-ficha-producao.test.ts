import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { clearAppSession, rememberAppSession } from '../runtime/app-session.ts'
import { startApp } from '../runtime/start-app.ts'
import type { CatalogDocument, GameIcon, GameTerm } from '../types/catalog.ts'
import { copy } from '../ui/copy.ts'
import { getItem } from '../service/get-item.ts'

const seedRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'catalog')
const screenPath = '../ui/item-sheet.tsx'
const recipeScreenPath = '../ui/recipe-sheet.tsx'

async function renderItem(itemId: string, language: 'pt-BR' | 'en'): Promise<string> {
  const { ItemSheetScreen } = await import(screenPath)
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  if (!started.ok) throw new Error('Catálogo indisponível')
  return renderToStaticMarkup(
    createElement(ItemSheetScreen, {
      itemId,
      language,
      started,
      onStartedChange: () => undefined,
      onBack: () => undefined,
      onOpenRecipe: () => undefined,
    }),
  )
}

function section(html: string, className: string): string {
  const match = html.match(new RegExp(`<section class="[^"]*${className}[^"]*">[\\s\\S]*?</section>`))
  return match?.[0] ?? ''
}

test('T-213: a ficha mostra a seção de produção separada com o nome canônico nos dois idiomas', async () => {
  expect(copy['pt-BR'].productionTitle).toBe('Produção na cozinha')
  expect(copy.en.productionTitle).toBe('Cooking production')

  for (const language of ['pt-BR', 'en'] as const) {
    const expected = language === 'pt-BR' ? 'Acelga salteada' : 'Sauteed chard'
    const html = await renderItem('sauteed-chard', language)
    const production = section(html, 'sheet-block-production')

    expect(production).toContain(`<h2>${copy[language].productionTitle}</h2>`)
    expect(production).toContain('class="production-button"')
    expect(production).toContain('data-sheet-control="production:0"')
    expect(production).toContain(expected)
    expect(production).toContain(`src="/catalog/icons/recipe-sauteed-chard.png"`)
    expect(production).toContain(copy[language].useOpensRecipe)
    expect(html).not.toContain('Acelga Refogada')
  }
})

test('T-213: produto e ingrediente ficam em seções e chaves de foco distintas', async () => {
  const html = await renderItem('bread', 'pt-BR')
  const production = section(html, 'sheet-block-production')
  const uses = section(html, 'sheet-block-uses')

  expect(production).toContain('Pão')
  expect(production).toContain('/catalog/icons/recipe-bread.png')
  expect(production).toContain('data-sheet-control="production:0"')
  expect(production).not.toContain('Sanduíche de peixe')
  expect(production).not.toContain('use-button')

  expect(uses).toContain('Sanduíche de peixe')
  expect(uses).toContain('data-sheet-control="use:0"')
  expect(uses).not.toContain('/catalog/icons/recipe-bread.png')
  expect(uses).not.toContain('production-button')
})

test('item sem receita não exibe a seção de produção', async () => {
  for (const itemId of ['turnip']) {
    for (const language of ['pt-BR', 'en'] as const) {
      const html = await renderItem(itemId, language)
      expect(html).not.toContain('sheet-block-production')
      expect(html).not.toContain(copy[language].productionTitle)
    }
  }
})

test.each(['pt-BR', 'en'] as const)('a ficha distingue produção e usos em %s', async (language) => {
  const kimchi = await renderItem('pumpkin-kimchi', language)
  expect(kimchi).toContain(language === 'pt-BR' ? 'Processamento' : 'Processing')
  expect(kimchi).toContain(language === 'pt-BR' ? 'Abóbora em Conserva' : 'Pickled pumpkin')
  expect(kimchi).toContain(language === 'pt-BR' ? 'Barril de envelhecimento' : 'Aging barrel')
  const apiary = await renderItem('bee-house', language)
  expect(apiary).toContain(language === 'pt-BR' ? 'Criação' : 'Crafting')
  expect(apiary).toContain(language === 'pt-BR' ? 'Madeira' : 'Wood')
  expect(apiary).toContain(language === 'pt-BR' ? 'Minério de bronze' : 'Bronze ore')
  const chard = await renderItem('sauteed-chard', language)
  const production = section(chard, 'sheet-block-production')
  expect(production).toContain(language === 'pt-BR' ? 'Acelga' : 'Chard')
  expect(production).toContain(language === 'pt-BR' ? 'Frigideira' : 'Skillet')
})

test('métodos de tipos diferentes preservam ingredientes e um único destino', () => {
  const catalog = multiMethodCatalog()
  catalog.recipes[1].kind = 'crafting'
  catalog.recipeIngredients.push(
    { recipeId: 'cooking-a', position: 1, quantity: 2, itemId: 'serving', groupId: null, alternativeKey: null },
    { recipeId: 'cooking-b', position: 1, quantity: 3, itemId: 'stew', groupId: null, alternativeKey: null },
  )
  const result = getItem({ catalog, itemId: 'stew', language: 'en' })
  expect(result.ok).toBe(true)
  if (!result.ok) return
  expect(result.item.producingRecipes).toHaveLength(1)
  expect(result.item.producingRecipes[0].methods.map((method) => [method.kind, method.ingredients[0].quantity, method.ingredients[0].displayName.text])).toEqual([
    ['cooking', 2, 'Stew serving'],
    ['crafting', 3, 'Hearty stew'],
  ])
})

test('alternativas e grupos permanecem associados ao método e usos separam produtos homônimos', () => {
  const catalog = multiMethodCatalog()
  catalog.items.push({ id: 'other', termId: 'serving-item', sellable: false, hasQuality: false, museumDonatable: false })
  catalog.ingredientGroups.push({ id: 'foods', termId: 'serving-item' })
  catalog.ingredientGroupMembers.push({ groupId: 'foods', itemId: 'stew' })
  catalog.recipes.push({ ...catalog.recipes[2], id: 'other-recipe', outputItemId: 'other' })
  catalog.recipeIngredients.push(
    { recipeId: 'cooking-a', position: 1, quantity: 2, itemId: 'serving', groupId: null, alternativeKey: 'choice' },
    { recipeId: 'cooking-a', position: 2, quantity: 2, itemId: null, groupId: 'foods', alternativeKey: 'choice' },
    { recipeId: 'cooking-b', position: 1, quantity: 5, itemId: 'stew', groupId: null, alternativeKey: null },
    { recipeId: 'other-recipe', position: 1, quantity: 1, itemId: null, groupId: 'foods', alternativeKey: null },
  )
  const result = getItem({ catalog, itemId: 'stew', language: 'en' })
  if (!result.ok) throw new Error('Ficha ausente')
  const methods = result.item.producingRecipes[0].methods
  expect(methods[0].ingredients).toHaveLength(1)
  expect(methods[0].ingredients[0].alternatives?.map((entry) => entry.displayName.text))
    .toEqual(['Stew serving', 'Stew serving'])
  expect(methods[1].ingredients[0].quantity).toBe(5)
  expect(result.item.uses.map((use) => use.recipeId)).toEqual(['cooking-a', 'recipe-serving', 'other-recipe'])
  expect(result.item.uses[0].methods?.map((method) => method.recipeId)).toEqual(['cooking-b'])
})

test('fato artesanal sem receita correspondente permanece sem link na seção Usos', async () => {
  const started = await startApp({ catalogReader: createFileCatalogReader(seedRoot), personalStorage: createMemoryPersonalStorage() })
  if (!started.ok) throw new Error('Catálogo indisponível')
  const catalog = multiMethodCatalog()
  catalog.artisanUses = [{ itemId: 'stew', productItemId: 'serving', machineTermId: 'pot', sourceId: 'game' }]
  rememberAppSession({ catalog, language: 'en', personalState: started.personalState })
  try {
    const { ItemSheetScreen } = await import(screenPath)
    const html = renderToStaticMarkup(createElement(ItemSheetScreen, {
      itemId: 'stew', language: 'en', started,
      onStartedChange: () => undefined, onBack: () => undefined, onOpenRecipe: () => undefined,
    }))
    const uses = section(html, 'sheet-block-uses')
    expect(uses).toContain('Stew serving · Pot')
    expect(uses.match(/class="use-button"/g)).toHaveLength(1)
    expect(html).not.toContain('Artisan use')
  } finally {
    clearAppSession()
  }
})

test.each(['pt-BR', 'en'] as const)('conserva tem um acesso a Kimchi e resina mostra três métodos em %s', async (language) => {
  const pickled = section(await renderItem('pickled-pumpkin', language), 'sheet-block-uses')
  expect(pickled.match(/class="use-button"/g)).toHaveLength(1)
  expect(pickled).toContain(language === 'pt-BR' ? 'Kimchi de Abóbora' : 'Pumpkin kimchi')
  const resin = section(await renderItem('resin', language), 'sheet-block-production')
  for (const name of language === 'pt-BR' ? ['Pinheiro', 'Álamo', 'Mogno'] : ['Pine', 'Poplar', 'Mahogany']) {
    expect(resin).toContain(name)
  }
  expect(resin.match(/class="production-button"/g)).toHaveLength(1)
})

function multiMethodCatalog(): CatalogDocument {
  const terms: GameTerm[] = [
    { id: 'pot', kind: 'utensil', nameEn: 'Pot', namePtBr: 'Panela', ptBrStatus: 'confirmed', sourceId: 'game' },
    { id: 'stew-item', kind: 'item', nameEn: 'Hearty stew', namePtBr: 'Ensopado', ptBrStatus: 'confirmed', sourceId: 'game' },
    { id: 'recipe-stew-old', kind: 'recipe', nameEn: 'Hearty stew', namePtBr: 'Ensopado antigo', ptBrStatus: 'confirmed', sourceId: 'game' },
    { id: 'recipe-stew-variant', kind: 'recipe', nameEn: 'Hearty stew', namePtBr: 'Ensopado variante', ptBrStatus: 'confirmed', sourceId: 'game' },
    { id: 'serving-item', kind: 'item', nameEn: 'Stew serving', namePtBr: 'Porção de ensopado', ptBrStatus: 'confirmed', sourceId: 'game' },
    { id: 'recipe-serving', kind: 'recipe', nameEn: 'Stew serving', namePtBr: 'Porção de ensopado', ptBrStatus: 'confirmed', sourceId: 'game' },
  ]
  const icon = (termId: string): GameIcon => ({
    termId,
    assetPath: `icons/${termId}.png`,
    iconStatus: 'informed',
    sourceId: 'game-icon',
  })

  return {
    manifest: { catalogVersion: 'seed-t213-ui', generatedAt: '2027-01-01' },
    sources: [],
    terms,
    items: [
      { id: 'stew', termId: 'stew-item', sellable: false, hasQuality: false, museumDonatable: false },
      { id: 'serving', termId: 'serving-item', sellable: false, hasQuality: false, museumDonatable: false },
    ],
    utensils: [{ id: 'pot', termId: 'pot' }],
    machines: [],
    masteries: [],
    icons: terms.map((entry) => icon(entry.id)),
    itemPrices: [],
    plantingFacts: [],
    recipes: [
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
    ],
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

async function renderCatalogItem(catalog: CatalogDocument, language: 'pt-BR' | 'en' = 'pt-BR'): Promise<string> {
  const started = await startApp({ catalogReader: createFileCatalogReader(seedRoot), personalStorage: createMemoryPersonalStorage() })
  if (!started.ok) throw new Error('Catálogo indisponível')
  rememberAppSession({ catalog, language, personalState: started.personalState })
  try {
    const { ItemSheetScreen } = await import(screenPath)
    return renderToStaticMarkup(createElement(ItemSheetScreen, {
      itemId: 'stew', language, started,
      onStartedChange: () => undefined, onBack: () => undefined, onOpenRecipe: () => undefined,
    }))
  } finally {
    clearAppSession()
  }
}

test.each(['pt-BR', 'en'] as const)('Usos informa ausência de dados artesanais mesmo com receita em %s', async (language) => {
  const uses = section(await renderCatalogItem(multiMethodCatalog(), language), 'sheet-block-uses')
  expect(uses).toContain('use:0')
  expect(uses.split(copy[language].artisanMissing)).toHaveLength(2)
})

test('produção omite utensílio e máquina não cadastrados sem alterar a ficha de receita', () => {
  const catalog = multiMethodCatalog()
  catalog.recipes[0].utensilId = 'utensilio-inexistente'
  catalog.recipes[1].kind = 'processing'
  catalog.recipes[1].machineId = 'maquina-inexistente'
  const result = getItem({ catalog, itemId: 'stew', language: 'pt-BR' })
  if (!result.ok) throw new Error('Ficha ausente')
  expect(result.item.producingRecipes[0].methods.map((method) => [method.utensil, method.machine]))
    .toEqual([[null, null], [null, null]])
})

test.each(['ingrediente', 'alternativa', 'utensílio', 'máquina'] as const)(
  'produção avisa uma vez por método sobre nome e ícone ausentes em %s',
  async (fact) => {
    const catalog = multiMethodCatalog()
    let termId = 'serving-item'
    if (fact === 'ingrediente' || fact === 'alternativa') {
      catalog.recipeIngredients.push(
        { recipeId: 'cooking-a', position: 1, quantity: 1, itemId: fact === 'alternativa' ? 'stew' : 'serving', groupId: null, alternativeKey: fact === 'alternativa' ? 'choice' : null },
      )
      if (fact === 'alternativa') {
        catalog.recipeIngredients.push(
          { recipeId: 'cooking-a', position: 2, quantity: 1, itemId: 'serving', groupId: null, alternativeKey: 'choice' },
        )
      }
    } else if (fact === 'utensílio') {
      termId = 'pot'
      catalog.recipes[1].utensilId = null
    } else {
      termId = 'machine'
      catalog.terms.push({ id: termId, kind: 'machine', nameEn: 'Machine', namePtBr: null, ptBrStatus: 'unconfirmed', sourceId: 'game' })
      catalog.machines.push({ id: termId, termId })
      catalog.recipes[0].kind = 'processing'
      catalog.recipes[0].machineId = termId
      catalog.recipes[0].utensilId = null
    }
    const term = catalog.terms.find((entry) => entry.id === termId)!
    term.namePtBr = null
    term.ptBrStatus = 'unconfirmed'
    catalog.icons = catalog.icons.filter((icon) => icon.termId !== termId)

    const production = section(await renderCatalogItem(catalog), 'sheet-block-production')
    expect(production.split(copy['pt-BR'].ptBrUnconfirmed)).toHaveLength(2)
    expect(production.split(copy['pt-BR'].iconMissing)).toHaveLength(2)
    const english = section(await renderCatalogItem(catalog, 'en'), 'sheet-block-production')
    expect(english).not.toContain(copy.en.ptBrUnconfirmed)
    expect(english.split(copy.en.iconMissing)).toHaveLength(2)
  },
)

test('Usos avisa sobre nome e ícone ausentes no segundo método', async () => {
  const catalog = multiMethodCatalog()
  catalog.recipes.push({ ...catalog.recipes[2], id: 'second-use', termId: 'recipe-stew-variant', utensilId: null })
  catalog.recipeIngredients.push({ ...catalog.recipeIngredients[0], recipeId: 'second-use' })
  const term = catalog.terms.find((entry) => entry.id === 'recipe-stew-variant')!
  term.namePtBr = null
  term.ptBrStatus = 'unconfirmed'
  catalog.icons = catalog.icons.filter((icon) => icon.termId !== term.id)
  const uses = section(await renderCatalogItem(catalog), 'sheet-block-uses')
  expect(uses).toContain(copy['pt-BR'].ptBrUnconfirmed)
  expect(uses).toContain(copy['pt-BR'].iconMissing)
})

test('Usos avisa sobre nome e ícone ausentes no fato artesanal sem link', async () => {
  const catalog = multiMethodCatalog()
  catalog.artisanUses = [{ itemId: 'stew', productItemId: 'serving', machineTermId: 'pot', sourceId: 'game' }]
  const term = catalog.terms.find((entry) => entry.id === 'pot')!
  term.namePtBr = null
  term.ptBrStatus = 'unconfirmed'
  catalog.icons = catalog.icons.filter((icon) => icon.termId !== 'pot')
  const uses = section(await renderCatalogItem(catalog), 'sheet-block-uses')
  const fact = uses.slice(uses.lastIndexOf('<p class="body-text artisan-row"'))
  expect(fact).toContain(copy['pt-BR'].ptBrUnconfirmed)
  expect(fact).toContain(copy['pt-BR'].iconMissing)
})

test('tipo legado de cozinha é normalizado na produção e nos usos', () => {
  const catalog = multiMethodCatalog()
  catalog.recipes[0].kind = 'legacy'
  catalog.recipes[2].kind = 'legacy'
  const result = getItem({ catalog, itemId: 'stew', language: 'en' })
  if (!result.ok) throw new Error('Ficha ausente')
  expect(result.item.producingRecipes[0].recipeIds).toContain('cooking-a')
  expect(result.item.uses[0].kind).toBe('cooking')
})

test.each(['pt-BR', 'en'] as const)(
  'T-213: métodos múltiplos do mesmo produto mostram um único acesso que reúne os métodos em %s',
  async (language) => {
    const started = await startApp({
      catalogReader: createFileCatalogReader(seedRoot),
      personalStorage: createMemoryPersonalStorage(),
    })
    if (!started.ok) throw new Error('Catálogo indisponível')
    rememberAppSession({ catalog: multiMethodCatalog(), language, personalState: started.personalState })

    try {
      const { ItemSheetScreen } = await import(screenPath)
      const { RecipeSheetScreen } = await import(recipeScreenPath)
      const itemHtml = renderToStaticMarkup(
        createElement(ItemSheetScreen, {
          itemId: 'stew',
          language,
          started,
          onStartedChange: () => undefined,
          onBack: () => undefined,
          onOpenRecipe: () => undefined,
        }),
      )
      const production = section(itemHtml, 'sheet-block-production')
      expect(production.match(/class="production-button"/g) ?? []).toHaveLength(1)
      expect(production).toContain('data-sheet-control="production:0"')
      expect(production).not.toContain('production:1')
      expect(production).toContain(copy[language].productionMultiple)
      expect(production).toContain(copy[language].useOpensRecipe)

      const uses = section(itemHtml, 'sheet-block-uses')
      expect(uses).toContain(language === 'pt-BR' ? 'Porção de ensopado' : 'Stew serving')
      expect(uses).toContain('use:0')

      const recipeHtml = renderToStaticMarkup(
        createElement(RecipeSheetScreen, {
          recipeId: 'cooking-a',
          language,
          started,
          onStartedChange: () => undefined,
          onBack: () => undefined,
          onOpenItem: () => undefined,
          openRow: null,
          onToggleGroupRow: () => undefined,
        }),
      )
      expect(recipeHtml).toContain(`${copy[language].recipeMethod} 1`)
      expect(recipeHtml).toContain(`${copy[language].recipeMethod} 2`)
    } finally {
      clearAppSession()
    }
  },
)
