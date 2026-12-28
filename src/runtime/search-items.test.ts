import { mkdtempSync } from 'node:fs'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { persistPersonalState, startApp } from './start-app.ts'
import { searchItems } from './search-items.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

async function startSeed(personalState?: PlayerState) {
  const storage = createMemoryPersonalStorage()
  if (personalState) {
    expect(persistPersonalState(personalState, { personalStorage: storage })).toEqual({ ok: true })
  }

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  return started
}

test('o semente encontra Turnip pelo nome em inglês', async () => {
  await startSeed()

  const result = searchItems({ query: 'Turnip', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toContain('turnip')
  const turnip = result.hits.find((hit) => hit.id === 'turnip')
  expect(turnip?.displayName.text).toBe('Nabo')
  expect(turnip?.displayName.ptBrConfirmed).toBe(true)
  expect(turnip?.icon).toEqual({
    status: 'informed',
    path: '/catalog/icons/turnip.png',
  })
})

test('o semente encontra Turnip por trecho, sem diferenciar maiúsculas', async () => {
  await startSeed()

  const result = searchItems({ query: 'turn', language: 'en' })

  expect(result.hits.map((hit) => hit.id)).toContain('turnip')
})

test('o semente encontra Turnip pelo nome em pt-BR confirmado', async () => {
  await startSeed()

  const result = searchItems({ query: 'Nabo', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toContain('turnip')
  expect(result.hits.find((hit) => hit.id === 'turnip')?.displayName.text).toBe('Nabo')
})

test('o semente encontra Abóbora pelo nome pt-BR sem acento', async () => {
  await startSeed()

  const result = searchItems({ query: 'abobora', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toContain('pumpkin')
  expect(result.hits.find((hit) => hit.id === 'pumpkin')?.displayName.text).toBe('Abóbora')
})

test('o catálogo ampliado encontra Banana pelo nome do jogo', async () => {
  await startSeed()

  const result = searchItems({ query: 'Banana', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toContain('banana')
})

test('busca sem resultado não devolve outro item do semente', async () => {
  await startSeed()

  const result = searchItems({ query: 'xyzzy', language: 'pt-BR' })

  expect(result.status).toBe('no-result')
  expect(result.hits).toEqual([])
})

test('consulta vazia lista o catálogo do semente', async () => {
  await startSeed()

  const result = searchItems({ query: '', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.length).toBeGreaterThan(0)
  expect(result.hits.map((hit) => hit.id)).toContain('turnip')
})

test('uma letra já filtra o catálogo do semente', async () => {
  await startSeed()

  const result = searchItems({ query: 'T', language: 'pt-BR' })

  expect(result.status).toBe('results')
  expect(result.hits.map((hit) => hit.id)).toContain('turnip')
})

test('Turnip em estoque e Shrimp fora do estoque aparecem com quantidade no hit', async () => {
  await startSeed({
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: { turnip: 4 },
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...defaultGiftPersonalFields(),
  })

  const turnip = searchItems({ query: 'Turnip', language: 'pt-BR' }).hits.find((hit) => hit.id === 'turnip')
  const shrimp = searchItems({ query: 'Shrimp', language: 'en' }).hits.find((hit) => hit.id === 'shrimp')

  expect(turnip?.quantity).toBe(4)
  expect(shrimp?.quantity).toBe(0)
})

test('a preferência gravada aparece no resultado da busca', async () => {
  await startSeed({
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: {},
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: { turnip: 'sell' },
    ...defaultGiftPersonalFields(),
  })

  const result = searchItems({ query: 'Turnip', language: 'pt-BR' })
  const turnip = result.hits.find((hit) => hit.id === 'turnip')

  expect(turnip?.preference).toBe('sell')
})

test('a marca de museu do semente aparece no item doável', async () => {
  await startSeed({
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'en',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: {},
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: { shrimp: true },
    offeringMarks: {},
    preferences: {},
    ...defaultGiftPersonalFields(),
  })

  const result = searchItems({ query: 'Shrimp', language: 'en' })
  const shrimp = result.hits.find((hit) => hit.id === 'shrimp')

  expect(shrimp?.museum).toEqual({ donated: true })
})

test('sem catálogo carregado a busca não inventa item', async () => {
  const catalogRoot = mkdtempSync(join(tmpdir(), 'coral-search-missing-'))
  const started = await startApp({
    catalogReader: createFileCatalogReader(catalogRoot),
  })

  expect(started.ok).toBe(false)

  const result = searchItems({ query: 'Turnip', language: 'pt-BR' })

  expect(result.hits).toEqual([])
})
