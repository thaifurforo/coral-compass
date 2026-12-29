import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_STORAGE_KEY } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { getCalendarForm, listPlantings, setCalendar } from './calendar.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

async function startSeed() {
  const storage = createMemoryPersonalStorage()
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  return storage
}

const validCalendar = {
  day: 20,
  season: 'spring',
  year: 1,
  townRank: 'F',
  greenhouseUnlocked: false,
  oceanFarmUnlocked: false,
}

test.each([
  { failure: 'QuotaExceededError', code: 'quota-exceeded' },
  { failure: 'SecurityError', code: 'unavailable' },
])('ao recusar gravação por $failure mantém resultado, bytes e permite recuperação', async ({ failure, code }) => {
  const backing = createMemoryPersonalStorage()
  let blocked = false
  const personalStorage = {
    getItem: backing.getItem,
    setItem(key: string, value: string) {
      if (blocked) throw new DOMException('Gravação bloqueada no teste', failure)
      backing.setItem(key, value)
    },
  }
  await startApp({ catalogReader: createFileCatalogReader(seedRoot), personalStorage })
  expect(setCalendar({ ...validCalendar, day: 12 }, 'pt-BR')).toMatchObject({ ok: true, persistenceError: null })
  const before = backing.getItem(PERSONAL_STORAGE_KEY)
  blocked = true

  expect(setCalendar(validCalendar, 'pt-BR')).toMatchObject({
    ok: true, personalState: { day: 20 }, persistenceError: { code },
  })
  expect(getCalendarForm('pt-BR')?.day).toBe(20)
  expect(backing.getItem(PERSONAL_STORAGE_KEY)).toBe(before)

  blocked = false
  expect(setCalendar(validCalendar, 'pt-BR')).toMatchObject({ ok: true, persistenceError: null })
  expect(backing.getItem(PERSONAL_STORAGE_KEY)).toContain('"day":20')
})

test('dia 29 mostra a recusa e mantém o dia anterior', async () => {
  await startSeed()
  expect(setCalendar(validCalendar, 'pt-BR').ok).toBe(true)

  const rejected = setCalendar({ ...validCalendar, day: 29 }, 'pt-BR')

  expect(rejected.ok).toBe(false)
  if (rejected.ok) {
    return
  }
  expect(rejected.error.message).toBe('Dia precisa ser um inteiro de 1 a 28.')
  expect(rejected.personalState.day).toBe(20)
  expect(getCalendarForm('pt-BR')?.day).toBe(20)
})

test('no dia 20 o semente lista Turnip viável e Cauliflower inviável, sem lucro', async () => {
  await startSeed()
  expect(setCalendar(validCalendar, 'pt-BR').ok).toBe(true)

  const listed = listPlantings('pt-BR')
  const turnip = listed.viable.find((row) => row.itemId === 'turnip')
  const cauliflower = listed.unviable.find((row) => row.itemId === 'cauliflower')
  const serialized = JSON.stringify(listed).toLowerCase()

  expect(listed.needsDate).toBe(false)
  expect(turnip?.growthDays).toBe(4)
  expect(turnip?.harvest).toEqual({ season: 'spring', day: 24, years: 0 })
  expect(cauliflower?.growthDays).toBe(10)
  expect(cauliflower?.harvest).toEqual({ season: 'summer', day: 2, years: 0 })
  expect(serialized).not.toContain('lucro')
  expect(serialized).not.toContain('profit')
})

test('o calendário publicado lista os níveis F a B da Classificação da Cidade', async () => {
  await startSeed()

  expect(getCalendarForm('pt-BR')?.townRanks.map((rank) => rank.id)).toEqual(['F', 'E', 'D', 'C', 'B'])
})

test('data, rank e desbloqueios permanecem depois de gravar', async () => {
  const storage = await startSeed()
  expect(
    setCalendar({ ...validCalendar, greenhouseUnlocked: true, oceanFarmUnlocked: true }, 'pt-BR').ok,
  ).toBe(true)

  const restored = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })

  expect(restored.ok).toBe(true)
  if (!restored.ok) {
    return
  }
  expect(restored.personalState.day).toBe(20)
  expect(restored.personalState.season).toBe('spring')
  expect(restored.personalState.townRank).toBe('F')
  expect(restored.personalState.greenhouseUnlocked).toBe(true)
  expect(restored.personalState.oceanFarmUnlocked).toBe(true)
})
