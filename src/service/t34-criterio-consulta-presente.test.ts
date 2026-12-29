import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { GIFT_KNOWLEDGE_FROM_SAVE_ENABLED } from '../config/gift.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type {
  CatalogDocument,
  CatalogItem,
  GameTerm,
  GiftPreference,
  GiftPreferenceGrade,
} from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { resolveDisplayName } from './display-name.ts'
import { getItem } from './get-item.ts'
import {
  defaultGiftPersonalFields,
  getNpcGifts,
  giftPreferencesForItem,
  listGiftNpcs,
} from './gift-consult.ts'
import { applyGiftScope, withDefaultGiftFields } from './gift-scope.ts'
import { parseImportedPlayerState, serializePlayerStateExport } from './personal-file.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

const SAVE_NOTICE_PT =
  'Para ver só os presentes conhecidos, é preciso a leitura de save, que ainda não está nesta versão.'
const SAVE_NOTICE_EN =
  'To see only known gifts, save reading is required, and it is not in this version yet.'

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

function term(
  id: string,
  kind: GameTerm['kind'],
  nameEn: string,
  options?: { namePtBr?: string | null; ptBrStatus?: GameTerm['ptBrStatus'] },
): GameTerm {
  return {
    id,
    kind,
    nameEn,
    namePtBr: options?.namePtBr ?? null,
    ptBrStatus: options?.ptBrStatus ?? 'unconfirmed',
    sourceId: `t34-${id}`,
  }
}

function item(id: string, overrides?: Partial<CatalogItem>): CatalogItem {
  return {
    id,
    termId: id,
    sellable: true,
    hasQuality: true,
    museumDonatable: false,
    ...overrides,
  }
}

function preference(
  npcId: string,
  itemId: string,
  grade: GiftPreferenceGrade | 'neutral',
): GiftPreference {
  return {
    npcId,
    itemId,
    grade: grade as GiftPreferenceGrade,
    sourceId: 't34-wiki',
  }
}

function fixtureCatalog(overrides: Partial<CatalogDocument> = {}): CatalogDocument {
  return {
    manifest: { catalogVersion: 't34-fixture', generatedAt: '2026-12-28' },
    sources: [],
    terms: [
      term('ben', 'npc', 'Ben'),
      term('eva', 'npc', 'Eva', { namePtBr: 'Eva-jogo', ptBrStatus: 'confirmed' }),
      term('banana', 'item', 'Banana', { namePtBr: 'Banana', ptBrStatus: 'confirmed' }),
      term('turnip', 'item', 'Turnip', { namePtBr: 'Nabo', ptBrStatus: 'confirmed' }),
      term('hay', 'item', 'Hay'),
      term('gift-grade-love', 'gift-grade', 'Love'),
      term('gift-grade-like', 'gift-grade', 'Like'),
      term('gift-grade-dislike', 'gift-grade', 'Dislike'),
      term('gift-grade-hate', 'gift-grade', 'Hate'),
    ],
    items: [item('banana'), item('turnip'), item('hay')],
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
    npcs: [
      { id: 'ben', termId: 'ben' },
      { id: 'eva', termId: 'eva' },
    ],
    giftPreferences: [
      preference('ben', 'banana', 'love'),
      preference('ben', 'turnip', 'like'),
      preference('ben', 'ghost-item', 'hate'),
      preference('eva', 'turnip', 'dislike'),
    ],
    artisanUses: [],
    templeOfferings: [],
    offeringRequirements: [],
    ...overrides,
  }
}

async function publishedCatalog() {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    throw new Error('catálogo publicado não carregou')
  }
  return loaded.catalog
}

