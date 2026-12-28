import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { withDefaultGiftFields } from './gift-scope.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogDocument, GameTerm } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { getItem } from './get-item.ts'
import {
  applyMuseumDonated,
  applyOfferingCompleted,
  applyPreference,
} from './personal-marks.ts'
import { searchItems } from './search-items.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

function term(id: string, kind: string, nameEn: string): GameTerm {
  return {
    id,
    kind,
    nameEn,
    namePtBr: null,
    ptBrStatus: 'unconfirmed',
    sourceId: `wiki-${id}`,
  }
}

function catalogFixture(overrides?: Partial<CatalogDocument>): CatalogDocument {
  return {
    manifest: { catalogVersion: 'seed-0.1.1', generatedAt: '2026-12-26' },
    sources: [],
    terms: [
      term('turnip', 'item', 'Turnip'),
      term('shrimp', 'item', 'Shrimp'),
      term('cauliflower', 'item', 'Cauliflower'),
      term('spring-sesajen', 'offering', 'Spring Sesajen'),
      term('crop-altar', 'altar', 'Crop altar'),
      term('quality-osmium', 'quality', 'Osmium'),
      term('quality-basic', 'quality', 'Basic'),
      term('quality-bronze', 'quality', 'Bronze'),
      term('quality-silver', 'quality', 'Silver'),
      term('quality-gold', 'quality', 'Gold'),
    ],
    items: [
      { id: 'turnip', termId: 'turnip', sellable: true, hasQuality: true, museumDonatable: false },
      { id: 'shrimp', termId: 'shrimp', sellable: true, hasQuality: true, museumDonatable: true },
      {
        id: 'cauliflower',
        termId: 'cauliflower',
        sellable: true,
        hasQuality: true,
        museumDonatable: false,
      },
    ],
    utensils: [],
    machines: [],
    masteries: [],
    icons: [],
    itemPrices: [],
    plantingFacts: [],
    recipes: [],
    recipeIngredients: [],
    ingredientGroups: [],
    ingredientGroupMembers: [],
    itemTypes: [],
    itemTypeMembers: [],
    artisanUses: [],
    templeOfferings: [
      { id: 'spring-sesajen', termId: 'spring-sesajen', altarTermId: 'crop-altar' },
    ],
    offeringRequirements: [
      {
        offeringId: 'spring-sesajen',
        itemId: 'turnip',
        quantity: 1,
        requiredQuality: null,
      },
    ],
    ...overrides,
  }
}

function emptyState(overrides: Partial<PlayerState> = {}): PlayerState {
  return withDefaultGiftFields({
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
    ...overrides,
  })
}

async function seedCatalog(): Promise<CatalogDocument> {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    throw new Error('semente indisponível')
  }
  return loaded.catalog
}

