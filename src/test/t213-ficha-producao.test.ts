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

test('T-213: item sem receita produtora fica sem seção e processamento não usa título de cozinha', async () => {
  for (const language of ['pt-BR', 'en'] as const) {
    const turnip = await renderItem('turnip', language)
    expect(turnip).not.toContain('sheet-block-production')
    expect(turnip).not.toContain(copy[language].productionTitle)

    const glass = await renderItem('glass', language)
    expect(glass).toContain('sheet-block-production')
    expect(glass).toContain(`<h2>${copy[language].processingKind}</h2>`)
    expect(glass).not.toContain(`<h2>${copy[language].productionTitle}</h2>`)
  }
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