test('RF-PM-06a.1 e CA-PM-06a.1 feliz: a ficha devolve NPC e grau publicados da banana', async () => {
  const catalog = await publishedCatalog()
  const banana = getItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }

  const byGrade = (grade: GiftPreferenceGrade) =>
    banana.item.giftPreferences.filter((row) => row.grade === grade).map((row) => row.npcId).sort()

  expect(byGrade('love')).toEqual(['ben', 'princess-miranjani'])
  expect(byGrade('like')).toEqual([])
  expect(banana.item.giftUniversal?.grade).toBe('like')
  expect(byGrade('dislike')).toEqual(['leah', 'macy'])
  expect(byGrade('hate')).toEqual(['connor', 'nina', 'walter'])
  expect(banana.item.giftPreferences.every((row) => ['love', 'like', 'dislike', 'hate'].includes(row.grade))).toBe(
    true,
  )
  expect(banana.item.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.1 falha: item sem preferência publicada não inventa presente', async () => {
  const catalog = await publishedCatalog()
  const hay = getItem({
    catalog,
    itemId: 'hay',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(hay.ok).toBe(true)
  if (!hay.ok) {
    return
  }
  expect(hay.item.giftPreferences).toEqual([])
  expect(hay.item.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.1 limite: item ausente do catálogo não devolve ficha nem presente', async () => {
  const catalog = await publishedCatalog()
  const missing = getItem({
    catalog,
    itemId: 'item-que-nao-existe',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(missing.ok).toBe(false)
  expect(
    giftPreferencesForItem({
      catalog,
      itemId: 'item-que-nao-existe',
      language: 'pt-BR',
      personalState: personalState(),
    }).preferences,
  ).toEqual([])
})

test('RF-PM-06a.7 feliz: a lista do NPC devolve os itens nos graus publicados', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }

  expect(ben.gifts.npcId).toBe('ben')
  expect(ben.gifts.groups.map((group) => group.grade)).toEqual(['love', 'like'])
  expect(ben.gifts.groups[0]?.items.map((row) => row.itemId)).toEqual(['banana'])
  expect(ben.gifts.groups[1]?.items.map((row) => row.itemId)).toEqual(['turnip'])
})

test('RF-PM-06a.7 falha: NPC fora do catálogo não inventa lista', () => {
  const catalog = fixtureCatalog()
  const missing = getNpcGifts({
    catalog,
    npcId: 'npc-ausente',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(missing.ok).toBe(false)
})

test('RF-PM-06a.7 limite: NPC da lista publicada pode ser escolhido', async () => {
  const catalog = await publishedCatalog()
  const npcs = listGiftNpcs(catalog, 'pt-BR')
  expect(npcs.some((npc) => npc.id === 'ben')).toBe(true)

  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups.some((group) => group.items.some((row) => row.itemId === 'banana'))).toBe(true)
})

test('RF-PM-06a.8 e CA-PM-06a.5 feliz: grupo vazio fica oculto e só entra item do catálogo', () => {
  const catalog = fixtureCatalog()
  const eva = getNpcGifts({
    catalog,
    npcId: 'eva',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(eva.ok).toBe(true)
  if (!eva.ok) {
    return
  }

  expect(eva.gifts.groups.map((group) => group.grade)).toEqual(['dislike'])
  expect(eva.gifts.groups.some((group) => group.items.length === 0)).toBe(false)
  expect(eva.gifts.groups.flatMap((group) => group.items).every((row) => row.itemId === 'turnip')).toBe(true)
})

test('RF-PM-06a.8 e CA-PM-06a.5 falha: item fora do catálogo não entra no grupo', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups.flatMap((group) => group.items).some((row) => row.itemId === 'ghost-item')).toBe(false)
  expect(ben.gifts.groups.some((group) => group.grade === 'hate')).toBe(false)
})

test('RF-PM-06a.8 limite: NPC sem nenhum item publicado devolve grupos vazios', () => {
  const catalog = fixtureCatalog({
    giftPreferences: [preference('ben', 'ghost-item', 'love')],
  })
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups).toEqual([])
})

test('RF-PM-06a.9 e CA-PM-06a.6 feliz: quantidade maior que zero marca estoque em cor plena', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState({ inventory: { banana: 3 } }),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const banana = ben.gifts.groups[0]?.items.find((row) => row.itemId === 'banana')
  expect(banana?.quantity).toBe(3)
  expect(banana?.stockAppearance).toBe('in-stock')
})

test('RF-PM-06a.9 e CA-PM-06a.6 falha: quantidade zero marca item apagado', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState({ inventory: { banana: 0 } }),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const banana = ben.gifts.groups[0]?.items.find((row) => row.itemId === 'banana')
  expect(banana?.quantity).toBe(0)
  expect(banana?.stockAppearance).toBe('out-of-stock')
})

test('RF-PM-06a.9 limite: item ausente do inventário conta como fora de estoque', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState({ inventory: {} }),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const banana = ben.gifts.groups[0]?.items.find((row) => row.itemId === 'banana')
  const turnip = ben.gifts.groups[1]?.items.find((row) => row.itemId === 'turnip')
  expect(banana?.stockAppearance).toBe('out-of-stock')
  expect(turnip?.stockAppearance).toBe('out-of-stock')
  expect(banana?.quantity).toBe(0)
})

