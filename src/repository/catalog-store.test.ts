import { afterEach, expect, test, vi } from 'vitest'
import { CATALOG_JSON_FILE, CATALOG_PUBLIC_BASE, EXPECTED_CATALOG_VERSION } from '../config/app.ts'
import { createBrowserCatalogReader } from './catalog-store.ts'

afterEach(() => {
  vi.unstubAllGlobals()
})

test('a leitura do catálogo no navegador revalida o JSON e não consulta ícone', async () => {
  const calls: Array<{ url: string; cache?: string; method?: string }> = []

  vi.stubGlobal(
    'fetch',
    async (input: string | URL, init?: { cache?: string; method?: string }) => {
      calls.push({
        url: String(input),
        cache: init?.cache,
        method: init?.method,
      })
      return new Response('{"manifest":{}}', { status: 200 })
    },
  )

  const text = await createBrowserCatalogReader().readCatalogText()

  expect(text).toBe('{"manifest":{}}')
  expect(calls).toHaveLength(1)
  expect(calls[0]?.url).toBe(
    `${CATALOG_PUBLIC_BASE}/${CATALOG_JSON_FILE}?v=${EXPECTED_CATALOG_VERSION}`,
  )
  expect(calls[0]?.cache).toBe('no-cache')
  expect(calls[0]?.method ?? 'GET').toBe('GET')
})
