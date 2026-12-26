import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { getItem } from './get-item.ts'
import {
  setMuseumDonated,
  setOfferingCompleted,
  setPreference,
} from './personal-marks.ts'
import { searchItems } from './search-items.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

async function startSeed(storage = createMemoryPersonalStorage()) {
  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(result.ok).toBe(true)
  return { result, storage }
}

test('CA-21: a doação do museu continua depois de reabrir', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const marked = setMuseumDonated(
    { itemId: 'shrimp', donated: true },
    { started: result, personalStorage: storage },
  )
  expect(marked.ok).toBe(true)

  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)
  if (!reloaded.ok) {
    return
  }

  const sheet = getItem({ itemId: 'shrimp', language: 'en' })
  expect(sheet.ok && sheet.item.museum.donated).toBe(true)
  expect(searchItems({ query: 'Shrimp', language: 'en' }).hits.find((hit) => hit.id === 'shrimp')?.museum).toEqual({
    donated: true,
  })
})

test('CA-28: a marcação da oferta continua depois de reabrir', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const marked = setOfferingCompleted(
    { offeringId: 'spring-sesajen', completed: true },
    { started: result, personalStorage: storage },
  )
  expect(marked.ok).toBe(true)

  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)

  const sheet = getItem({ itemId: 'turnip', language: 'en' })
  expect(sheet.ok && sheet.item.offerings[0]?.completed).toBe(true)
})

test('CA-29: marcar oferta no semente não marca museu do Shrimp', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const offering = setOfferingCompleted(
    { offeringId: 'spring-sesajen', completed: true },
    { started: result, personalStorage: storage },
  )
  expect(offering.ok).toBe(true)
  if (!offering.ok) {
    return
  }

  const museum = setMuseumDonated(
    { itemId: 'shrimp', donated: true },
    { started: offering.started, personalStorage: storage },
  )
  expect(museum.ok).toBe(true)
  if (!museum.ok) {
    return
  }

  const turnip = getItem({ itemId: 'turnip', language: 'en' })
  const shrimp = getItem({ itemId: 'shrimp', language: 'en' })
  expect(turnip.ok && turnip.item.offerings[0]?.completed).toBe(true)
  expect(turnip.ok && turnip.item.museum.donated).toBe(false)
  expect(shrimp.ok && shrimp.item.museum.donated).toBe(true)
  expect(shrimp.ok && shrimp.item.offerings).toEqual([])
  expect(searchItems({ query: 'Turnip', language: 'en' }).hits.find((hit) => hit.id === 'turnip')?.museum).toBeNull()
})

test('CA-33 e CA-34: a preferência aparece na busca e continua depois de reabrir', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const sold = setPreference(
    { itemId: 'turnip', preference: 'sell' },
    { started: result, personalStorage: storage },
  )
  expect(sold.ok).toBe(true)

  expect(searchItems({ query: 'Turnip', language: 'pt-BR' }).hits.find((hit) => hit.id === 'turnip')?.preference).toBe(
    'sell',
  )

  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)

  const sheet = getItem({ itemId: 'turnip', language: 'pt-BR' })
  expect(sheet.ok && sheet.item.preference).toBe('sell')
  expect(searchItems({ query: 'Turnip', language: 'pt-BR' }).hits.find((hit) => hit.id === 'turnip')?.preference).toBe(
    'sell',
  )
})

test('desmarcar doação também sobrevive ao recarregar', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const marked = setMuseumDonated(
    { itemId: 'shrimp', donated: true },
    { started: result, personalStorage: storage },
  )
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }

  const unmarked = setMuseumDonated(
    { itemId: 'shrimp', donated: false },
    { started: marked.started, personalStorage: storage },
  )
  expect(unmarked.ok).toBe(true)

  await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })

  const sheet = getItem({ itemId: 'shrimp', language: 'en' })
  expect(sheet.ok && sheet.item.museum.donated).toBe(false)
})
