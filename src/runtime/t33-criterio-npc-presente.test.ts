import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, test, vi } from 'vitest'
import { CATALOG_JSON_FILE, CATALOG_PUBLIC_BASE, EXPECTED_CATALOG_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createBrowserCatalogReader } from '../repository/catalog-store.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { resolveDisplayName } from '../service/display-name.ts'
import { getItem } from './get-item.ts'
import { displayNameWarningVisible, resolveTermDisplayName } from './language.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

afterEach(() => {
  vi.unstubAllGlobals()
})

test('RF-PM-06a.14 feliz: a consulta lê o catálogo local e não chama a wiki', async () => {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (input: string | URL) => {
    calls.push(String(input))
    throw new Error(`consulta não deve buscar rede: ${String(input)}`)
  })

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  expect(started.catalogVersion).toBe(EXPECTED_CATALOG_VERSION)
  expect(started.catalog.npcs?.some((npc) => npc.id === 'ben')).toBe(true)
  expect(
    started.catalog.giftPreferences?.some(
      (row) => row.npcId === 'ben' && row.itemId === 'banana' && row.grade === 'love',
    ),
  ).toBe(true)

  const sheet = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  expect(calls).toEqual([])
})

test('RF-PM-06a.14 falha: o leitor do navegador não pede coralisland.wiki nem a Fandom', async () => {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (input: string | URL) => {
    const url = String(input)
    calls.push(url)
    return new Response('{"manifest":{}}', { status: 200 })
  })

  await createBrowserCatalogReader().readCatalogText()

  expect(calls).toEqual([`${CATALOG_PUBLIC_BASE}/${CATALOG_JSON_FILE}?v=${EXPECTED_CATALOG_VERSION}`])
  expect(calls.some((url) => url.includes('coralisland.wiki') || url.includes('fandom.com'))).toBe(false)
})

test('RF-PM-06a.14 limite: ficha de item ausente não inventa presente e continua sem rede', async () => {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (input: string | URL) => {
    calls.push(String(input))
    throw new Error(`consulta não deve buscar rede: ${String(input)}`)
  })

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  const missing = getItem({ itemId: 'item-que-nao-existe', language: 'pt-BR' })
  expect(missing.ok).toBe(false)
  expect(
    started.catalog.giftPreferences?.some((row) => row.itemId === 'item-que-nao-existe'),
  ).toBe(false)
  expect(calls).toEqual([])
})

test('CA-PM-06a.9 feliz: Runtime avisa só o NPC pendente, não o preservado nem o grau confirmado', async () => {
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  const ben = started.catalog.terms.find((term) => term.id === 'ben')
  const pendingNpc = { id: 'npc-example', kind: 'npc', nameEn: 'Example NPC', namePtBr: null, ptBrStatus: 'unconfirmed', sourceId: 'wiki-official-gifts' } as const
  const love = started.catalog.terms.find((term) => term.id === 'gift-grade-love')
  const turnip = started.catalog.terms.find((term) => term.id === 'turnip')
  expect(ben).toBeTruthy()
  expect(love).toBeTruthy()
  expect(turnip).toBeTruthy()

  const benName = resolveTermDisplayName(ben!, 'pt-BR')
  expect(benName.text).toBe('Ben')
  expect(displayNameWarningVisible(benName)).toBe(false)

  const pendingName = resolveTermDisplayName(pendingNpc, 'pt-BR')
  expect(pendingName.text).toBe('Example NPC')
  expect(displayNameWarningVisible(pendingName)).toBe(true)

  const loveName = resolveTermDisplayName(love!, 'pt-BR')
  expect(loveName.text).toBe('Adora')
  expect(displayNameWarningVisible(loveName)).toBe(false)

  const turnipName = resolveTermDisplayName(turnip!, 'pt-BR')
  expect(turnipName.text).toBe('Nabo')
  expect(displayNameWarningVisible(turnipName)).toBe(false)
})

test('CA-PM-06a.9 falha: inglês não mostra o aviso de pt-BR', async () => {
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  const ben = started.catalog.terms.find((term) => term.id === 'ben')
  const benEn = resolveTermDisplayName(ben!, 'en')
  expect(benEn.text).toBe('Ben')
  expect(displayNameWarningVisible(benEn)).toBe(false)
  expect(resolveDisplayName(ben!, 'en').text).toBe('Ben')
})
