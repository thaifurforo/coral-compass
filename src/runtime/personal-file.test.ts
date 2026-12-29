import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION, PERSONAL_STORAGE_KEY } from '../config/app.ts'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import {
  clearPlayerState,
  exportPlayerState,
  importPlayerState,
  persistPersonalState,
  startApp,
} from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

const savedState: PlayerState = {
  schemaVersion: PERSONAL_SCHEMA_VERSION,
  language: 'en',
  day: 12,
  season: 'spring',
  year: 2,
  townRank: 'C',
  greenhouseUnlocked: true,
  oceanFarmUnlocked: true,
  inventory: { turnip: 4 },
  ownedUtensils: ['pot'],
  ownedMachines: [],
  masteryLevels: emptyMasteryLevels(),
  museumMarks: { turnip: true },
  offeringMarks: { 'spring-offering': true },
  preferences: { turnip: 'keep' },
  ...defaultGiftPersonalFields(),
}

test('exportar, limpar e importar restaura marcações, inventário e idioma', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState, { personalStorage: storage })).toEqual({ ok: true })

  const exported = exportPlayerState({ personalStorage: storage })
  expect(exported.ok).toBe(true)
  if (!exported.ok) {
    return
  }

  const payload = JSON.parse(exported.file.contents) as Record<string, unknown>
  expect(payload.schemaVersion).toBe(PERSONAL_SCHEMA_VERSION)
  expect(payload.language).toBe('en')
  expect(payload.inventory).toEqual({ turnip: 4 })
  expect(payload.museumMarks).toEqual({ turnip: true })
  expect(payload).not.toHaveProperty('catalog')
  expect(exported.file.fileName.length).toBeGreaterThan(0)

  const cleared = clearPlayerState({ personalStorage: storage })
  expect(cleared.ok).toBe(true)
  if (!cleared.ok) {
    return
  }
  expect(cleared.personalState.language).toBe('pt-BR')
  expect(cleared.personalState.inventory).toEqual({})
  expect(cleared.personalState.museumMarks).toEqual({})

  const afterClear = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(afterClear.ok).toBe(true)
  if (!afterClear.ok) {
    return
  }
  expect(afterClear.language).toBe('pt-BR')
  expect(afterClear.personalState.inventory).toEqual({})
  expect(afterClear.catalogVersion).toBe('mvp-0.8.8')

  const imported = importPlayerState(exported.file.contents, { personalStorage: storage })
  expect(imported.ok).toBe(true)
  if (!imported.ok) {
    return
  }
  expect(imported.personalState).toEqual(savedState)
  expect(imported.personalState.language).toBe('en')
  expect(imported.personalState.ownedMachines).toEqual([])
  expect(imported.personalState.masteryLevels.farming).toBeNull()

  const restored = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(restored.ok).toBe(true)
  if (!restored.ok) {
    return
  }
  expect(restored.personalState).toEqual(savedState)
  expect(restored.language).toBe('en')
  expect(restored.catalogVersion).toBe('mvp-0.8.8')
})

test('importa presentes conhecidos com ids antigos e grava somente os ids atuais', () => {
  const storage = createMemoryPersonalStorage()
  const state = {
    ...savedState,
    inventory: { 'brussel-sprouts': 2, 'brussel-sprout': 3 },
    preferences: { 'lily-flower': 'keep' },
    museumMarks: { 'lily-flower': true },
    knownGiftFacts: ['miranjani:archer:like', 'princess-miranjani:archer:like', 'krakatoa:lily-flower:love'],
  }
  const expected = {
    ...state,
    inventory: { 'brussel-sprouts': 5 },
    preferences: { lily: 'keep' },
    museumMarks: { lily: true },
    knownGiftFacts: ['princess-miranjani:archer:like', 'king-krakatoa:lily:love'],
  }

  expect(importPlayerState(JSON.stringify(state), { personalStorage: storage })).toMatchObject({
    ok: true,
    personalState: expected,
  })
  expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY) ?? 'null')).toEqual(expected)
})

