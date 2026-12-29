import { fileURLToPath } from 'node:url'
import { assert, expect, test } from 'vitest'
import { PERSONAL_STORAGE_KEY } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { createPersonalStateRepository } from '../repository/player-state-store.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { clearAppSession, currentAppSession } from './app-session.ts'
import { getCalendarForm, setCalendar } from './calendar.ts'
import { setInventoryQuantity, setMachineOwned, setMasteryLevel, setUtensilOwned } from './inventory.ts'
import { setGiftScope } from './gift-settings.ts'
import { setMuseumDonated, setOfferingCompleted, setPreference } from './personal-marks.ts'
import type { StartedWriteOptions } from './personal-state.ts'
import { clearPlayerState, exportPlayerState, importPlayerState, setLanguage, startApp, type StartAppOptions } from './start-app.ts'

const catalogReader = createFileCatalogReader(fileURLToPath(new URL('../../catalog', import.meta.url)))
const date = {
  day: 12, season: 'spring', year: 2, townRank: 'F', greenhouseUnlocked: false, oceanFarmUnlocked: false,
}

async function openSession(refuseAttempt?: number) {
  const storage = createMemoryPersonalStorage()
  let attempts = 0
  const options = {
    personalStorage: {
      getItem: storage.getItem,
      setItem(key: string, value: string) {
        if (++attempts === refuseAttempt) throw new DOMException('Cota cheia', 'QuotaExceededError')
        storage.setItem(key, value)
      },
    },
  }
  const started = await startApp({ catalogReader, ...options })
  assert(started.ok)
  return { started, options, writeOptions: { started, ...options }, storage }
}

test('grava duas chaves de estoque a partir do mesmo retrato da sessão', async () => {
  const { writeOptions, storage } = await openSession()
  expect(setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, writeOptions).ok).toBe(true)
  const second = setInventoryQuantity({ itemId: 'shrimp', quantity: 2 }, writeOptions)
  const inventory = { turnip: 4, shrimp: 2 }
  expect(second).toMatchObject({ ok: true, started: { personalState: { inventory } } })
  expect(currentAppSession()?.personalState.inventory).toEqual(inventory)
  expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!).inventory).toEqual(inventory)
})

test('mantém a primeira alteração quando a segunda gravação é recusada', async () => {
  const { writeOptions, storage } = await openSession(2)
  expect(setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, writeOptions).ok).toBe(true)
  expect(setUtensilOwned({ utensilId: 'pot', owned: true }, writeOptions)).toMatchObject({
    ok: false, error: { code: 'quota-exceeded' },
  })
  const expected = { inventory: { turnip: 4 }, ownedUtensils: [] }
  expect(currentAppSession()?.personalState).toMatchObject(expected)
  expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!)).toMatchObject(expected)
})

test('a gravação seguinte inclui a data visível cuja gravação foi recusada', async () => {
  const { writeOptions, storage } = await openSession(1)
  expect(setCalendar(date, 'pt-BR')).toMatchObject({ ok: true, persistenceError: { code: 'quota-exceeded' } })
  const result = setUtensilOwned({ utensilId: 'pot', owned: true }, writeOptions)
  const expected = { day: 12, ownedUtensils: ['pot'] }
  expect(result).toMatchObject({ ok: true, started: { personalState: expected, persistenceError: null } })
  expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!)).toMatchObject(expected)
})

test('idioma, calendário e a próxima escrita compartilham a mesma sessão', async () => {
  const { started, writeOptions, options, storage } = await openSession()
  expect(setLanguage(started.personalState, { language: 'en' }, options).persistenceError).toBeNull()
  expect(setCalendar(date, 'pt-BR')).toMatchObject({ ok: true, personalState: { language: 'en', day: 12 } })
  expect(setUtensilOwned({ utensilId: 'pot', owned: true }, writeOptions)).toMatchObject({
    ok: true, started: { language: 'en', personalState: { language: 'en', day: 12, ownedUtensils: ['pot'] } },
  })
  expect(getCalendarForm('en')?.day).toBe(12)
  expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!)).toMatchObject({ language: 'en', day: 12 })
})

