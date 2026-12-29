import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { startApp } from '../runtime/start-app.ts'

const seedRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'catalog')

test('T-64: ficha publicada mostra qualidades, preços da fonte e ausência nos dois idiomas', async () => {
  const screenPath = '../ui/item-sheet.tsx'
  const { ItemSheetScreen } = await import(screenPath)
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  if (!started.ok) throw new Error('Catálogo indisponível')

  for (const language of ['pt-BR', 'en'] as const) {
    const render = (itemId: string) => renderToStaticMarkup(
      createElement(ItemSheetScreen, {
        itemId, language, started,
        onStartedChange: () => undefined, onBack: () => undefined, onOpenRecipe: () => undefined,
      }),
    )
    const rows = (html: string) => [...html.matchAll(/<tr><td>([^<]+)<\/td><td>([^<]+)<\/td><\/tr>/g)]
      .map((match) => [match[1], match[2]])
    const names = language === 'pt-BR'
      ? ['Básico', 'Bronze', 'Prata', 'Ouro', 'Ósmio']
      : ['Basic', 'Bronze', 'Silver', 'Gold', 'Osmium']

    expect(rows(render('almond-flour'))).toEqual(names.map((name, i) => [name, ['290', '330', '375', '430', '575'][i]]))
    expect(rows(render('apple-pie'))).toEqual(names.map((name, i) => [name, ['191', '220', '239', '287', '382'][i]]))
    expect(rows(render('brussel-sprouts'))).toEqual(names.map((name, i) => [name, ['30', '35', '39', '45', '60'][i]]))
    expect(rows(render('cotton-cloth'))).toEqual(names.map((name, i) => [name, ['210', '242', '273', '315', '420'][i]]))
    expect(rows(render('gourmet-salt'))).toEqual(names.map((name, i) => [name, ['40', '46', '52', '60', '80'][i]]))
    expect(rows(render('llama-yarn'))).toEqual(names.map((name, i) => [name, ['1165', '1340', '1515', '1748', '2330'][i]]))
    expect(rows(render('bone'))).toEqual([[language === 'pt-BR' ? 'Preço único' : 'Single price', '15']])

    const missing = render('cheese-press')
    const heading = language === 'pt-BR' ? 'Preço de venda' : 'Sell price'
    const priceSection = missing.match(new RegExp(`<section class="sheet-block"><h2>${heading}</h2>[\\s\\S]*?</section>`))?.[0] ?? ''
    expect(priceSection).toContain(language === 'pt-BR' ? 'não informado na fonte' : 'not informed in the source')
    expect(priceSection).not.toContain(language === 'pt-BR' ? 'Este item não pode ser vendido.' : 'This item cannot be sold.')
    expect(priceSection).not.toContain('price-table')
  }
})
