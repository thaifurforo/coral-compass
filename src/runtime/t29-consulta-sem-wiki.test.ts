import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, test, vi } from 'vitest'
import { CATALOG_JSON_FILE, CATALOG_PUBLIC_BASE, EXPECTED_CATALOG_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createBrowserCatalogReader } from '../repository/catalog-store.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { getItem } from './get-item.ts'
import { searchItems } from './search-items.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

afterEach(() => {
  vi.unstubAllGlobals()
})

test('a consulta lê o catálogo publicado e não chama a wiki', async () => {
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

  expect(started.catalogVersion).toBe('mvp-0.9.0')
  expect(started.catalog.itemTypeMembers.some((member) => member.itemId === 'turnip')).toBe(true)

  const search = searchItems({ query: 'Turnip', language: 'en' })
  expect(search.status).toBe('results')
  expect(search.hits.some((hit) => hit.id === 'turnip')).toBe(true)

  const sheet = getItem({ itemId: 'turnip', language: 'en' })
  expect(sheet.ok).toBe(true)

  const shrimp = searchItems({ query: 'Shrimp', language: 'en' })
  expect(shrimp.hits.some((hit) => hit.id === 'shrimp')).toBe(true)

  expect(calls).toEqual([])
})

test('o leitor do navegador pede só o JSON local do catálogo', async () => {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (input: string | URL) => {
    const url = String(input)
    calls.push(url)
    return new Response('{"manifest":{}}', { status: 200 })
  })

  await createBrowserCatalogReader().readCatalogText()

  expect(calls).toEqual([`${CATALOG_PUBLIC_BASE}/${CATALOG_JSON_FILE}?v=${EXPECTED_CATALOG_VERSION}`])
  expect(calls.some((url) => url.includes('coralisland.wiki') || url.includes('fandom.com'))).toBe(
    false,
  )
})
