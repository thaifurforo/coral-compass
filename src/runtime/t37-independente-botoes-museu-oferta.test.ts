import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { clearAppSession } from './app-session.ts'
import { getItem } from './get-item.ts'
import { setMuseumDonated, setOfferingCompleted } from './personal-marks.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')
const CATFISH = 'catfish'
const CATFISH_OFFERING = 'fresh-water-fish'

afterEach(() => {
  clearAppSession()
})

async function startSeed(storage = createMemoryPersonalStorage()) {
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    throw new Error('startApp falhou no catálogo semente')
  }
  return { started, storage }
}

test('RF-PM-13.2 feliz: Runtime alterna o mesmo controle de museu do bagre', async () => {
  const { started, storage } = await startSeed()
  const marked = setMuseumDonated(
    { itemId: CATFISH, donated: true },
    { started, personalStorage: storage },
  )
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  const afterMark = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(afterMark.ok && afterMark.item.museum.donated).toBe(true)

  const unmarked = setMuseumDonated(
    { itemId: CATFISH, donated: false },
    { started: marked.started, personalStorage: storage },
  )
  expect(unmarked.ok).toBe(true)
  const afterUnmark = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(afterUnmark.ok && afterUnmark.item.museum.donated).toBe(false)
})

test('RF-PM-13.2 falha: Runtime recusa doação de item que não entra no museu', async () => {
  const { started, storage } = await startSeed()
  const rejected = setMuseumDonated(
    { itemId: 'turnip', donated: true },
    { started, personalStorage: storage },
  )
  expect(rejected.ok).toBe(false)
  const sheet = getItem({ itemId: 'turnip', language: 'pt-BR' })
  expect(sheet.ok && sheet.item.museum.donated).toBe(false)
})

test('CA-PM-13.4 feliz: Runtime alterna o mesmo controle de oferta do bagre', async () => {
  const { started, storage } = await startSeed()
  const marked = setOfferingCompleted(
    { offeringId: CATFISH_OFFERING, completed: true },
    { started, personalStorage: storage },
  )
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  const afterMark = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(
    afterMark.ok &&
      afterMark.item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed,
  ).toBe(true)

  const unmarked = setOfferingCompleted(
    { offeringId: CATFISH_OFFERING, completed: false },
    { started: marked.started, personalStorage: storage },
  )
  expect(unmarked.ok).toBe(true)
  const afterUnmark = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(
    afterUnmark.ok &&
      afterUnmark.item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed,
  ).toBe(false)
})

test('CA-PM-13.4 falha: Runtime recusa oferta que não está no catálogo', async () => {
  const { started, storage } = await startSeed()
  const rejected = setOfferingCompleted(
    { offeringId: 'oferta-fantasma', completed: true },
    { started, personalStorage: storage },
  )
  expect(rejected.ok).toBe(false)
})

test('RF-PM-13.9 e CA-PM-13.7 feliz: recarregar mantém museu e oferta do bagre', async () => {
  const { started, storage } = await startSeed()
  const museum = setMuseumDonated(
    { itemId: CATFISH, donated: true },
    { started, personalStorage: storage },
  )
  expect(museum.ok).toBe(true)
  if (!museum.ok) {
    return
  }
  const offering = setOfferingCompleted(
    { offeringId: CATFISH_OFFERING, completed: true },
    { started: museum.started, personalStorage: storage },
  )
  expect(offering.ok).toBe(true)

  clearAppSession()
  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)

  const sheet = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }
  expect(sheet.item.displayName.text).toBe('Bagre')
  expect(sheet.item.museum.donated).toBe(true)
  expect(sheet.item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed).toBe(
    true,
  )
})

test('CA-PM-13.7 falha: recarregar não inventa marca que não foi gravada', async () => {
  const { storage } = await startSeed()
  clearAppSession()
  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)
  const sheet = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(sheet.ok && sheet.item.museum.donated).toBe(false)
  expect(
    sheet.ok && sheet.item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed,
  ).toBe(false)
})

test('CA-PM-13.7 limite: desmarcar sobrevive ao recarregar e devolve o estado pendente', async () => {
  const { started, storage } = await startSeed()
  const marked = setMuseumDonated(
    { itemId: CATFISH, donated: true },
    { started, personalStorage: storage },
  )
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  const unmarked = setMuseumDonated(
    { itemId: CATFISH, donated: false },
    { started: marked.started, personalStorage: storage },
  )
  expect(unmarked.ok).toBe(true)

  clearAppSession()
  await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  const sheet = getItem({ itemId: CATFISH, language: 'en' })
  expect(sheet.ok && sheet.item.museum.donated).toBe(false)
})

test('CA-PM-13.8 feliz: no Runtime, museu do bagre não conclui oferta', async () => {
  const { started, storage } = await startSeed()
  const marked = setMuseumDonated(
    { itemId: CATFISH, donated: true },
    { started, personalStorage: storage },
  )
  expect(marked.ok).toBe(true)
  const sheet = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(sheet.ok && sheet.item.museum.donated).toBe(true)
  expect(
    sheet.ok && sheet.item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed,
  ).toBe(false)
})

test('CA-PM-13.8 falha: no Runtime, oferta do bagre não marca museu', async () => {
  const { started, storage } = await startSeed()
  const marked = setOfferingCompleted(
    { offeringId: CATFISH_OFFERING, completed: true },
    { started, personalStorage: storage },
  )
  expect(marked.ok).toBe(true)
  const sheet = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(sheet.ok && sheet.item.museum.donated).toBe(false)
  expect(
    sheet.ok && sheet.item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed,
  ).toBe(true)
})

test('CA-PM-13.8 limite: recarregar preserva a independência no mesmo bagre', async () => {
  const { started, storage } = await startSeed()
  const offering = setOfferingCompleted(
    { offeringId: CATFISH_OFFERING, completed: true },
    { started, personalStorage: storage },
  )
  expect(offering.ok).toBe(true)
  if (!offering.ok) {
    return
  }

  clearAppSession()
  await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  const sheet = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(sheet.ok && sheet.item.museum.donated).toBe(false)
  expect(
    sheet.ok && sheet.item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed,
  ).toBe(true)
})

test('CA-PM-13.9 feliz: a ficha do bagre devolve os dois estados que o botão mostra', async () => {
  const { started } = await startSeed()
  const sheet = getItem({ itemId: CATFISH, language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }
  expect(sheet.item.museum.donatable).toBe(true)
  expect(sheet.item.offerings.length).toBeGreaterThan(0)
  expect(started.personalState.museumMarks).toEqual({})
  expect(started.personalState.offeringMarks).toEqual({})
})

test('CA-PM-13.9 falha: sem sessão o Runtime não devolve ficha para o botão', () => {
  expect(getItem({ itemId: CATFISH, language: 'pt-BR' }).ok).toBe(false)
})

test('RF-PM-13.8 limite: camarão tem museu e não tem oferta; nabo tem oferta e não tem museu', async () => {
  await startSeed()
  const shrimp = getItem({ itemId: 'shrimp', language: 'pt-BR' })
  const turnip = getItem({ itemId: 'turnip', language: 'pt-BR' })
  expect(shrimp.ok && shrimp.item.museum.donatable).toBe(true)
  expect(shrimp.ok && shrimp.item.offerings).toEqual([])
  expect(turnip.ok && turnip.item.museum.donatable).toBe(false)
  expect(turnip.ok && turnip.item.offerings.length > 0).toBe(true)
})
