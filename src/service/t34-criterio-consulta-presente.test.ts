import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { giftSaveReadingNotice } from '../config/gift.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import type { CatalogDocument, GameTerm } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { getNpcGifts, giftPreferencesForItem } from './gift-consult.ts'
import { applyGiftScope } from './gift-scope.ts'
import { getItem } from './get-item.ts'
import { serializePlayerStateExport, parseImportedPlayerState } from './personal-file.ts'
import { withDefaultGiftFields } from './gift-scope.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

function personalState(overrides: Partial<PlayerState> = {}): PlayerState {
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

function miniCatalog(overrides: Partial<CatalogDocument> = {}): CatalogDocument {
  const terms: GameTerm[] = [
    {
      id: 'ben',
      kind: 'npc',
      nameEn: 'Ben',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-ben',
    },
    {
      id: 'banana',
      kind: 'item',
      nameEn: 'Banana',
      namePtBr: 'Banana',
      ptBrStatus: 'confirmed',
      sourceId: 'wiki-banana',
    },
    {
      id: 'gift-grade-love',
      kind: 'gift-grade',
      nameEn: 'Love',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-gift-grade-love',
    },
    {
      id: 'gift-grade-like',
      kind: 'gift-grade',
      nameEn: 'Like',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-gift-grade-like',
    },
    {
      id: 'gift-grade-neutral',
      kind: 'gift-grade',
      nameEn: 'Neutral',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-gift-grade-neutral',
    },
  ]

  return {
    manifest: { catalogVersion: 'fixture', generatedAt: '2026-12-28' },
    sources: [],
    terms,
    items: [
      {
        id: 'banana',
        termId: 'banana',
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
    npcs: [{ id: 'ben', termId: 'ben' }],
    giftPreferences: [
      { npcId: 'ben', itemId: 'banana', grade: 'love', sourceId: 'wiki-banana' },
      { npcId: 'ben', itemId: 'ghost-item', grade: 'like', sourceId: 'wiki-banana' },
    ],
    artisanUses: [],
    templeOfferings: [],
    offeringRequirements: [],
    ...overrides,
  }
}

test('RF-PM-06a.1 feliz: a ficha publica NPC e grau nomeados para o item', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  const banana = getItem({
    catalog: loaded.catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }

  const ben = banana.item.giftPreferences.find((row) => row.npcId === 'ben' && row.grade === 'love')
  expect(ben).toBeTruthy()
  expect(ben?.npcName.text).toBe('Ben')
  expect(ben?.gradeName.text).toBe('Love')
  expect(banana.item.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.11 e CA-PM-06a.8: grau neutro e item fora do catálogo não entram na consulta', () => {
  const catalog = miniCatalog()
  const sheet = getItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  expect(sheet.item.giftPreferences).toHaveLength(1)
  expect(sheet.item.giftPreferences[0]?.grade).toBe('love')

  const npcList = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(npcList.ok).toBe(true)
  if (!npcList.ok) {
    return
  }
  expect(npcList.gifts.groups).toHaveLength(1)
  expect(npcList.gifts.groups[0]?.grade).toBe('love')
  expect(npcList.gifts.groups[0]?.items.every((row) => row.itemId === 'banana')).toBe(true)
})

test('RF-PM-06a.9 limite: nome sem pt-BR confirmado mostra inglês na ficha e na lista do NPC', () => {
  const catalog = miniCatalog()
  const sheet = getItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }

  const ben = sheet.item.giftPreferences[0]
  expect(ben?.npcName.text).toBe('Ben')
  expect(ben?.npcName.ptBrConfirmed).toBe(false)
  expect(ben?.gradeName.text).toBe('Love')
})

test('CA-PM-06a.5 e RF-PM-06a.8: a lista do NPC omite grupo vazio e marca estoque', () => {
  const catalog = miniCatalog()
  const inStock = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState({ inventory: { banana: 2 } }),
  })
  const outOfStock = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState({ inventory: {} }),
  })

  expect(inStock.ok && outOfStock.ok).toBe(true)
  if (!inStock.ok || !outOfStock.ok) {
    return
  }

  const stocked = inStock.gifts.groups[0]?.items[0]
  const faded = outOfStock.gifts.groups[0]?.items[0]
  expect(stocked?.stockAppearance).toBe('in-stock')
  expect(stocked?.quantity).toBe(2)
  expect(faded?.stockAppearance).toBe('out-of-stock')
  expect(faded?.quantity).toBe(0)
})

test('CA-PM-06a.10 e RF-PM-06a.19: o padrão é wiki, persiste na exportação e importação de schema 2', () => {
  const base = personalState({ giftScope: 'wiki' })
  expect(base.giftScope).toBe('wiki')

  const exported = serializePlayerStateExport(base)
  const parsed = JSON.parse(exported) as Record<string, unknown>
  expect(parsed.giftScope).toBe('wiki')
  expect(parsed.knownGiftFacts).toEqual([])

  const imported = parseImportedPlayerState(exported)
  expect(imported.ok).toBe(true)
  if (!imported.ok) {
    return
  }
  expect(imported.document.giftScope).toBe('wiki')
})

test('schema 2 antigo sem giftScope importa com todos os presentes da wiki', () => {
  const legacy = {
    schemaVersion: 2,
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
  }

  const imported = parseImportedPlayerState(JSON.stringify(legacy))
  expect(imported.ok).toBe(true)
  if (!imported.ok) {
    return
  }
  expect(imported.document.giftScope).toBe('wiki')
  expect(imported.document.knownGiftFacts).toEqual([])
})

test('CA-PM-06a.11 e RF-PM-06a.16: opção wiki mostra o fato; opção save omitiria fato desconhecido', () => {
  const catalog = miniCatalog()
  const wiki = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState({ giftScope: 'wiki' }),
  })
  expect(wiki.preferences).toHaveLength(1)

  const saveKnown = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState({ giftScope: 'save-known', knownGiftFacts: [] }),
  })
  expect(saveKnown.preferences).toEqual([])
  expect(saveKnown.giftSaveReadingNotice?.message).toBe(giftSaveReadingNotice('pt-BR'))
})

test('CA-PM-06a.12 e RF-PM-06a.18: só conhecidos nesta release devolve o pedido de leitura aprovado', () => {
  const catalog = miniCatalog()
  const npc = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'en',
    personalState: personalState({ giftScope: 'save-known', language: 'en' }),
  })
  expect(npc.ok).toBe(true)
  if (!npc.ok) {
    return
  }
  expect(npc.gifts.groups).toEqual([])
  expect(npc.gifts.giftSaveReadingNotice?.message).toBe(giftSaveReadingNotice('en'))
})

test('RF-PM-06a.19: limpar escopo inválido e gravar escolha válida', () => {
  const invalid = applyGiftScope(personalState(), 'invalido')
  expect(invalid.ok).toBe(false)

  const valid = applyGiftScope(personalState(), 'save-known')
  expect(valid.ok).toBe(true)
  if (!valid.ok) {
    return
  }
  expect(valid.state.giftScope).toBe('save-known')
})

test('estado vazio inclui contrato mínimo de conhecimento', () => {
  expect(defaultGiftPersonalFields()).toEqual({ giftScope: 'wiki', knownGiftFacts: [] })
})