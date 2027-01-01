import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { startApp } from '../runtime/start-app.ts'
import { copy } from '../ui/copy.ts'

const seedRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'catalog')
const screenPath = '../ui/item-sheet.tsx'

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

test('T-213: item sem produção de cozinha não exibe a seção de produção', async () => {
  for (const itemId of ['turnip', 'glass']) {
    for (const language of ['pt-BR', 'en'] as const) {
      const html = await renderItem(itemId, language)
      expect(html).not.toContain('sheet-block-production')
      expect(html).not.toContain(copy[language].productionTitle)
    }
  }
})
