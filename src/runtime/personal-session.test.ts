import { fileURLToPath } from 'node:url'
import { assert, expect, test } from 'vitest'
import { PERSONAL_STORAGE_KEY } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { currentAppSession } from './app-session.ts'
import { getCalendarForm, setCalendar } from './calendar.ts'
import { setInventoryQuantity, setUtensilOwned } from './inventory.ts'
import { clearPlayerState, exportPlayerState, importPlayerState, setLanguage, startApp } from './start-app.ts'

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