test('RF-PM-06a.10 feliz: o item da lista do NPC tem id que a ficha resolve', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const itemId = ben.gifts.groups[0]?.items[0]?.itemId
  expect(itemId).toBe('banana')
  const sheet = getItem({
    catalog,
    itemId: itemId!,
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }
  expect(sheet.item.id).toBe('banana')
})

test('RF-PM-06a.10 falha: item fantasma da preferência não vira ficha pela lista', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups.flatMap((group) => group.items).some((row) => row.itemId === 'ghost-item')).toBe(false)
  const ghost = getItem({
    catalog,
    itemId: 'ghost-item',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ghost.ok).toBe(false)
})

test('RF-PM-06a.10 limite: a consulta expõe o id do item; a navegação da tela fica para a task seguinte', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups[0]?.items[0]).toEqual(
    expect.objectContaining({
      itemId: 'banana',
      quantity: 0,
      stockAppearance: 'out-of-stock',
    }),
  )
})

test('RF-PM-06a.11 e CA-PM-06a.8 feliz: a ficha e a lista só usam ama, gosta, não gosta e odeia', async () => {
  const catalog = await publishedCatalog()
  const banana = getItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences.some((row) => row.grade === 'like')).toBe(false)
  expect(banana.item.giftPreferences.some((row) => String(row.grade) === 'neutral')).toBe(false)

  const cauliflower = getItem({
    catalog,
    itemId: 'cauliflower',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(cauliflower.ok).toBe(true)
  if (!cauliflower.ok) {
    return
  }
  expect(cauliflower.item.giftPreferences.some((row) => row.npcId === 'macy' || row.npcId === 'pablo')).toBe(false)
})

test('RF-PM-06a.11 e CA-PM-06a.8 falha: grau neutro da fixture não aparece na ficha', () => {
  const catalog = fixtureCatalog({
    giftPreferences: [
      preference('ben', 'banana', 'love'),
      preference('ben', 'turnip', 'neutral'),
    ],
  })

  const sheet = giftPreferencesForItem({
    catalog,
    itemId: 'turnip',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(sheet.preferences.some((row) => String(row.grade) === 'neutral')).toBe(false)
  expect(sheet.preferences).toEqual([])
})

test('RF-PM-06a.11 e CA-PM-06a.8 falha: grau neutro da fixture não aparece na lista do NPC', () => {
  const catalog = fixtureCatalog({
    giftPreferences: [
      preference('ben', 'banana', 'love'),
      preference('ben', 'turnip', 'neutral'),
    ],
  })

  const bananaSheet = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(bananaSheet.preferences.map((row) => row.grade)).toEqual(['love'])

  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups.some((group) => String(group.grade) === 'neutral')).toBe(false)
  expect(ben.gifts.groups.flatMap((group) => group.items).some((row) => row.itemId === 'turnip')).toBe(false)
})

test('RF-PM-06a.11 limite: preferência não publicada fica oculta', () => {
  const catalog = fixtureCatalog()
  const hay = giftPreferencesForItem({
    catalog,
    itemId: 'hay',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(hay.preferences).toEqual([])
})

test('RF-PM-06a.12 feliz: toda linha da consulta aponta para item publicado', async () => {
  const catalog = await publishedCatalog()
  const itemIds = new Set(catalog.items.map((entry) => entry.id))
  const npcs = listGiftNpcs(catalog, 'en')
  expect(npcs.length).toBeGreaterThan(0)

  for (const npc of npcs) {
    const list = getNpcGifts({
      catalog,
      npcId: npc.id,
      language: 'en',
      personalState: personalState(),
    })
    expect(list.ok, npc.id).toBe(true)
    if (!list.ok) {
      continue
    }
    for (const group of list.gifts.groups) {
      for (const row of group.items) {
        expect(itemIds.has(row.itemId), `${npc.id}:${row.itemId}`).toBe(true)
      }
    }
  }
})

test('RF-PM-06a.12 falha: preferência de item fora do catálogo some na consulta', () => {
  const catalog = fixtureCatalog()
  const sheet = giftPreferencesForItem({
    catalog,
    itemId: 'ghost-item',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(sheet.preferences).toEqual([])
})

test('RF-PM-06a.12 limite: catálogo sem preferências devolve ficha e lista vazias', () => {
  const catalog = fixtureCatalog({ giftPreferences: [] })
  const sheet = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(sheet.preferences).toEqual([])

  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups).toEqual([])
})

test('RF-PM-06a.13 e CA-PM-06a.9 feliz: item confirmado usa o texto do jogo; NPC e grau sem confirmação avisam', () => {
  const catalog = fixtureCatalog()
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
  expect(sheet.item.displayName.text).toBe('Banana')
  expect(sheet.item.displayName.ptBrConfirmed).toBe(true)

  const ben = sheet.item.giftPreferences[0]
  expect(ben?.npcName.text).toBe('Ben')
  expect(ben?.npcName.ptBrConfirmed).toBe(false)
  expect(ben?.gradeName.text).toBe('Love')
  expect(ben?.gradeName.ptBrConfirmed).toBe(false)

  const eva = getNpcGifts({
    catalog,
    npcId: 'eva',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(eva.ok).toBe(true)
  if (!eva.ok) {
    return
  }
  expect(eva.gifts.npcName.text).toBe('Eva-jogo')
  expect(eva.gifts.npcName.ptBrConfirmed).toBe(true)
  expect(eva.gifts.groups[0]?.items[0]?.displayName.text).toBe('Nabo')
  expect(eva.gifts.groups[0]?.gradeName.text).toBe('Dislike')
  expect(eva.gifts.groups[0]?.gradeName.ptBrConfirmed).toBe(false)
})

test('RF-PM-06a.13 e CA-PM-06a.9 falha: inglês não avisa pt-BR e não traduz o nome', () => {
  const catalog = fixtureCatalog()
  const eva = getNpcGifts({
    catalog,
    npcId: 'eva',
    language: 'en',
    personalState: personalState({ language: 'en' }),
  })
  expect(eva.ok).toBe(true)
  if (!eva.ok) {
    return
  }
  expect(eva.gifts.npcName.text).toBe('Eva')
  expect(eva.gifts.npcName.language).toBe('en')
  expect(eva.gifts.groups[0]?.items[0]?.displayName.text).toBe('Turnip')
  expect(eva.gifts.groups[0]?.gradeName.text).toBe('Dislike')

  const love = resolveDisplayName(catalog.terms.find((entry) => entry.id === 'gift-grade-love')!, 'en')
  expect(love.text).toBe('Love')
  expect(love.language).toBe('en')
})

test('RF-PM-06a.13 limite: NPC confirmado na fixture devolve o texto do jogo', () => {
  const catalog = fixtureCatalog()
  const evaTerm = catalog.terms.find((entry) => entry.id === 'eva')
  expect(evaTerm).toBeTruthy()
  const resolved = resolveDisplayName(evaTerm!, 'pt-BR')
  expect(resolved.text).toBe('Eva-jogo')
  expect(resolved.ptBrConfirmed).toBe(true)
})

test('RF-PM-06a.15 e CA-PM-06a.10 feliz: a escolha começa em todos os presentes da wiki', () => {
  expect(defaultGiftPersonalFields()).toEqual({ giftScope: 'wiki', knownGiftFacts: [] })
  expect(personalState().giftScope).toBe('wiki')
  expect(personalState().knownGiftFacts).toEqual([])

  const catalog = fixtureCatalog()
  const wiki = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(wiki.preferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(true)
  expect(wiki.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.15 falha: escolha inválida não grava o escopo', () => {
  const before = personalState({ giftScope: 'wiki' })
  const invalid = applyGiftScope(before, 'invalido')
  expect(invalid.ok).toBe(false)
  expect(before.giftScope).toBe('wiki')
})

test('RF-PM-06a.15 limite: as duas escolhas válidas são wiki e só conhecidos', () => {
  const wiki = applyGiftScope(personalState(), 'wiki')
  const saveKnown = applyGiftScope(personalState(), 'save-known')
  expect(wiki.ok).toBe(true)
  expect(saveKnown.ok).toBe(true)
  if (!wiki.ok || !saveKnown.ok) {
    return
  }
  expect(wiki.state.giftScope).toBe('wiki')
  expect(saveKnown.state.giftScope).toBe('save-known')
})

test('RF-PM-06a.16 e CA-PM-06a.11 feliz: opção wiki mostra que Ben ama banana mesmo sem conhecimento', () => {
  const catalog = fixtureCatalog()
  const wiki = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState({ giftScope: 'wiki', knownGiftFacts: [] }),
  })
  expect(wiki.preferences).toEqual([
    expect.objectContaining({ npcId: 'ben', grade: 'love' }),
  ])
  expect(wiki.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.16 e CA-PM-06a.11 falha: opção do save omite a banana amada sem conhecimento', () => {
  const catalog = fixtureCatalog()
  const saveKnown = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState({ giftScope: 'save-known', knownGiftFacts: [] }),
  })
  expect(saveKnown.preferences).toEqual([])
  expect(saveKnown.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_PT)

  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState({ giftScope: 'save-known' }),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups).toEqual([])
})

test('RF-PM-06a.16 limite: conjunto vazio nesta release não vira fato conhecido', () => {
  expect(GIFT_KNOWLEDGE_FROM_SAVE_ENABLED).toBe(false)
  expect(personalState().knownGiftFacts).toEqual([])
})

test('RF-PM-06a.17 e CA-PM-06a.13 feliz: trocar a escolha de presentes não altera museu nem oferta', () => {
  const before = personalState({
    museumMarks: { shrimp: true },
    offeringMarks: { 'spring-offering': true },
    ownedUtensils: ['pot'],
    ownedMachines: ['keg'],
    inventory: { banana: 2 },
  })
  const applied = applyGiftScope(before, 'save-known')
  expect(applied.ok).toBe(true)
  if (!applied.ok) {
    return
  }
  expect(applied.state.museumMarks).toEqual({ shrimp: true })
  expect(applied.state.offeringMarks).toEqual({ 'spring-offering': true })
  expect(applied.state.ownedUtensils).toEqual(['pot'])
  expect(applied.state.ownedMachines).toEqual(['keg'])
  expect(applied.state.inventory).toEqual({ banana: 2 })
  expect(applied.state.knownGiftFacts).toEqual([])
})

test('RF-PM-06a.17 falha: a consulta de presente não grava museu nem oferta', () => {
  const catalog = fixtureCatalog()
  const state = personalState({
    museumMarks: { shrimp: true },
    offeringMarks: { 'spring-offering': true },
  })
  const snapshot = structuredClone(state)

  giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: state,
  })
  getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: state,
  })

  expect(state.museumMarks).toEqual(snapshot.museumMarks)
  expect(state.offeringMarks).toEqual(snapshot.offeringMarks)
  expect(state.knownGiftFacts).toEqual([])
})

test('RF-PM-06a.17 limite: knownGiftFacts permanece vazio depois da consulta', () => {
  const catalog = fixtureCatalog()
  const state = personalState({ giftScope: 'wiki' })
  const sheet = getItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: state,
  })
  expect(sheet.ok).toBe(true)
  expect(state.knownGiftFacts).toEqual([])
  expect(defaultGiftPersonalFields().knownGiftFacts).toEqual([])
})

