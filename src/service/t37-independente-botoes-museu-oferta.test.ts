import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { getItem } from './get-item.ts'
import {
  applyMuseumDonated,
  applyOfferingCompleted,
  INVALID_MARK_MESSAGE,
  NOT_DONATABLE_MESSAGE,
  UNKNOWN_ITEM_MESSAGE,
  UNKNOWN_OFFERING_MESSAGE,
} from './personal-marks.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')
const CATFISH = 'catfish'
const CATFISH_OFFERING = 'fresh-water-fish'

function emptyState(overrides: Partial<PlayerState> = {}): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: {},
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

async function seedCatalog(): Promise<CatalogDocument> {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    throw new Error('semente indisponível')
  }
  return loaded.catalog
}

function sheetOf(
  catalog: CatalogDocument,
  itemId: string,
  state: PlayerState,
  language: 'pt-BR' | 'en' = 'pt-BR',
) {
  const result = getItem({ catalog, itemId, language, personalState: state })
  expect(result.ok).toBe(true)
  if (!result.ok) {
    throw new Error(`ficha ausente: ${itemId}`)
  }
  return result.item
}

test('RF-PM-13.1 e CA-PM-13.1 feliz: bagre doável ainda pendente no museu', async () => {
  const catalog = await seedCatalog()
  const item = sheetOf(catalog, CATFISH, emptyState())
  expect(item.displayName.text).toBe('Bagre')
  expect(item.museum.donatable).toBe(true)
  expect(item.museum.donated).toBe(false)
})

test('RF-PM-13.1 falha: item que não pode ser doado não vira pendente de museu', async () => {
  const catalog = await seedCatalog()
  const item = sheetOf(catalog, 'cauliflower', emptyState())
  expect(item.museum.donatable).toBe(false)
  expect(item.museum.donated).toBe(false)
  const marked = applyMuseumDonated(catalog, emptyState(), 'cauliflower', true)
  expect(marked).toEqual({ ok: false, error: { message: NOT_DONATABLE_MESSAGE } })
})

test('RF-PM-13.1 limite: o Service devolve o estado; não escolhe ícone nem cor', async () => {
  const catalog = await seedCatalog()
  const item = sheetOf(catalog, CATFISH, emptyState())
  expect(item).not.toHaveProperty('iconKind')
  expect(JSON.stringify(item.museum)).not.toMatch(/check|verde|vermelho|pending|completed/i)
})

