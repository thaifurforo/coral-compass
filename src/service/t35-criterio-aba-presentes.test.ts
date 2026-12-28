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
import { resolveGameIcon } from './game-icon.ts'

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
    sourceId: `t35-${id}`,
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
    sourceId: 't35-wiki',
  }
}

function fixtureCatalog(overrides: Partial<CatalogDocument> = {}): CatalogDocument {
  return {
    manifest: { catalogVersion: 't35-fixture', generatedAt: '2026-12-28' },
    sources: [],
    terms: [
      term('ben', 'npc', 'Ben'),
      term('eva', 'npc', 'Eva', { namePtBr: 'Eva-jogo', ptBrStatus: 'confirmed' }),
      term('nora', 'npc', 'Nora'),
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
    icons: [
      {
        termId: 'banana',
        assetPath: 'icons/banana.png',
        iconStatus: 'informed',
        sourceId: 't35-wiki',
      },
    ],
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
      { id: 'nora', termId: 'nora' },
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

test('RF-PM-06a.1 e CA-PM-06a.1 feliz: a ficha devolve NPC e grau publicados', () => {
  const catalog = fixtureCatalog()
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
  expect(banana.item.giftPreferences).toEqual([
    expect.objectContaining({
      npcId: 'ben',
      grade: 'love',
      npcName: expect.objectContaining({ text: 'Ben' }),
      gradeName: expect.objectContaining({ text: 'Love' }),
    }),
  ])
  expect(banana.item.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.1 falha: item sem preferência não inventa NPC nem grau', () => {
  const catalog = fixtureCatalog()
  const hay = giftPreferencesForItem({
    catalog,
    itemId: 'hay',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(hay.preferences).toEqual([])
  expect(hay.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.1 limite: banana publicada traz Ben ama, sem inventar like', async () => {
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
  expect(banana.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(
    true,
  )
  expect(banana.item.giftPreferences.some((row) => row.grade === 'like')).toBe(false)
  expect(banana.item.giftPreferences.every((row) => ['love', 'like', 'dislike', 'hate'].includes(row.grade))).toBe(
    true,
  )
})

test('RF-PM-06a.6 feliz: a lista de NPCs devolve quem a jogadora pode escolher', () => {
  const catalog = fixtureCatalog()
  const npcs = listGiftNpcs(catalog, 'pt-BR')
  expect(npcs.map((npc) => npc.id).sort()).toEqual(['ben', 'eva', 'nora'])
  expect(npcs.find((npc) => npc.id === 'eva')?.displayName.text).toBe('Eva-jogo')
})

test('RF-PM-06a.6 falha: catálogo sem NPC não inventa escolha', () => {
  const catalog = fixtureCatalog({ npcs: [], giftPreferences: [] })
  expect(listGiftNpcs(catalog, 'pt-BR')).toEqual([])
})

test('RF-PM-06a.6 limite: o nome do NPC vem do termo resolvido, não de tradução da consulta', () => {
  const catalog = fixtureCatalog()
  const ben = listGiftNpcs(catalog, 'en').find((npc) => npc.id === 'ben')
  expect(ben?.displayName.text).toBe('Ben')
  expect(ben?.displayName.language).toBe('en')
  const evaEn = listGiftNpcs(catalog, 'en').find((npc) => npc.id === 'eva')
  expect(evaEn?.displayName.text).toBe('Eva')
})

test('RF-PM-06a.7 feliz: o NPC escolhido devolve os itens nos graus publicados', () => {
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
  expect(ben.gifts.groups.map((group) => group.grade)).toEqual(['love', 'like'])
  expect(ben.gifts.groups[0]?.items.map((row) => row.itemId)).toEqual(['banana'])
  expect(ben.gifts.groups[1]?.items.map((row) => row.itemId)).toEqual(['turnip'])
})

test('RF-PM-06a.7 falha: NPC ausente não inventa lista', () => {
  const catalog = fixtureCatalog()
  const missing = getNpcGifts({
    catalog,
    npcId: 'npc-ausente',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(missing.ok).toBe(false)
})

test('RF-PM-06a.7 limite: NPC da lista sem presente publicado devolve grupos vazios', () => {
  const catalog = fixtureCatalog()
  const nora = getNpcGifts({
    catalog,
    npcId: 'nora',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(nora.ok).toBe(true)
  if (!nora.ok) {
    return
  }
  expect(nora.gifts.groups).toEqual([])
  expect(nora.gifts.npcId).toBe('nora')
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
  expect(eva.gifts.groups.every((group) => group.items.length > 0)).toBe(true)
})

test('RF-PM-06a.8 falha: item fora do catálogo não abre grupo hate do Ben', () => {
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
  expect(ben.gifts.groups.some((group) => group.grade === 'hate')).toBe(false)
  expect(ben.gifts.groups.flatMap((group) => group.items).some((row) => row.itemId === 'ghost-item')).toBe(
    false,
  )
})

test('RF-PM-06a.8 limite: só item fantasma não cria grupo visível', () => {
  const catalog = fixtureCatalog({
    giftPreferences: [preference('nora', 'ghost-item', 'love')],
  })
  const nora = getNpcGifts({
    catalog,
    npcId: 'nora',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(nora.ok).toBe(true)
  if (!nora.ok) {
    return
  }
  expect(nora.gifts.groups).toEqual([])
})

test('RF-PM-06a.9 e CA-PM-06a.6 feliz: quantidade maior que zero marca cor plena', () => {
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'pt-BR',
    personalState: personalState({ inventory: { banana: 4 } }),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const banana = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')
  expect(banana?.quantity).toBe(4)
  expect(banana?.stockAppearance).toBe('in-stock')
})

test('RF-PM-06a.9 falha: quantidade zero marca o item apagado', () => {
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
  const banana = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')
  expect(banana?.stockAppearance).toBe('out-of-stock')
})

test('RF-PM-06a.9 limite: item ausente do inventário conta como fora de estoque', () => {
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
  const banana = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')
  expect(banana?.quantity).toBe(0)
  expect(banana?.stockAppearance).toBe('out-of-stock')
})

test('RF-PM-06a.10 feliz: o id da lista abre a ficha com NPC e grau', () => {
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
  const sheet = getItem({
    catalog,
    itemId: itemId ?? '',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }
  expect(sheet.item.id).toBe('banana')
  expect(sheet.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(true)
})

test('RF-PM-06a.10 falha: id que não está na lista não vira ficha de presente', () => {
  const catalog = fixtureCatalog()
  const ghost = getItem({
    catalog,
    itemId: 'ghost-item',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(ghost.ok).toBe(false)
})

test('RF-PM-06a.10 limite: o ícone da lista vem do catálogo, não de um id inventado na consulta', () => {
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
  const banana = ben.gifts.groups[0]?.items[0]
  expect(banana?.icon).toEqual(resolveGameIcon('banana', catalog.icons))
  expect(banana?.icon.status).toBe('informed')
  const hayIcon = resolveGameIcon('hay', catalog.icons)
  expect(hayIcon.status).toBe('missing')
})

test('RF-PM-06a.13 e CA-PM-06a.9 feliz: pt-BR confirmado usa o texto do jogo; sem confirmação avisa', () => {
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
  expect(eva.gifts.npcName.text).toBe('Eva-jogo')
  expect(eva.gifts.npcName.ptBrConfirmed).toBe(true)
  expect(eva.gifts.groups[0]?.items[0]?.displayName.text).toBe('Nabo')
  expect(eva.gifts.groups[0]?.gradeName.text).toBe('Dislike')
  expect(eva.gifts.groups[0]?.gradeName.ptBrConfirmed).toBe(false)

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
  expect(banana.item.giftPreferences[0]?.npcName.ptBrConfirmed).toBe(false)
  expect(banana.item.giftPreferences[0]?.gradeName.text).toBe('Love')
})

test('RF-PM-06a.13 falha: inglês não traduz o nome do jogo e não avisa pt-BR', () => {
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
  expect(eva.gifts.groups[0]?.items[0]?.displayName.text).toBe('Turnip')
  expect(eva.gifts.npcName.ptBrConfirmed).toBe(true)
  const love = resolveDisplayName(catalog.terms.find((entry) => entry.id === 'gift-grade-love')!, 'en')
  expect(love.text).toBe('Love')
})

test('RF-PM-06a.13 limite: a consulta não classifica o grau; devolve o termo publicado', () => {
  const catalog = fixtureCatalog()
  const love = resolveDisplayName(catalog.terms.find((entry) => entry.id === 'gift-grade-love')!, 'pt-BR')
  expect(love.text).toBe('Love')
  expect(love.ptBrConfirmed).toBe(false)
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
  expect(ben.gifts.groups[0]?.grade).toBe('love')
  expect(ben.gifts.groups[0]?.gradeName.text).toBe(love.text)
})

test('RF-PM-06a.15 e CA-PM-06a.10 feliz: sem escolha gravada vale todos os presentes da wiki', () => {
  expect(defaultGiftPersonalFields()).toEqual({ giftScope: 'wiki', knownGiftFacts: [] })
  expect(personalState().giftScope).toBe('wiki')
  const catalog = fixtureCatalog()
  const banana = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState(),
  })
  expect(banana.preferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(true)
})

test('RF-PM-06a.15 falha: escolha inválida é recusada e a wiki permanece', () => {
  const applied = applyGiftScope(personalState(), 'todos')
  expect(applied.ok).toBe(false)
  expect(personalState().giftScope).toBe('wiki')
})

test('RF-PM-06a.15 limite: gravar wiki de novo continua wiki', () => {
  const applied = applyGiftScope(personalState({ giftScope: 'save-known' }), 'wiki')
  expect(applied.ok).toBe(true)
  if (!applied.ok) {
    return
  }
  expect(applied.state.giftScope).toBe('wiki')
})

test('RF-PM-06a.16 feliz: a opção da wiki mostra o fato mesmo sem conhecimento do save', () => {
  const catalog = fixtureCatalog()
  const banana = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState({ giftScope: 'wiki', knownGiftFacts: [] }),
  })
  expect(banana.preferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(true)
  expect(banana.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.16 e RF-PM-06a.18 falha: só conhecidos omite o fato da wiki nesta release', () => {
  const catalog = fixtureCatalog()
  const banana = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: personalState({ giftScope: 'save-known', knownGiftFacts: [] }),
  })
  expect(banana.preferences).toEqual([])
  expect(banana.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_PT)
})

test('RF-PM-06a.16 limite: conjunto vazio não vira conhecimento inventado', () => {
  expect(GIFT_KNOWLEDGE_FROM_SAVE_ENABLED).toBe(false)
  expect(personalState().knownGiftFacts).toEqual([])
})

test('RF-PM-06a.18 e CA-PM-06a.12 feliz: só conhecidos devolve o pedido aprovado e não inventa fato', () => {
  const catalog = fixtureCatalog()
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
  expect(ben.gifts.giftSaveReadingNotice).toEqual({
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
  const banana = giftPreferencesForItem({
    catalog,
    itemId: 'banana',
    language: 'pt-BR',
    personalState: injected,
  })
  expect(banana.preferences).toEqual([])
  expect(banana.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_PT)
})

test('RF-PM-06a.18 limite: o pedido em inglês é o texto aprovado e a leitura continua desligada', () => {
  expect(GIFT_KNOWLEDGE_FROM_SAVE_ENABLED).toBe(false)
  const catalog = fixtureCatalog()
  const ben = getNpcGifts({
    catalog,
    npcId: 'ben',
    language: 'en',
    personalState: personalState({ language: 'en', giftScope: 'save-known' }),
  })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_EN)
})

test('RF-PM-06a.19 e CA-PM-06a.10 feliz: a escolha entra na exportação e volta na importação', () => {
  const exported = serializePlayerStateExport(personalState({ giftScope: 'save-known' }))
  const payload = JSON.parse(exported) as Record<string, unknown>
  expect(payload.giftScope).toBe('save-known')
  expect(payload.knownGiftFacts).toEqual([])

  const imported = parseImportedPlayerState(exported)
  expect(imported.ok).toBe(true)
  if (!imported.ok) {
    return
  }
  expect(imported.document.giftScope).toBe('save-known')
})

test('RF-PM-06a.19 falha: arquivo inválido não troca a escolha', () => {
  expect(parseImportedPlayerState('{não-json').ok).toBe(false)
})

test('RF-PM-06a.19 limite: schema 1 ou 2 sem campo devolve todos os presentes da wiki', () => {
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
  expect(imported1.document.giftScope).toBe('wiki')
  expect(imported1.document.museumMarks).toEqual({ shrimp: true })
})