test('RF-PM-06a.18 e CA-PM-06a.12 feliz: só conhecidos devolve o pedido de leitura aprovado em pt-BR', () => {
  const catalog = fixtureCatalog()
  const sheet = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState({ giftScope: 'save-known' }),
  })
  expect(sheet.preferences).toEqual([])
  expect(sheet.giftSaveReadingNotice).toEqual({
    message: SAVE_NOTICE_PT,
    language: 'pt-BR',
  })
})

test('RF-PM-06a.18 falha: fato injetado no conjunto não aparece como se o save o conhecesse', () => {
  const catalog = fixtureCatalog()
  const injected = personalState({
    giftScope: 'save-known',
    knownGiftFacts: ['ben:banana:love'],
  })
  const sheet = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: injected,
  })
  expect(sheet.preferences).toEqual([])
  expect(sheet.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_PT)

  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: injected,
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups).toEqual([])
  expect(ben.gifts.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_PT)
})

test('RF-PM-06a.18 limite: o pedido em inglês é o texto aprovado e a leitura de save continua desligada', () => {
  expect(GIFT_KNOWLEDGE_FROM_SAVE_ENABLED).toBe(false)
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'en',
    personalState: personalState({ giftScope: 'save-known', language: 'en' }),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.giftSaveReadingNotice).toEqual({
    message: SAVE_NOTICE_EN,
    language: 'en',
  })
})