test('CA-17: item doável mostra que pode ser doado e ainda não foi', () => {
  const result = getItem({
    catalog: catalogFixture(),
    itemId: 'shrimp',
    language: 'en',
    personalState: emptyState(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.museum).toEqual({ donatable: true, donated: false })
})

test('CA-18: item não doável mostra que não pode ser doado', () => {
  const result = getItem({
    catalog: catalogFixture(),
    itemId: 'turnip',
    language: 'en',
    personalState: emptyState(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.museum).toEqual({ donatable: false, donated: false })
})

test('CA-19 e CA-20: marca e desmarca doação de item doável', () => {
  const marked = applyMuseumDonated(catalogFixture(), emptyState(), 'shrimp', true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }

  const donated = getItem({
    catalog: catalogFixture(),
    itemId: 'shrimp',
    language: 'en',
    personalState: marked.state,
  })
  expect(donated.ok && donated.item.museum.donated).toBe(true)

  const unmarked = applyMuseumDonated(catalogFixture(), marked.state, 'shrimp', false)
  expect(unmarked.ok).toBe(true)
  if (!unmarked.ok) {
    return
  }

  const pending = getItem({
    catalog: catalogFixture(),
    itemId: 'shrimp',
    language: 'en',
    personalState: unmarked.state,
  })
  expect(pending.ok && pending.item.museum.donated).toBe(false)
})

test('item não doável recusa a marcação de museu', () => {
  const result = applyMuseumDonated(catalogFixture(), emptyState(), 'turnip', true)

  expect(result.ok).toBe(false)
  if (result.ok) {
    return
  }

  expect(result.error.message.length).toBeGreaterThan(0)
})

test('CA-22: a busca mostra se o item doável já foi doado', () => {
  const marked = applyMuseumDonated(catalogFixture(), emptyState(), 'shrimp', true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }

  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Shrimp',
    language: 'en',
    personalState: marked.state,
  })

  expect(result.hits[0]?.museum).toEqual({ donated: true })
})

test('CA-23: a ficha lista oferta, altar, nome e quantidade', () => {
  const result = getItem({
    catalog: catalogFixture(),
    itemId: 'turnip',
    language: 'en',
    personalState: emptyState(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.offerings).toHaveLength(1)
  expect(result.item.offerings[0]?.offeringId).toBe('spring-sesajen')
  expect(result.item.offerings[0]?.offeringName.text).toBe('Spring Sesajen')
  expect(result.item.offerings[0]?.altarName.text).toBe('Crop altar')
  expect(result.item.offerings[0]?.quantity).toBe(1)
  expect(result.item.offerings[0]?.requiredQualityName).toBeNull()
  expect(result.item.offerings[0]?.completed).toBe(false)
})

test('CA-23: altar e oferta seguem o idioma quando o texto do jogo está confirmado', () => {
  const catalog = catalogFixture({
    terms: catalogFixture().terms.map((entry) => {
      if (entry.id === 'spring-sesajen') {
        return { ...entry, namePtBr: 'Sesajen-fixture', ptBrStatus: 'confirmed' }
      }
      if (entry.id === 'crop-altar') {
        return { ...entry, namePtBr: 'Altar-fixture', ptBrStatus: 'confirmed' }
      }
      return entry
    }),
  })

  const result = getItem({
    catalog,
    itemId: 'turnip',
    language: 'pt-BR',
    personalState: emptyState(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.offerings[0]?.offeringName.text).toBe('Sesajen-fixture')
  expect(result.item.offerings[0]?.altarName.text).toBe('Altar-fixture')
})

test('CA-24: oferta com qualidade exigida mostra o nome da qualidade', () => {
  const catalog = catalogFixture({
    offeringRequirements: [
      {
        offeringId: 'spring-sesajen',
        itemId: 'turnip',
        quantity: 1,
        requiredQuality: 'osmium',
      },
    ],
  })

  const result = getItem({
    catalog,
    itemId: 'turnip',
    language: 'en',
    personalState: emptyState(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.offerings[0]?.requiredQualityName?.text).toBe('Osmium')
})

test('CA-25: item sem oferta informa essa condição', () => {
  const result = getItem({
    catalog: catalogFixture(),
    itemId: 'shrimp',
    language: 'en',
    personalState: emptyState(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.offerings).toEqual([])
})

test('CA-26 e CA-27: marca e desmarca a oferta', () => {
  const marked = applyOfferingCompleted(catalogFixture(), emptyState(), 'spring-sesajen', true)
  expect(marked.ok).toBe(true)
  if (!marked.ok) {
    return
  }

  const completed = getItem({
    catalog: catalogFixture(),
    itemId: 'turnip',
    language: 'en',
    personalState: marked.state,
  })
  expect(completed.ok && completed.item.offerings[0]?.completed).toBe(true)

  const unmarked = applyOfferingCompleted(catalogFixture(), marked.state, 'spring-sesajen', false)
  expect(unmarked.ok).toBe(true)
  if (!unmarked.ok) {
    return
  }

  const pending = getItem({
    catalog: catalogFixture(),
    itemId: 'turnip',
    language: 'en',
    personalState: unmarked.state,
  })
  expect(pending.ok && pending.item.offerings[0]?.completed).toBe(false)
})

test('CA-29: marcar oferta não marca museu, e marcar museu não conclui oferta', () => {
  const catalog = catalogFixture({
    items: catalogFixture().items.map((item) =>
      item.id === 'shrimp' ? { ...item, museumDonatable: true } : item,
    ),
    offeringRequirements: [
      {
        offeringId: 'spring-sesajen',
        itemId: 'shrimp',
        quantity: 1,
        requiredQuality: null,
      },
    ],
  })

  const offeringMarked = applyOfferingCompleted(catalog, emptyState(), 'spring-sesajen', true)
  expect(offeringMarked.ok).toBe(true)
  if (!offeringMarked.ok) {
    return
  }

  const afterOffering = getItem({
    catalog,
    itemId: 'shrimp',
    language: 'en',
    personalState: offeringMarked.state,
  })
  expect(afterOffering.ok).toBe(true)
  if (!afterOffering.ok) {
    return
  }
  expect(afterOffering.item.museum.donated).toBe(false)
  expect(afterOffering.item.offerings[0]?.completed).toBe(true)

  const museumMarked = applyMuseumDonated(catalog, emptyState(), 'shrimp', true)
  expect(museumMarked.ok).toBe(true)
  if (!museumMarked.ok) {
    return
  }

  const afterMuseum = getItem({
    catalog,
    itemId: 'shrimp',
    language: 'en',
    personalState: museumMarked.state,
  })
  expect(afterMuseum.ok).toBe(true)
  if (!afterMuseum.ok) {
    return
  }
  expect(afterMuseum.item.museum.donated).toBe(true)
  expect(afterMuseum.item.offerings[0]?.completed).toBe(false)
})

test('CA-30, CA-31 e CA-32: escolhe, altera e mostra a preferência na ficha', () => {
  const sold = applyPreference(catalogFixture(), emptyState(), 'turnip', 'sell')
  expect(sold.ok).toBe(true)
  if (!sold.ok) {
    return
  }

  const first = getItem({
    catalog: catalogFixture(),
    itemId: 'turnip',
    language: 'en',
    personalState: sold.state,
  })
  expect(first.ok && first.item.preference).toBe('sell')

  const kept = applyPreference(catalogFixture(), sold.state, 'turnip', 'keep')
  expect(kept.ok).toBe(true)
  if (!kept.ok) {
    return
  }

  const second = getItem({
    catalog: catalogFixture(),
    itemId: 'turnip',
    language: 'en',
    personalState: kept.state,
  })
  expect(second.ok && second.item.preference).toBe('keep')

  const cleared = applyPreference(catalogFixture(), kept.state, 'turnip', null)
  expect(cleared.ok).toBe(true)
  if (!cleared.ok) {
    return
  }

  const third = getItem({
    catalog: catalogFixture(),
    itemId: 'turnip',
    language: 'en',
    personalState: cleared.state,
  })
  expect(third.ok && third.item.preference).toBeNull()
})

test('CA-33: a busca mostra a preferência quando ela não está vazia', () => {
  const sold = applyPreference(catalogFixture(), emptyState(), 'turnip', 'sell')
  expect(sold.ok).toBe(true)
  if (!sold.ok) {
    return
  }

  const result = searchItems({
    catalog: catalogFixture(),
    query: 'Turnip',
    language: 'pt-BR',
    personalState: sold.state,
  })

  expect(result.hits[0]?.preference).toBe('sell')
})

test('preferência inválida é recusada e o estado anterior permanece', () => {
  const sold = applyPreference(catalogFixture(), emptyState(), 'turnip', 'sell')
  expect(sold.ok).toBe(true)
  if (!sold.ok) {
    return
  }

  const rejected = applyPreference(catalogFixture(), sold.state, 'turnip', 'guardar')
  expect(rejected.ok).toBe(false)
  expect(sold.state.preferences.turnip).toBe('sell')
})

test('a ficha de Turnip do semente fica fora do museu e entra em Spring Sesajen', async () => {
  const catalog = await seedCatalog()
  const result = getItem({
    catalog,
    itemId: 'turnip',
    language: 'pt-BR',
    personalState: emptyState(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.museum).toEqual({ donatable: false, donated: false })
  expect(result.item.offerings).toHaveLength(1)
  expect(result.item.offerings[0]?.offeringName.text).toBe('Sesajen de Primavera')
  expect(result.item.offerings[0]?.altarName.text).toBe('Altar de Plantações')
  expect(result.item.offerings[0]?.quantity).toBe(1)
})

test('Shrimp do semente é peixe doável e não entra em oferta', async () => {
  const catalog = await seedCatalog()
  const result = getItem({
    catalog,
    itemId: 'shrimp',
    language: 'en',
    personalState: emptyState(),
  })

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }

  expect(result.item.museum.donatable).toBe(true)
  expect(result.item.offerings).toEqual([])
})
