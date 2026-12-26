import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION, PERSONAL_STORAGE_KEY } from '../config/app.ts'
import type { PlayerState } from '../types/player-state.ts'
import { createMemoryPersonalStorage, createQuotaExceededStorage } from './memory-storage.ts'
import { createPersonalStateRepository } from './player-state-store.ts'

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
  museumMarks: { turnip: true },
  offeringMarks: { 'spring-offering': true },
  preferences: { turnip: 'keep' },
}

test('grava o estado, recria o repositório e lê o mesmo documento', () => {
  const storage = createMemoryPersonalStorage()
  const writer = createPersonalStateRepository(storage)

  expect(writer.write(savedState)).toEqual({ ok: true })

  const reader = createPersonalStateRepository(storage)
  const restored = reader.read()

  expect(restored.ok).toBe(true)
  if (!restored.ok) {
    return
  }
  expect(restored.document).toEqual(savedState)
  expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBe(JSON.stringify(savedState))
})

test('sem estado salvo devolve documento nulo', () => {
  const repository = createPersonalStateRepository(createMemoryPersonalStorage())
  const restored = repository.read()

  expect(restored).toEqual({ ok: true, document: null })
})

test('quota estourada devolve erro explícito e preserva o documento anterior', () => {
  const storage = createMemoryPersonalStorage({
    [PERSONAL_STORAGE_KEY]: JSON.stringify(savedState),
  })
  const previous = storage.getItem(PERSONAL_STORAGE_KEY)
  const quotaStorage = {
    getItem: storage.getItem,
    setItem() {
      const error = new Error('QuotaExceededError')
      error.name = 'QuotaExceededError'
      throw error
    },
  }
  const repository = createPersonalStateRepository(quotaStorage)
  const written = repository.write({ ...savedState, language: 'pt-BR' })

  expect(written.ok).toBe(false)
  if (written.ok) {
    return
  }
  expect(written.error.code).toBe('quota-exceeded')
  expect(written.error.message.length).toBeGreaterThan(0)
  expect(storage.getItem(PERSONAL_STORAGE_KEY)).toBe(previous)
})

test('gravação com quota estourada no stub dedicado devolve erro explícito', () => {
  const repository = createPersonalStateRepository(createQuotaExceededStorage())
  const written = repository.write(savedState)

  expect(written.ok).toBe(false)
  if (written.ok) {
    return
  }
  expect(written.error.code).toBe('quota-exceeded')
})
