import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION, PERSONAL_STORAGE_KEY } from '../config/app.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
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
  ownedMachines: [],
  masteryLevels: emptyMasteryLevels(),
  museumMarks: { turnip: true },
  offeringMarks: { 'spring-offering': true },
  preferences: { turnip: 'keep' },
  giftScope: 'wiki',
  knownGiftFacts: [],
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

test('a leitura reúne os ids antigos de presente sem alterar chaves desconhecidas ou inválidas', () => {
  const knownGiftFacts = [
    'krakatoa:cockle:love',
    'king-krakatoa:cockle:love',
    'miranjani:archer:like',
    'npc-novo:item-novo:love',
    'krakatoa::love',
    'miranjani:archer:neutral',
    'krakatoa:cockle:love:extra',
  ]
  const storage = createMemoryPersonalStorage({
    [PERSONAL_STORAGE_KEY]: JSON.stringify({ ...savedState, knownGiftFacts }),
  })

  expect(createPersonalStateRepository(storage).read()).toEqual({
    ok: true,
    document: {
      ...savedState,
      knownGiftFacts: ['king-krakatoa:cockle:love', 'princess-miranjani:archer:like', ...knownGiftFacts.slice(3)],
    },
  })
})

test('a leitura só deduplica chaves de presente que receberam uma conversão de id', () => {
  const kept = ['charles:lily:hate', 'aaliyah:brussel-sprouts:hate', 'king-krakatoa:cockle:love']
  const current = 'yuri:lily:hate'
  const storage = createMemoryPersonalStorage({
    [PERSONAL_STORAGE_KEY]: JSON.stringify({
      ...savedState,
      knownGiftFacts: [...kept, current, ...kept, current, 'yuri:lily-flower:hate'],
    }),
  })
  expect(createPersonalStateRepository(storage).read()).toEqual({
    ok: true,
    document: { ...savedState, knownGiftFacts: [...kept, current, ...kept, current] },
  })
})

test('T-49: leitura do navegador descarta array de presentes com elemento inválido', () => {
  const storage = createMemoryPersonalStorage({
    [PERSONAL_STORAGE_KEY]: JSON.stringify({ ...savedState, knownGiftFacts: ['miranjani:archer:like', 1] }),
  })
  const result = createPersonalStateRepository(storage).read()
  expect(result.ok).toBe(true)
  if (!result.ok) return
  expect(result.document?.knownGiftFacts).toEqual([])
})

test('estado do schema 1 gravado no navegador é lido com máquinas vazias e Domínio não informado', () => {
  const schema1 = {
    schemaVersion: 1,
    language: savedState.language,
    day: savedState.day,
    season: savedState.season,
    year: savedState.year,
    townRank: savedState.townRank,
    greenhouseUnlocked: savedState.greenhouseUnlocked,
    oceanFarmUnlocked: savedState.oceanFarmUnlocked,
    inventory: savedState.inventory,
    ownedUtensils: savedState.ownedUtensils,
    museumMarks: savedState.museumMarks,
    offeringMarks: savedState.offeringMarks,
    preferences: savedState.preferences,
  }
  const storage = createMemoryPersonalStorage({
    [PERSONAL_STORAGE_KEY]: JSON.stringify(schema1),
  })
  const restored = createPersonalStateRepository(storage).read()

  expect(restored.ok).toBe(true)
  if (!restored.ok) {
    return
  }
  expect(restored.document?.schemaVersion).toBe(PERSONAL_SCHEMA_VERSION)
  expect(restored.document?.inventory).toEqual({ turnip: 4 })
  expect(restored.document?.ownedUtensils).toEqual(['pot'])
  expect(restored.document?.ownedMachines).toEqual([])
  expect(restored.document?.masteryLevels).toEqual(emptyMasteryLevels())
})

test('a leitura reúne itens antigos sem perder estoque, preferências ou marcações', () => {
  const state = {
    ...savedState,
    inventory: { lily: 2, 'lily-flower': 3, 'brussel-sprout': 4, 'item-novo': 5 },
    preferences: { 'lily-flower': 'sell', lily: 'keep', 'brussel-sprout': 'sell' },
    museumMarks: { lily: false, 'lily-flower': true, 'brussel-sprout': false },
    offeringMarks: { 'winter-sesajen': true },
    knownGiftFacts: ['charles:lily-flower:hate', 'charles:lily:hate', 'krakatoa:brussel-sprout:love', 'yuri:lily-flower:neutral'],
  }
  const storage = createMemoryPersonalStorage({ [PERSONAL_STORAGE_KEY]: JSON.stringify(state) })
  expect(createPersonalStateRepository(storage).read()).toEqual({
    ok: true,
    document: {
      ...state,
      inventory: { lily: 5, 'brussel-sprouts': 4, 'item-novo': 5 },
      preferences: { lily: 'keep', 'brussel-sprouts': 'sell' },
      museumMarks: { lily: true, 'brussel-sprouts': false },
      knownGiftFacts: ['charles:lily:hate', 'king-krakatoa:brussel-sprouts:love', 'yuri:lily-flower:neutral'],
    },
  })
})

test('a leitura aceita a soma até o maior inteiro seguro e recusa acima dele', () => {
  const storage = createMemoryPersonalStorage()
  const repository = createPersonalStateRepository(storage)
  const lily = Number.MAX_SAFE_INTEGER - 1
  for (const oldQuantity of [1, 2]) {
    storage.setItem(PERSONAL_STORAGE_KEY, JSON.stringify({
      ...savedState,
      inventory: { lily, 'lily-flower': oldQuantity },
    }))
    const result = repository.read()
    if (oldQuantity === 1) {
      expect(result).toMatchObject({ ok: true, document: { inventory: { lily: Number.MAX_SAFE_INTEGER } } })
    } else {
      expect(result).toMatchObject({ ok: false, error: { code: 'invalid-document' } })
    }
  }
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
