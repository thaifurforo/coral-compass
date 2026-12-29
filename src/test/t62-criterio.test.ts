import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, assert, beforeEach, expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { clearAppSession } from '../runtime/app-session.ts'
import { clearCalendarSession, listPlantings, rememberCalendarSession, setCalendar } from '../runtime/calendar.ts'
import { getItem } from '../runtime/get-item.ts'
import { startApp, type StartedApp } from '../runtime/start-app.ts'
import type { AppLanguage, CatalogDocument } from '../types/catalog.ts'

const seedRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'catalog')
let started: StartedApp

beforeEach(async () => {
  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  assert(result.ok)
  started = result
})

afterEach(() => {
  clearCalendarSession()
  clearAppSession()
})

function configure(language: AppLanguage, season: 'summer' | 'fall', townRank: 'F' | 'D') {
  const result = setCalendar({ day: 20, season, year: 1, townRank, greenhouseUnlocked: false, oceanFarmUnlocked: false }, language)
  assert(result.ok)
}

function lilyRow(language: AppLanguage) {
  const listed = listPlantings(language)
  const row = [...listed.viable, ...listed.unviable].find((entry) => entry.itemId === 'lily')
  assert(row)
  return row
}

function useCalendarCatalog(catalog: CatalogDocument) {
  rememberCalendarSession(catalog, started.personalState, { personalStorage: createMemoryPersonalStorage() })
}

test.each(['pt-BR', 'en'] as const)('T-62 Runtime: Lírio calculado coincide com a ficha em %s', (language) => {
  configure(language, 'summer', 'F')
  const row = lilyRow(language)
  const sheet = getItem({ itemId: 'lily', language })
  assert(sheet.ok)

  expect(row.prices.map((price) => price.amount)).toEqual([149, 171, 194, 224, 298])
  expect(row.prices.map((price) => price.amountStatus)).toEqual(['informed', 'calculated', 'calculated', 'calculated', 'calculated'])
  expect(row.prices).toEqual(sheet.item.prices.map(({ quality, amount, amountStatus }) => ({ quality, amount, amountStatus })))
})

test.each(['pt-BR', 'en'] as const)('T-62 Runtime: preços próprios completos da cultura vencem o cálculo em %s', (language) => {
  const amounts = [50, 99, 77, 88, 123]
  const qualities = ['basic', 'bronze', 'silver', 'gold', 'osmium']
  useCalendarCatalog({
    ...started.catalog,
    itemPrices: [
      ...started.catalog.itemPrices.filter((price) => price.itemId !== 'lily'),
      ...qualities.map((quality, index) => ({ itemId: 'lily', quality, amount: amounts[index], amountStatus: 'informed' })),
    ],
  })
  configure(language, 'summer', 'F')

  expect(lilyRow(language).prices.map(({ amount, amountStatus }) => [amount, amountStatus]))
    .toEqual(amounts.map((amount) => [amount, 'informed']))
})

test.each(['pt-BR', 'en'] as const)('T-62 Runtime: metade do preço calculado arredonda para cima em %s', (language) => {
  useCalendarCatalog({
    ...started.catalog,
    itemPrices: [
      ...started.catalog.itemPrices.filter((price) => price.itemId !== 'lily'),
      { itemId: 'lily', quality: 'basic', amount: 50, amountStatus: 'informed' },
    ],
  })
  configure(language, 'summer', 'F')

  expect(lilyRow(language).prices.map(({ amount, amountStatus }) => [amount, amountStatus])).toEqual([
    [50, 'informed'], [58, 'calculated'], [65, 'calculated'], [75, 'calculated'], [100, 'calculated'],
  ])
})

test.each(['pt-BR', 'en'] as const)('T-62 Runtime: cultura sem qualidade conserva preço único em %s', (language) => {
  useCalendarCatalog({
    ...started.catalog,
    items: started.catalog.items.map((item) => item.id === 'lily' ? { ...item, hasQuality: false } : item),
    itemPrices: [
      ...started.catalog.itemPrices.filter((price) => price.itemId !== 'lily'),
      { itemId: 'lily', quality: 'single', amount: 37, amountStatus: 'informed' },
    ],
  })
  configure(language, 'summer', 'F')

  expect(lilyRow(language).prices).toEqual([{ quality: 'single', amount: 37, amountStatus: 'informed' }])
})

test.each([
  ['pt-BR', 'Lírio', 'Semente ainda bloqueada pela Classificação da Cidade.'],
  ['en', 'Lily', 'Seed still locked by Town Rank.'],
] as const)('T-62 tela: aviso único em viável e inviável, ausente após liberação em %s', async (language, name, warning) => {
  const screenPath = '../ui/CalendarScreen.tsx'
  const { CalendarScreen } = await import(screenPath)
  const card = () => {
    const html = renderToStaticMarkup(createElement(CalendarScreen, { language, onCalendarSaved: () => undefined }))
    const article = [...html.matchAll(/<article class="planting-row">[\s\S]*?<\/article>/g)]
      .find((match) => match[0].includes(`<h3>${name}</h3>`))
    assert(article)
    return article[0]
  }

  configure(language, 'summer', 'F')
  expect(listPlantings(language).viable.map((row) => row.itemId)).toContain('lily')
  const viable = card()
  expect(viable.split(warning)).toHaveLength(2)
  expect(viable).toContain(`<p class="alert">${warning}</p>`)
  expect(viable).not.toContain('aria-hidden="true"')

  configure(language, 'fall', 'F')
  expect(listPlantings(language).unviable.map((row) => row.itemId)).toContain('lily')
  const unviable = card()
  expect(unviable.split(warning)).toHaveLength(2)
  expect(unviable).toContain(`<p class="alert">${warning}</p>`)
  expect(unviable).not.toContain('aria-hidden="true"')

  configure(language, 'summer', 'D')
  expect(card()).not.toContain(warning)
})
