import { mkdtempSync, writeFileSync, mkdirSync, cpSync } from 'node:fs'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage, createQuotaExceededStorage } from '../repository/memory-storage.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { persistPersonalState, startApp } from './start-app.ts'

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
  expect(result.catalogVersion).toBe('mvp-0.8.7')
  expect(result.personalState.language).toBe('pt-BR')
  expect(result.personalState.inventory).toEqual({})
  expect(result.personalState.ownedMachines).toEqual([])
  expect(result.personalState.masteryLevels.farming).toBeNull()
  expect(result.persistenceError).toBeNull()
})

test('startApp restaura o estado pessoal gravado', async () => {
  const storage = createMemoryPersonalStorage()
  const saved: PlayerState = {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'en',
    day: 8,
    season: 'summer',
    year: 1,
    townRank: 'D',
    greenhouseUnlocked: true,
    oceanFarmUnlocked: false,
    inventory: { turnip: 3 },
    ownedUtensils: ['pot'],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: { turnip: true },
    offeringMarks: { 'spring-offering': false },
    preferences: { turnip: 'sell' },
    ...defaultGiftPersonalFields(),
  }

  expect(persistPersonalState(saved, { personalStorage: storage })).toEqual({ ok: true })

  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.language).toBe('en')
  expect(result.personalState).toEqual(saved)
  expect(result.catalogVersion).toBe('mvp-0.8.7')
  expect(result.persistenceError).toBeNull()
})

test('quota estourada devolve erro e o catálogo permanece consultável', async () => {
  const written = persistPersonalState(
    {
      schemaVersion: PERSONAL_SCHEMA_VERSION,
      language: 'en',
      day: 1,
      season: 'spring',
      year: 1,
      townRank: null,
      greenhouseUnlocked: false,
      oceanFarmUnlocked: false,
      inventory: {},
      ownedUtensils: [],
      ownedMachines: [],
      masteryLevels: emptyMasteryLevels(),
      museumMarks: {},
      offeringMarks: {},
      preferences: {},
    ...defaultGiftPersonalFields(),
    },
    { personalStorage: createQuotaExceededStorage() },
  )

  expect(written.ok).toBe(false)
  if (written.ok) {
    return
  }
  expect(written.error.code).toBe('quota-exceeded')
  expect(written.error.message.length).toBeGreaterThan(0)

  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createQuotaExceededStorage(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }
  expect(result.catalogVersion).toBe('mvp-0.8.7')
  expect(result.language).toBe('pt-BR')
})

test('estado salvo no semente permanece depois de carregar o catálogo ampliado', async () => {
  const storage = createMemoryPersonalStorage()
  const saved: PlayerState = {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: 20,
    season: 'spring',
    year: 1,
    townRank: 'F',
    greenhouseUnlocked: true,
    oceanFarmUnlocked: false,
    inventory: { turnip: 4, cauliflower: 1 },
    ownedUtensils: ['pot', 'skillet'],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: { turnip: true },
    offeringMarks: { 'spring-sesajen': true },
    preferences: { turnip: 'keep' },
    ...defaultGiftPersonalFields(),
  }

  expect(persistPersonalState(saved, { personalStorage: storage })).toEqual({ ok: true })

  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.catalogVersion).toBe('mvp-0.8.7')
  expect(result.personalState).toEqual(saved)
  expect(result.catalog.items.map((item) => item.id)).toEqual(
    expect.arrayContaining(['turnip', 'banana']),
  )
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

test('a carga do catálogo não espera o arquivo de cada ícone', async () => {
  const catalogRoot = mkdtempSync(join(tmpdir(), 'coral-catalog-icon-'))
  mkdirSync(join(catalogRoot, 'icons'))
  cpSync(join(seedRoot, 'catalog.json'), join(catalogRoot, 'catalog.json'))

  const result = await startApp({
    catalogReader: createFileCatalogReader(catalogRoot),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.catalog.items.map((item) => item.id)).toContain('banana')
})