test('RF-PM-13.2 e CA-PM-13.2 feliz: o mesmo controle de museu alterna pendente e concluído', async () => {
  const catalog = await seedCatalog()
  const marked = applyMuseumDonated(catalog, emptyState(), CATFISH, true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  expect(sheetOf(catalog, CATFISH, marked.state).museum.donated).toBe(true)

  const unmarked = applyMuseumDonated(catalog, marked.state, CATFISH, false)
  expect(unmarked.ok).toBe(true)
  if (!unmarked.ok) {
    return
  }
  expect(sheetOf(catalog, CATFISH, unmarked.state).museum.donated).toBe(false)
  expect(unmarked.state.museumMarks[CATFISH]).toBeUndefined()
})

test('RF-PM-13.2 falha: marcação de museu que não é booleana é recusada', async () => {
  const catalog = await seedCatalog()
  const state = emptyState()
  const rejected = applyMuseumDonated(catalog, state, CATFISH, 'sim')
  expect(rejected).toEqual({ ok: false, error: { message: INVALID_MARK_MESSAGE } })
  expect(state.museumMarks).toEqual({})
})

test('RF-PM-13.2 limite: item fora do catálogo não grava doação', async () => {
  const catalog = await seedCatalog()
  const rejected = applyMuseumDonated(catalog, emptyState(), 'item-fantasma', true)
  expect(rejected).toEqual({ ok: false, error: { message: UNKNOWN_ITEM_MESSAGE } })
})

test('CA-PM-13.3 feliz: oferta do bagre começa pendente', async () => {
  const catalog = await seedCatalog()
  const item = sheetOf(catalog, CATFISH, emptyState())
  expect(item.offerings.length).toBeGreaterThan(0)
  expect(item.offerings.some((row) => row.offeringId === CATFISH_OFFERING)).toBe(true)
  expect(item.offerings.every((row) => row.completed === false)).toBe(true)
})

test('CA-PM-13.3 falha: oferta inexistente não é marcada', async () => {
  const catalog = await seedCatalog()
  const rejected = applyOfferingCompleted(catalog, emptyState(), 'oferta-fantasma', true)
  expect(rejected).toEqual({ ok: false, error: { message: UNKNOWN_OFFERING_MESSAGE } })
})

test('CA-PM-13.4 feliz: o mesmo controle de oferta alterna pendente e concluído', async () => {
  const catalog = await seedCatalog()
  const marked = applyOfferingCompleted(catalog, emptyState(), CATFISH_OFFERING, true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  const completed = sheetOf(catalog, CATFISH, marked.state)
  expect(completed.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed).toBe(
    true,
  )

  const unmarked = applyOfferingCompleted(catalog, marked.state, CATFISH_OFFERING, false)
  expect(unmarked.ok).toBe(true)
  if (!unmarked.ok) {
    return
  }
  const pending = sheetOf(catalog, CATFISH, unmarked.state)
  expect(pending.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed).toBe(
    false,
  )
})

test('CA-PM-13.4 falha: marcação de oferta que não é booleana é recusada', async () => {
  const catalog = await seedCatalog()
  const rejected = applyOfferingCompleted(catalog, emptyState(), CATFISH_OFFERING, 1)
  expect(rejected).toEqual({ ok: false, error: { message: INVALID_MARK_MESSAGE } })
})

test('RF-PM-13.9 e CA-PM-13.8 feliz: marcar museu do bagre não conclui a oferta', async () => {
  const catalog = await seedCatalog()
  const marked = applyMuseumDonated(catalog, emptyState(), CATFISH, true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  const item = sheetOf(catalog, CATFISH, marked.state)
  expect(item.museum.donated).toBe(true)
  expect(item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed).toBe(false)
  expect(marked.state.offeringMarks).toEqual({})
})

test('RF-PM-13.9 e CA-PM-13.8 falha: marcar oferta do bagre não marca o museu', async () => {
  const catalog = await seedCatalog()
  const marked = applyOfferingCompleted(catalog, emptyState(), CATFISH_OFFERING, true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }
  const item = sheetOf(catalog, CATFISH, marked.state)
  expect(item.museum.donated).toBe(false)
  expect(item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed).toBe(true)
  expect(marked.state.museumMarks).toEqual({})
})

test('CA-PM-13.8 limite: museu e oferta do mesmo bagre podem ficar os dois concluídos', async () => {
  const catalog = await seedCatalog()
  const museum = applyMuseumDonated(catalog, emptyState(), CATFISH, true)
  expect(museum.ok).toBe(true)
  if (!museum.ok) {
    return
  }
  const offering = applyOfferingCompleted(catalog, museum.state, CATFISH_OFFERING, true)
  expect(offering.ok).toBe(true)
  if (!offering.ok) {
    return
  }
  const item = sheetOf(catalog, CATFISH, offering.state)
  expect(item.museum.donated).toBe(true)
  expect(item.offerings.find((row) => row.offeringId === CATFISH_OFFERING)?.completed).toBe(true)
})

test('CA-PM-13.9 feliz: o botão de museu só existe para item doável', async () => {
  const catalog = await seedCatalog()
  const bagre = sheetOf(catalog, CATFISH, emptyState())
  const nabo = sheetOf(catalog, 'turnip', emptyState())
  expect(bagre.museum.donatable).toBe(true)
  expect(nabo.museum.donatable).toBe(false)
})

test('CA-PM-13.9 falha: o botão de oferta não aparece em item sem oferta', async () => {
  const catalog = await seedCatalog()
  const camarao = sheetOf(catalog, 'shrimp', emptyState())
  expect(camarao.museum.donatable).toBe(true)
  expect(camarao.offerings).toEqual([])
})

test('CA-PM-13.9 limite: nabo tem oferta e não tem museu; bagre tem os dois', async () => {
  const catalog = await seedCatalog()
  const nabo = sheetOf(catalog, 'turnip', emptyState())
  const bagre = sheetOf(catalog, CATFISH, emptyState())
  expect(nabo.museum.donatable).toBe(false)
  expect(nabo.offerings.length).toBeGreaterThan(0)
  expect(bagre.museum.donatable).toBe(true)
  expect(bagre.offerings.length).toBeGreaterThan(0)
})
