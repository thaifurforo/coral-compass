import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage, createQuotaExceededStorage } from '../repository/memory-storage.ts'
import type { GameTerm } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import {
  displayNameWarningVisible,
  resolveCatalogDisplayNames,
  resolveTermDisplayName,
  setLanguage,
} from './language.ts'
import { persistPersonalState } from './personal-state.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

const confirmedTurnip: GameTerm = {
  id: 'turnip',
  kind: 'item',
  nameEn: 'Turnip',
  namePtBr: 'Nabo-fixture',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const unconfirmedTurnip: GameTerm = {
  id: 'turnip',
  kind: 'item',
  nameEn: 'Turnip',
  namePtBr: null,
  ptBrStatus: 'unconfirmed',
  sourceId: 'wiki-turnip',
}

const gameShowsEnglishBanana: GameTerm = {
  id: 'banana',
  kind: 'item',
  nameEn: 'Banana',
  namePtBr: 'Banana',
  ptBrStatus: 'game-shows-english',
  sourceId: 'game-text-fixture',
}

const savedState: PlayerState = {
  schemaVersion: PERSONAL_SCHEMA_VERSION,
  language: 'pt-BR',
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

test('trocar o idioma grava a escolha e não muda os ids gravados', () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState, { personalStorage: storage })).toEqual({ ok: true })

  const switched = setLanguage(savedState, { language: 'en' }, { personalStorage: storage })

  expect(switched.language).toBe('en')
  expect(switched.personalState.language).toBe('en')
  expect(switched.personalState.inventory).toEqual({ turnip: 3 })
  expect(switched.personalState.ownedUtensils).toEqual(['pot'])
  expect(switched.personalState.museumMarks).toEqual({ turnip: true })
  expect(switched.personalState.offeringMarks).toEqual({ 'spring-offering': false })
  expect(switched.personalState.preferences).toEqual({ turnip: 'sell' })
  expect(switched.personalState.day).toBe(8)
  expect(switched.personalState.season).toBe('summer')
  expect(switched.persistenceError).toBeNull()
})

test('depois de reabrir, o idioma escolhido permanece', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState, { personalStorage: storage })).toEqual({ ok: true })

  expect(setLanguage(savedState, { language: 'en' }, { personalStorage: storage }).persistenceError).toBeNull()

  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.language).toBe('en')
  expect(result.personalState.language).toBe('en')
  expect(result.personalState.inventory).toEqual({ turnip: 3 })
  expect(result.personalState.ownedUtensils).toEqual(['pot'])
})

test('quota estourada ao gravar o idioma devolve erro e o catálogo permanece consultável', async () => {
  const switched = setLanguage(savedState, { language: 'en' }, { personalStorage: createQuotaExceededStorage() })

  expect(switched.language).toBe('en')
  expect(switched.persistenceError?.code).toBe('quota-exceeded')

  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createQuotaExceededStorage(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }
  expect(result.catalogVersion).toBe('mvp-0.8.4')
})

test('em pt-BR, nome confirmado resolve para o texto do jogo', () => {
  const resolved = resolveTermDisplayName(confirmedTurnip, 'pt-BR')

  expect(resolved.text).toBe('Nabo-fixture')
  expect(resolved.language).toBe('pt-BR')
  expect(resolved.ptBrConfirmed).toBe(true)
  expect(displayNameWarningVisible(resolved)).toBe(false)
})

test('em inglês, o nome confirmado resolve para o nome original', () => {
  const resolved = resolveTermDisplayName(confirmedTurnip, 'en')

  expect(resolved.text).toBe('Turnip')
  expect(resolved.language).toBe('en')
  expect(displayNameWarningVisible(resolved)).toBe(false)
})

test('nome não confirmado continua em inglês nos dois idiomas de tela', () => {
  const inPortuguese = resolveTermDisplayName(unconfirmedTurnip, 'pt-BR')
  const inEnglish = resolveTermDisplayName(unconfirmedTurnip, 'en')

  expect(inPortuguese.text).toBe('Turnip')
  expect(inEnglish.text).toBe('Turnip')
})

test('o aviso de pt-BR não confirmado só aparece quando o idioma pedido é pt-BR', () => {
  const inPortuguese = resolveTermDisplayName(unconfirmedTurnip, 'pt-BR')
  const inEnglish = resolveTermDisplayName(unconfirmedTurnip, 'en')

  expect(displayNameWarningVisible(inPortuguese)).toBe(true)
  expect(displayNameWarningVisible(inEnglish)).toBe(false)
})

test('game-shows-english em pt-BR mostra o nome do jogo e não exibe o aviso', () => {
  const inPortuguese = resolveTermDisplayName(gameShowsEnglishBanana, 'pt-BR')
  const inEnglish = resolveTermDisplayName(gameShowsEnglishBanana, 'en')

  expect(inPortuguese.text).toBe('Banana')
  expect(inPortuguese.ptBrConfirmed).toBe(true)
  expect(displayNameWarningVisible(inPortuguese)).toBe(false)
  expect(inEnglish.text).toBe('Banana')
  expect(displayNameWarningVisible(inEnglish)).toBe(false)
})

test('o catálogo resolve cada termo pelo id, sem trocar o id ao mudar o idioma', () => {
  const terms = [confirmedTurnip, { ...unconfirmedTurnip, id: 'cauliflower', nameEn: 'Cauliflower' }]
  const inPortuguese = resolveCatalogDisplayNames(terms, 'pt-BR')
  const inEnglish = resolveCatalogDisplayNames(terms, 'en')

  expect(Object.keys(inPortuguese)).toEqual(['turnip', 'cauliflower'])
  expect(Object.keys(inEnglish)).toEqual(['turnip', 'cauliflower'])
  expect(inPortuguese.turnip?.text).toBe('Nabo-fixture')
  expect(inEnglish.turnip?.text).toBe('Turnip')
  expect(inPortuguese.cauliflower?.text).toBe('Cauliflower')
})

test('startApp devolve os termos do catálogo para resolver o nome no idioma atual', async () => {
  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  const turnip = result.terms.find((term) => term.id === 'turnip')
  expect(turnip).toBeDefined()
  if (!turnip) {
    return
  }

  const inPortuguese = resolveTermDisplayName(turnip, 'pt-BR')
  const inEnglish = resolveTermDisplayName(turnip, 'en')
  expect(inPortuguese.text).toBe('Nabo')
  expect(inEnglish.text).toBe('Turnip')
  expect(displayNameWarningVisible(inPortuguese)).toBe(false)
  expect(displayNameWarningVisible(inEnglish)).toBe(false)
})
