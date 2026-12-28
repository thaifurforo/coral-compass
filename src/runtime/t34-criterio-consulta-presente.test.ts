import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { giftSaveReadingNotice } from '../config/gift.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { getItem } from './get-item.ts'
import { getGiftScope, setGiftScope } from './gift-settings.ts'
import { getNpcGifts } from './get-npc-gifts.ts'
import { exportPlayerState, persistPersonalState, startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

function savedState(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: { banana: 1 },
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...defaultGiftPersonalFields(),
    ...overrides,
  }
}

test('Runtime devolve ficha e lista do NPC com preferências no idioma', async () => {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(savedState(), { personalStorage: storage })).toEqual({ ok: true })

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(true)

  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups[0]?.items[0]?.stockAppearance).toBe('in-stock')
})

test('escolha de presentes persiste, exporta e o modo save-known devolve pedido de leitura', async () => {
  const storage = createMemoryPersonalStorage()
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  expect(getGiftScope(started)).toBe('wiki')

  const changed = setGiftScope('save-known', { started, personalStorage: storage })
  expect(changed.ok).toBe(true)
  if (!changed.ok) {
    return
  }
  expect(changed.giftScope).toBe('save-known')

  const exported = exportPlayerState({ personalStorage: storage })
  expect(exported.ok).toBe(true)
  if (!exported.ok) {
    return
  }
  const payload = JSON.parse(exported.file.contents) as Record<string, unknown>
  expect(payload.giftScope).toBe('save-known')

  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.giftSaveReadingNotice?.message).toBe(giftSaveReadingNotice('pt-BR'))
})