test('T-61: leitura e importação preservam cada combinação de ids e exportam ids atuais', () => {
  for (const [oldId, currentId] of [['lily-flower', 'lily'], ['brussel-sprout', 'brussel-sprouts']] as const) {
    for (const scenario of ['antigo', 'atual', 'iguais', 'divergentes'] as const) {
      const oldPresent = scenario !== 'atual'
      const currentPresent = scenario !== 'antigo'
      const state = {
        ...savedState,
        inventory: { ...(oldPresent ? { [oldId]: 3 } : {}), ...(currentPresent ? { [currentId]: 2 } : {}) },
        preferences: { ...(oldPresent ? { [oldId]: 'sell' } : {}), ...(currentPresent ? { [currentId]: scenario === 'divergentes' ? 'keep' : 'sell' } : {}) },
        museumMarks: { ...(oldPresent ? { [oldId]: true } : {}), ...(currentPresent ? { [currentId]: false } : {}) },
        knownGiftFacts: [`krakatoa:${oldPresent ? oldId : currentId}:love`, `king-krakatoa:${currentId}:love`],
      }
      const expected = {
        inventory: { [currentId]: (oldPresent ? 3 : 0) + (currentPresent ? 2 : 0) },
        preferences: { [currentId]: scenario === 'divergentes' ? 'keep' : 'sell' },
        museumMarks: { [currentId]: oldPresent },
        knownGiftFacts: [`king-krakatoa:${currentId}:love`],
      }
      for (const method of ['navegador', 'importação'] as const) {
        const storage = createMemoryPersonalStorage(method === 'navegador' ? { [PERSONAL_STORAGE_KEY]: JSON.stringify(state) } : {})
        if (method === 'importação') {
          expect(importPlayerState(JSON.stringify(state), { personalStorage: storage }).ok, `${oldId} ${scenario}`).toBe(true)
        }
        const exported = exportPlayerState({ personalStorage: storage })
        expect(exported.ok, `${oldId} ${scenario} ${method}`).toBe(true)
        if (!exported.ok) throw new Error('exportação falhou')
        expect(JSON.parse(exported.file.contents), `${oldId} ${scenario} ${method}`).toMatchObject(expected)
      }
    }
  }
})

test.each([
  ['lily-flower', 'lily', 'navegador'], ['lily-flower', 'lily', 'importação'],
  ['brussel-sprout', 'brussel-sprouts', 'navegador'], ['brussel-sprout', 'brussel-sprouts', 'importação'],
] as const)('T-61: soma no limite não perde unidades (%s, %s, %s)', (oldId, currentId, method) => {
  for (const oldQuantity of [1, 2]) {
    const state = { ...savedState, inventory: { [currentId]: Number.MAX_SAFE_INTEGER - 1, [oldId]: oldQuantity } }
    const initial = method === 'navegador' ? JSON.stringify(state) : JSON.stringify(savedState)
    const storage = createMemoryPersonalStorage({ [PERSONAL_STORAGE_KEY]: initial })
    if (method === 'importação') {
      const imported = importPlayerState(JSON.stringify(state), { personalStorage: storage })
      if (oldQuantity === 1) {
        expect(imported).toMatchObject({ ok: true, personalState: { inventory: { [currentId]: Number.MAX_SAFE_INTEGER } } })
        expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY) ?? 'null').inventory).toEqual({ [currentId]: Number.MAX_SAFE_INTEGER })
      } else {
        expect(imported).toMatchObject({ ok: false, error: { code: 'invalid-file' } })
        expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBe(initial)
      }
    } else {
      const read = exportPlayerState({ personalStorage: storage })
      if (oldQuantity === 1) {
        expect(read.ok).toBe(true)
        if (!read.ok) throw new Error('leitura recusou soma segura')
        expect(JSON.parse(read.file.contents).inventory).toEqual({ [currentId]: Number.MAX_SAFE_INTEGER })
      } else {
        const negativeState = { ...savedState, inventory: { [currentId]: -1 } }
        const negative = createMemoryPersonalStorage({ [PERSONAL_STORAGE_KEY]: JSON.stringify(negativeState) })
        expect(read).toEqual(exportPlayerState({ personalStorage: negative }))
        expect(read).toMatchObject({ ok: false, error: { code: 'invalid-document' } })
      }
      expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBe(initial)
    }
  }
})

test.each([-1, 0.5, Number.MAX_VALUE])('importação recusa soma inválida ou quantidade antiga inválida (%s)', (amount) => {
  const storage = createMemoryPersonalStorage()
  const state = { ...savedState, inventory: { lily: Number.MAX_VALUE, 'lily-flower': amount } }
  expect(importPlayerState(JSON.stringify(state), { personalStorage: storage }).ok).toBe(false)
  expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBeNull()
})