test('a alteração seguinte parte da importação e depois da limpeza, mesmo com um retrato antigo', async () => {
  const { started, writeOptions, options, storage } = await openSession()
  expect(setCalendar(date, 'pt-BR').ok).toBe(true)
  const replacement = { ...started.personalState, language: 'en', day: 17, inventory: { shrimp: 2 } }
  expect(importPlayerState(JSON.stringify(replacement), options).ok).toBe(true)
  expect(setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, writeOptions)).toMatchObject({
    ok: true, started: { language: 'en', personalState: { day: 17, inventory: { shrimp: 2, turnip: 4 } } },
  })
  expect(clearPlayerState(options).ok).toBe(true)
  expect(setUtensilOwned({ utensilId: 'pot', owned: true }, writeOptions)).toMatchObject({
    ok: true, started: { language: 'pt-BR', personalState: { day: null, inventory: {}, ownedUtensils: ['pot'] } },
  })
  expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!)).toMatchObject({ day: null, inventory: {} })
})

test('sem alteração pendente, exportar pela sessão gera o mesmo arquivo que exportar só do armazenamento', async () => {
  const { options, storage } = await openSession()
  expect(setCalendar(date, 'pt-BR').ok).toBe(true)
  const fromStorage = exportPlayerState({ personalStorage: storage })
  assert(fromStorage.ok)
  expect(exportPlayerState(options)).toEqual(fromStorage)
})

test('exportar mantém o erro de leitura e não substitui os bytes gravados, mesmo com data pendente', async () => {
  const { options, storage } = await openSession(2)
  expect(setCalendar(date, 'pt-BR').ok).toBe(true)
  const saved = storage.getItem(PERSONAL_STORAGE_KEY)
  expect(setCalendar({ ...date, day: 20 }, 'pt-BR')).toMatchObject({
    ok: true, persistenceError: { code: 'quota-exceeded' },
  })
  const read = options.personalStorage.getItem
  options.personalStorage.getItem = () => { throw new DOMException('Sem acesso', 'SecurityError') }
  expect(exportPlayerState(options)).toMatchObject({ ok: false, error: { code: 'unavailable' } })
  options.personalStorage.getItem = read
  expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBe(saved)
})

test.each([
  ['estoque', (options) => setInventoryQuantity({ itemId: 'shrimp', quantity: 2 }, options), { inventory: { turnip: 4, shrimp: 2 } }],
  ['museu', (options) => setMuseumDonated({ itemId: 'shrimp', donated: true }, options), { museumMarks: { shrimp: true } }],
  ['presentes', (options) => setGiftScope('save-known', options), { giftScope: 'save-known' }],
] satisfies ReadonlyArray<[string, (options: StartedWriteOptions) => { ok: boolean }, object]>)(
  '%s de um retrato antigo grava sobre a sessão recarregada do mesmo armazenamento',
  async (_path, change, expected) => {
    const { started, options, storage, writeOptions } = await openSession()
    const reloaded = await startApp({ catalogReader, ...options })
    assert(reloaded.ok)
    expect(reloaded.catalog).not.toBe(started.catalog)
    expect(setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, { ...options, started: reloaded }).ok).toBe(true)

    expect(change(writeOptions)).toMatchObject({ ok: true, started: { personalState: expected } })
    const current = currentAppSession()?.personalState
    expect(current).toMatchObject(expected)
    expect(current?.inventory.turnip).toBe(4)
    expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!)).toEqual(current)
    const exported = exportPlayerState(options)
    assert(exported.ok)
    expect(JSON.parse(exported.file.contents)).toEqual(current)
  },
)

