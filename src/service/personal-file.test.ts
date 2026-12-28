import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { INVALID_IMPORT_MESSAGE, parseImportedPlayerState, serializePlayerStateExport } from './personal-file.ts'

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

test('a exportação serializa schemaVersion, idioma, marcações e inventário sem catálogo', () => {
  const contents = serializePlayerStateExport(savedState)
  const parsed = JSON.parse(contents) as Record<string, unknown>

  expect(parsed.schemaVersion).toBe(PERSONAL_SCHEMA_VERSION)
  expect(parsed.language).toBe('en')
  expect(parsed.inventory).toEqual({ turnip: 4 })
  expect(parsed.museumMarks).toEqual({ turnip: true })
  expect(parsed.offeringMarks).toEqual({ 'spring-offering': true })
  expect(parsed.preferences).toEqual({ turnip: 'keep' })
  expect(parsed.ownedUtensils).toEqual(['pot'])
  expect(parsed.ownedMachines).toEqual([])
  expect(parsed.masteryLevels).toEqual(emptyMasteryLevels())
  expect(parsed.day).toBe(12)
  expect(parsed.season).toBe('spring')
  expect(parsed.year).toBe(2)
  expect(parsed.townRank).toBe('C')
  expect(parsed.greenhouseUnlocked).toBe(true)
  expect(parsed.oceanFarmUnlocked).toBe(true)
  expect(parsed).not.toHaveProperty('catalog')
  expect(parsed).not.toHaveProperty('icons')
  expect(parsed).not.toHaveProperty('items')
})

test('a importação aceita o documento exportado pelo próprio aplicativo', () => {
  const contents = serializePlayerStateExport(savedState)
  const imported = parseImportedPlayerState(contents)

  expect(imported.ok).toBe(true)
  if (!imported.ok) {
    return
  }
  expect(imported.document).toEqual(savedState)
})

test('arquivo sem schemaVersion é recusado', () => {
  const withoutVersion = {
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
  const imported = parseImportedPlayerState(JSON.stringify(withoutVersion))

  expect(imported.ok).toBe(false)
  if (imported.ok) {
    return
  }
  expect(imported.message).toBe(INVALID_IMPORT_MESSAGE)
  expect(imported.message).toBe('Arquivo inválido. O estado atual foi mantido.')
})

test('arquivo do schema 1 restaura o estado antigo e completa máquinas e Domínio', () => {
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
  const imported = parseImportedPlayerState(JSON.stringify(schema1))

  expect(imported.ok).toBe(true)
  if (!imported.ok) {
    return
  }
  expect(imported.document.schemaVersion).toBe(PERSONAL_SCHEMA_VERSION)
  expect(imported.document.inventory).toEqual({ turnip: 4 })
  expect(imported.document.ownedUtensils).toEqual(['pot'])
  expect(imported.document.museumMarks).toEqual({ turnip: true })
  expect(imported.document.ownedMachines).toEqual([])
  expect(imported.document.masteryLevels).toEqual(emptyMasteryLevels())
})

test('JSON que não é o estado pessoal é recusado', () => {
  const imported = parseImportedPlayerState('{"catalog":{"items":[]}}')

  expect(imported.ok).toBe(false)
  if (imported.ok) {
    return
  }
  expect(imported.message).toBe('Arquivo inválido. O estado atual foi mantido.')
})

test('texto que não é JSON é recusado', () => {
  const imported = parseImportedPlayerState('não é json')

  expect(imported.ok).toBe(false)
  if (imported.ok) {
    return
  }
  expect(imported.message).toBe('Arquivo inválido. O estado atual foi mantido.')
})
