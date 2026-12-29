import { fileURLToPath } from 'node:url'
import { assert, expect, test } from 'vitest'
import { PERSONAL_STORAGE_KEY } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { setCalendar } from './calendar.ts'
import { setGiftScope } from './gift-settings.ts'
import { setInventoryQuantity, setMachineOwned, setMasteryLevel, setUtensilOwned } from './inventory.ts'
import { setItemListControls } from './item-list-controls.ts'
import { setLanguage } from './language.ts'
import { setMuseumDonated, setOfferingCompleted, setPreference } from './personal-marks.ts'
import { clearPlayerState, exportPlayerState, importPlayerState, startApp } from './start-app.ts'

const catalogReader = createFileCatalogReader(fileURLToPath(new URL('../../catalog', import.meta.url)))
const date = {
  day: 12, season: 'spring', year: 1, townRank: 'F', greenhouseUnlocked: false, oceanFarmUnlocked: false,
}

async function afterFailedCalendarWrite() {
  const storage = createMemoryPersonalStorage()
  let blocked = false
  const options = {
    personalStorage: {
      ...storage,
      setItem(key: string, value: string) {
        if (blocked) throw new DOMException('Cota cheia no teste', 'QuotaExceededError')
        storage.setItem(key, value)
      },
    },
  }
  const started = await startApp({ catalogReader, ...options })
  assert(started.ok)
  expect(setCalendar(date, 'pt-BR')).toMatchObject({ ok: true, persistenceError: null })
  const saved = storage.getItem(PERSONAL_STORAGE_KEY)
  expect(saved).toContain('"day":12')
  blocked = true
  const applied = setCalendar({ ...date, day: 20 }, 'pt-BR')
  assert(applied.ok)
  expect(applied).toMatchObject({ personalState: { day: 20 }, persistenceError: { code: 'quota-exceeded' } })
  expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBe(saved)
  blocked = false

  return {
    saved,
    stored: () => storage.getItem(PERSONAL_STORAGE_KEY),
    options: { ...options, started: { ...started, personalState: applied.personalState, persistenceError: applied.persistenceError } },
  }
}

type WriteOptions = Awaited<ReturnType<typeof afterFailedCalendarWrite>>['options']

test.each([
  ['quantidade', (options: WriteOptions) => setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, options), { inventory: { turnip: 4 } }],
  ['utensílio', (options: WriteOptions) => setUtensilOwned({ utensilId: 'pot', owned: true }, options), { ownedUtensils: ['pot'] }],
  ['máquina', (options: WriteOptions) => setMachineOwned({ machineId: 'mason-jar', owned: true }, options), { ownedMachines: ['mason-jar'] }],
  ['Domínio', (options: WriteOptions) => setMasteryLevel({ masteryId: 'farming', level: 2 }, options), { masteryLevels: { farming: 2 } }],
  ['museu', (options: WriteOptions) => setMuseumDonated({ itemId: 'shrimp', donated: true }, options), { museumMarks: { shrimp: true } }],
  ['oferta', (options: WriteOptions) => setOfferingCompleted({ offeringId: 'spring-sesajen', completed: true }, options), { offeringMarks: { 'spring-sesajen': true } }],
  ['preferência', (options: WriteOptions) => setPreference({ itemId: 'turnip', preference: 'sell' }, options), { preferences: { turnip: 'sell' } }],
  ['escopo de presentes', (options: WriteOptions) => setGiftScope('save-known', options), { giftScope: 'save-known' }],
] as const)('gravar %s também grava a data pendente e limpa o aviso', async (_label, write, change) => {
  const { options, stored } = await afterFailedCalendarWrite()
  const result = write(options)
  assert(result.ok)
  expect(JSON.parse(stored()!)).toEqual(result.started.personalState)
  expect(result.started).toMatchObject({ personalState: { day: 20, ...change }, persistenceError: null })
})

test('gravar idioma também grava a data pendente e limpa o aviso', async () => {
  const { options, stored } = await afterFailedCalendarWrite()
  const result = setLanguage(options.started.personalState, { language: 'en' }, options)
  expect(result).toMatchObject({ persistenceError: null, personalState: { day: 20, language: 'en' } })
  expect(JSON.parse(stored()!)).toEqual(result.personalState)
})

test('importar e limpar substituem o documento em vez de reaplicar a data pendente', async () => {
  const { options, saved, stored } = await afterFailedCalendarWrite()
  const replacement = { ...JSON.parse(saved!), day: 17 }
  const imported = importPlayerState(JSON.stringify(replacement), options)
  assert(imported.ok)
  expect(imported.personalState.day).toBe(17)
  expect(JSON.parse(stored()!)).toEqual(replacement)

  const cleared = clearPlayerState(options)
  assert(cleared.ok)
  expect(cleared.personalState.day).toBeNull()
  expect(JSON.parse(stored()!)).toEqual(cleared.personalState)
})

test('mudar filtros e exportar não gravam a data pendente', async () => {
  const { options, saved, stored } = await afterFailedCalendarWrite()
  expect(setItemListControls({ sort: 'name-desc' }).sort).toBe('name-desc')
  expect(exportPlayerState(options)).toMatchObject({ ok: true })
  expect(stored()).toBe(saved)
})