test('valida a alteração contra o catálogo ativo e devolve seus metadados na próxima gravação aceita', async () => {
  const { started, options, storage, writeOptions } = await openSession()
  const reloaded = await startApp({
    ...options,
    catalogReader: {
      async readCatalogText() {
        const document: CatalogDocument = JSON.parse(await catalogReader.readCatalogText())
        const shrimp = document.items.find((item) => item.id === 'shrimp')
        assert(shrimp)
        shrimp.museumDonatable = false
        return JSON.stringify(document)
      },
    },
  })
  assert(reloaded.ok)
  expect(started.catalog.items.find((item) => item.id === 'shrimp')?.museumDonatable).toBe(true)
  const refused = setMuseumDonated({ itemId: 'shrimp', donated: true }, writeOptions)
  expect(refused).toMatchObject({ ok: false, error: { message: 'Este item não pode ser doado no museu.' } })
  expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBeNull()
  const accepted = setInventoryQuantity({ itemId: 'shrimp', quantity: 2 }, writeOptions)
  assert(accepted.ok)
  expect(accepted.started.catalog).toBe(reloaded.catalog)
  expect(accepted.started.terms).toBe(reloaded.terms)
  expect(accepted.started.catalogVersion).toBe(reloaded.catalogVersion)
})

test('o repositório injetado determina a sessão, independentemente do armazenamento secundário', async () => {
  const storage = createMemoryPersonalStorage()
  const otherStorage = createMemoryPersonalStorage()
  const personalStateRepository = createPersonalStateRepository(storage)
  const options: StartAppOptions = { catalogReader, personalStateRepository, personalStorage: storage }
  const started = await startApp(options)
  assert(started.ok)
  const reloaded = await startApp({ ...options, personalStorage: otherStorage })
  assert(reloaded.ok)
  expect(setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, { ...options, started: reloaded }).ok).toBe(true)
  const accepted = setInventoryQuantity({ itemId: 'shrimp', quantity: 2 }, { ...options, started })
  expect(accepted).toMatchObject({ ok: true, started: { personalState: { inventory: { turnip: 4, shrimp: 2 } } } })
  expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!).inventory).toEqual({ turnip: 4, shrimp: 2 })
  expect(otherStorage.getItem(PERSONAL_STORAGE_KEY)).toBeNull()
})

test('gravações sem sessão correspondente não leem nem alteram o estado de outro armazenamento', async () => {
  const first = await openSession()
  const second = await openSession()
  expect(setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, second.writeOptions).ok).toBe(true)
  expect(setInventoryQuantity({ itemId: 'shrimp', quantity: 2 }, first.writeOptions).ok).toBe(true)
  expect(JSON.parse(first.storage.getItem(PERSONAL_STORAGE_KEY)!).inventory).toEqual({ shrimp: 2 })
  expect(JSON.parse(second.storage.getItem(PERSONAL_STORAGE_KEY)!).inventory).toEqual({ turnip: 4 })
  expect(currentAppSession()?.personalState.inventory).toEqual({ turnip: 4 })
})

test('uma operação explícita sem sessão continua aceitando o retrato informado', async () => {
  const { storage, writeOptions } = await openSession()
  clearAppSession()
  expect(setInventoryQuantity({ itemId: 'shrimp', quantity: 2 }, writeOptions).ok).toBe(true)
  expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!).inventory).toEqual({ shrimp: 2 })
  expect(currentAppSession()).toBeNull()
})