test('T-49: exporta ids atuais após ler estado antigo do navegador', () => {
  const storage = createMemoryPersonalStorage({
    [PERSONAL_STORAGE_KEY]: JSON.stringify({ ...savedState, knownGiftFacts: ['krakatoa:cockle:love', 'miranjani:archer:like'] }),
  })
  const exported = exportPlayerState({ personalStorage: storage })
  expect(exported.ok).toBe(true)
  if (!exported.ok) return
  expect(JSON.parse(exported.file.contents).knownGiftFacts).toEqual(['king-krakatoa:cockle:love', 'princess-miranjani:archer:like'])
})

test('T-49: array de presentes inválido é descartado na importação', () => {
  const storage = createMemoryPersonalStorage()
  const imported = importPlayerState(JSON.stringify({ ...savedState, knownGiftFacts: ['krakatoa:cockle:love', 1] }), { personalStorage: storage })
  expect(imported.ok).toBe(true)
  if (!imported.ok) return
  expect(imported.personalState.knownGiftFacts).toEqual([])
})

test('T-49: importação preserva chaves desconhecidas e malformadas', () => {
  const storage = createMemoryPersonalStorage()
  const knownGiftFacts = ['npc-novo:item-novo:love', 'krakatoa::love', 'miranjani:archer:neutral']
  const imported = importPlayerState(JSON.stringify({ ...savedState, knownGiftFacts }), { personalStorage: storage })
  expect(imported.ok).toBe(true)
  if (!imported.ok) return
  expect(imported.personalState.knownGiftFacts).toEqual(knownGiftFacts)
})

test('arquivo do schema 1 importa sem apagar inventário e marcações', async () => {
  const storage = createMemoryPersonalStorage()
  const schema1 = {
    schemaVersion: 1,
    language: 'en',
    day: 12,
    season: 'spring',
    year: 2,
    townRank: 'C',
    greenhouseUnlocked: true,
    oceanFarmUnlocked: true,
    inventory: { turnip: 4 },
    ownedUtensils: ['pot'],
    museumMarks: { turnip: true },
    offeringMarks: { 'spring-offering': true },
    preferences: { turnip: 'keep' },
  }

  const imported = importPlayerState(JSON.stringify(schema1), { personalStorage: storage })
  expect(imported.ok).toBe(true)
  if (!imported.ok) {
    return
  }
  expect(imported.personalState.schemaVersion).toBe(PERSONAL_SCHEMA_VERSION)
  expect(imported.personalState.inventory).toEqual({ turnip: 4 })
  expect(imported.personalState.ownedUtensils).toEqual(['pot'])
  expect(imported.personalState.museumMarks).toEqual({ turnip: true })
  expect(imported.personalState.ownedMachines).toEqual([])
  expect(imported.personalState.masteryLevels).toEqual(emptyMasteryLevels())

  const exported = exportPlayerState({ personalStorage: storage })
  expect(exported.ok).toBe(true)
  if (!exported.ok) {
    return
  }
  const payload = JSON.parse(exported.file.contents) as Record<string, unknown>
  expect(payload.schemaVersion).toBe(PERSONAL_SCHEMA_VERSION)
  expect(payload.ownedMachines).toEqual([])
  expect(payload.masteryLevels).toEqual(emptyMasteryLevels())
})

test('arquivo inválido não grava e mantém o estado atual', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState, { personalStorage: storage })).toEqual({ ok: true })
  const previous = storage.getItem(PERSONAL_STORAGE_KEY)

  const imported = importPlayerState('{"schemaVersion":99,"language":"en"}', {
    personalStorage: storage,
  })

  expect(imported.ok).toBe(false)
  if (imported.ok) {
    return
  }
  expect(imported.error.message).toBe('Arquivo inválido. O estado atual foi mantido.')
  expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBe(previous)

  const restored = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(restored.ok).toBe(true)
  if (!restored.ok) {
    return
  }
  expect(restored.personalState).toEqual(savedState)
})

test('limpar o estado pessoal volta o idioma a pt-BR e o catálogo permanece', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState, { personalStorage: storage })).toEqual({ ok: true })

  const cleared = clearPlayerState({ personalStorage: storage })
  expect(cleared.ok).toBe(true)
  if (!cleared.ok) {
    return
  }
  expect(cleared.personalState.language).toBe('pt-BR')

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }
  expect(started.catalogVersion).toBe('mvp-0.8.8')
  expect(started.language).toBe('pt-BR')
  expect(started.personalState.museumMarks).toEqual({})
})