test('RF-PM-06a.19 e CA-PM-06a.10 feliz: a escolha persiste na exportação e volta na importação', () => {
  const saved = personalState({ giftScope: 'save-known' })
  const exported = serializePlayerStateExport(saved)
  const payload = JSON.parse(exported) as Record<string, unknown>
  expect(payload.giftScope).toBe('save-known')
  expect(payload.knownGiftFacts).toEqual([])

  const imported = parseImportedPlayerState(exported)
  expect(imported.ok).toBe(true)
  if (!imported.ok) {
    return
  }
  expect(imported.document.giftScope).toBe('save-known')
  expect(imported.document.knownGiftFacts).toEqual([])
})

test('RF-PM-06a.19 falha: arquivo inválido não troca a escolha atual', () => {
  const imported = parseImportedPlayerState('não é json')
  expect(imported.ok).toBe(false)
})

test('RF-PM-06a.19 limite: schema antigo e schema 2 sem campo voltam para todos os presentes da wiki', () => {
  const schema2 = {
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
  const schema1 = {
    schemaVersion: 1,
    language: 'en',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: {},
    ownedUtensils: [],
    museumMarks: { shrimp: true },
    offeringMarks: { 'spring-offering': true },
    preferences: {},
  }

  const imported2 = parseImportedPlayerState(JSON.stringify(schema2))
  const imported1 = parseImportedPlayerState(JSON.stringify(schema1))
  expect(imported2.ok).toBe(true)
  expect(imported1.ok).toBe(true)
  if (!imported2.ok || !imported1.ok) {
    return
  }
  expect(imported2.document.giftScope).toBe('wiki')
  expect(imported2.document.knownGiftFacts).toEqual([])
  expect(imported1.document.giftScope).toBe('wiki')
  expect(imported1.document.knownGiftFacts).toEqual([])
  expect(imported1.document.museumMarks).toEqual({ shrimp: true })
  expect(imported1.document.offeringMarks).toEqual({ 'spring-offering': true })
})
