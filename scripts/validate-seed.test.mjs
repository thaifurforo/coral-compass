import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { loadCatalog, validateSeed } from './validate-seed.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const catalogRoot = join(here, '..', 'catalog')
const catalogPath = join(catalogRoot, 'catalog.json')

test('o semente publicado tem versão, termos obrigatórios, fonte e arquivo de ícone', () => {
  const catalog = loadCatalog(catalogPath)
  const errors = validateSeed(catalog, catalogRoot)
  assert.deepEqual(errors, [])
})

test('os fatos do semente apontam para coralisland.wiki', () => {
  const catalog = loadCatalog(catalogPath)
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const requiredIds = [
    ...catalog.terms.map((term) => term.sourceId),
    ...catalog.itemPrices.map((price) => price.sourceId),
    ...catalog.plantingFacts.map((fact) => fact.sourceId),
    ...catalog.icons.map((icon) => icon.sourceId),
    ...catalog.fieldTraces.map((trace) => trace.sourceId),
  ]
  for (const sourceId of requiredIds) {
    const source = sources.get(sourceId)
    assert.equal(Boolean(source), true, `fonte ausente: ${sourceId}`)
    assert.equal(
      source.url.startsWith('https://coralisland.wiki/'),
      true,
      `fonte ${sourceId} precisa vir de coralisland.wiki`,
    )
  }
})

test('falha quando o manifesto não tem versão', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.manifest.catalogVersion = ''
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('catalogVersion')), true)
})

test('falha quando um termo publicado não tem fonte', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.terms[0].sourceId = ''
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('precisa de fonte')), true)
})

test('falha quando um ícone informado não tem arquivo', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.icons[0].assetPath = 'icons/arquivo-ausente.webp'
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('arquivo local')), true)
})

test('falha quando um nome pt-BR confirmado não aponta para fonte do jogo', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.terms[0].ptBrStatus = 'confirmed'
  catalog.terms[0].namePtBr = 'Nome inventado'
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('fonte do jogo')), true)
})

test('o validador lê um catálogo temporário sem versão', () => {
  const dir = mkdtempSync(join(tmpdir(), 'coral-seed-'))
  const broken = { manifest: {}, sources: [], terms: [], utensils: [], icons: [] }
  const brokenPath = join(dir, 'catalog.json')
  writeFileSync(brokenPath, JSON.stringify(broken))
  const errors = validateSeed(loadCatalog(brokenPath), dir)
  assert.equal(errors.length > 0, true)
})