test.each([
  'estoque', 'utensílio', 'máquina', 'Domínio', 'museu', 'oferta', 'preferência', 'presentes', 'idioma', 'data',
] as const)('%s preserva outra alteração nas duas ordens', async (path) => {
  for (const first of [true, false]) {
    const { started, options, writeOptions, storage } = await openSession()
    const change = () => {
      switch (path) {
        case 'estoque': return setInventoryQuantity({ itemId: 'shrimp', quantity: 2 }, writeOptions)
        case 'utensílio': return setUtensilOwned({ utensilId: 'pot', owned: true }, writeOptions)
        case 'máquina': return setMachineOwned({ machineId: 'furnace', owned: true }, writeOptions)
        case 'Domínio': return setMasteryLevel({ masteryId: 'farming', level: 2 }, writeOptions)
        case 'museu': return setMuseumDonated({ itemId: 'shrimp', donated: true }, writeOptions)
        case 'oferta': return setOfferingCompleted({ offeringId: 'spring-sesajen', completed: true }, writeOptions)
        case 'preferência': return setPreference({ itemId: 'shrimp', preference: 'sell' }, writeOptions)
        case 'presentes': return setGiftScope('save-known', writeOptions)
        case 'idioma': return setLanguage(started.personalState, { language: 'en' }, options)
        case 'data': return setCalendar(date, 'pt-BR')
      }
    }
    const anchor = () => setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, writeOptions)
    const expected = {
      estoque: { inventory: { turnip: 4, shrimp: 2 } },
      utensílio: { ownedUtensils: ['pot'] },
      máquina: { ownedMachines: ['furnace'] },
      Domínio: { masteryLevels: { farming: 2 } },
      museu: { museumMarks: { shrimp: true } },
      oferta: { offeringMarks: { 'spring-sesajen': true } },
      preferência: { preferences: { shrimp: 'sell' } },
      presentes: { giftScope: 'save-known' },
      idioma: { language: 'en' },
      data: { day: 12, year: 2 },
    }[path]
    if (first) { change(); expect(anchor().ok).toBe(true) } else { expect(anchor().ok).toBe(true); change() }
    expect(currentAppSession()?.personalState).toMatchObject(expected)
    expect(currentAppSession()?.personalState.inventory.turnip).toBe(4)
    expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!)).toMatchObject(expected)
    expect(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!).inventory.turnip).toBe(4)
  }
})

test.each(['importação', 'limpeza'] as const)('%s recusada preserva alteração pendente', async (action) => {
  const { started, options, storage } = await openSession(1)
  expect(setCalendar(date, 'pt-BR')).toMatchObject({ ok: true, persistenceError: { code: 'quota-exceeded' } })
  options.personalStorage.setItem = () => { throw new DOMException('Cota', 'QuotaExceededError') }
  const result = action === 'importação'
    ? importPlayerState(JSON.stringify(started.personalState), options)
    : clearPlayerState(options)
  expect(result).toMatchObject({ ok: false, error: { code: 'quota-exceeded' } })
  expect(currentAppSession()?.personalState.day).toBe(12)
  expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBeNull()
})

test.each(['pt-BR', 'en'] as const)('exportação sem falha coincide com armazenamento em %s', async (language) => {
  const { started, options, storage } = await openSession()
  expect(setLanguage(started.personalState, { language }, options).persistenceError).toBeNull()
  expect(setCalendar(date, language).ok).toBe(true)
  const exported = exportPlayerState(options)
  const stored = exportPlayerState({ personalStorage: storage })
  assert(exported.ok)
  assert(stored.ok)
  expect(exported.file).toEqual(stored.file)
  expect(JSON.parse(exported.file.contents)).toEqual(JSON.parse(storage.getItem(PERSONAL_STORAGE_KEY)!))
})

test.each(['pt-BR', 'en'] as const)('exportação inclui todo o estado visível após recusa em %s', async (language) => {
  const { started, options } = await openSession(3)
  expect(setLanguage(started.personalState, { language }, options).persistenceError).toBeNull()
  expect(setCalendar(date, language).ok).toBe(true)
  expect(setCalendar({ ...date, day: 20 }, language)).toMatchObject({
    ok: true, persistenceError: { code: 'quota-exceeded' },
  })
  const exported = exportPlayerState(options)
  assert(exported.ok)
  expect(JSON.parse(exported.file.contents)).toEqual(currentAppSession()?.personalState)
  expect(JSON.parse(exported.file.contents)).toMatchObject({ language, day: 20 })
})
