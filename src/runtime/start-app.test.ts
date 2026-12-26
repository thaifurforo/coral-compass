import { mkdtempSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

test('startApp carrega o semente e devolve idioma, estado e versão', async () => {
  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.language).toBe('pt-BR')
  expect(result.catalogVersion).toBe('seed-0.1.1')
  expect(result.personalState.language).toBe('pt-BR')
  expect(result.personalState.inventory).toEqual({})
})

test('catálogo inválido devolve erro e não inventa item', async () => {
  const catalogRoot = mkdtempSync(join(tmpdir(), 'coral-catalog-invalid-'))
  mkdirSync(join(catalogRoot, 'icons'))
  writeFileSync(join(catalogRoot, 'catalog.json'), JSON.stringify({ manifest: {} }))

  const result = await startApp({
    catalogReader: createFileCatalogReader(catalogRoot),
  })

  expect(result.ok).toBe(false)
  if (result.ok) {
    return
  }

  expect(result.error.message.length).toBeGreaterThan(0)
  expect(result.error.items).toEqual([])
})

test('catálogo ausente devolve erro e não inventa item', async () => {
  const catalogRoot = mkdtempSync(join(tmpdir(), 'coral-catalog-missing-'))

  const result = await startApp({
    catalogReader: createFileCatalogReader(catalogRoot),
  })

  expect(result.ok).toBe(false)
  if (result.ok) {
    return
  }

  expect(result.error.items).toEqual([])
})

test('ícone informado sem arquivo devolve erro e não inventa item', async () => {
  const catalogRoot = mkdtempSync(join(tmpdir(), 'coral-catalog-icon-'))
  mkdirSync(join(catalogRoot, 'icons'))
  cpSync(join(seedRoot, 'catalog.json'), join(catalogRoot, 'catalog.json'))

  const result = await startApp({
    catalogReader: createFileCatalogReader(catalogRoot),
  })

  expect(result.ok).toBe(false)
  if (result.ok) {
    return
  }

  expect(result.error.items).toEqual([])
})
