import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, test, vi } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { GIFT_KNOWLEDGE_FROM_SAVE_ENABLED } from '../config/gift.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { clearAppSession } from './app-session.ts'
import { getItem } from './get-item.ts'
import { getNpcGifts, listGiftNpcs } from './get-npc-gifts.ts'
import { getGiftScope, setGiftScope } from './gift-settings.ts'
import { displayNameWarningVisible, resolveTermDisplayName } from './language.ts'
import {
  clearPlayerState,
  exportPlayerState,
  persistPersonalState,
  startApp,
} from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

const SAVE_NOTICE_PT =
  'Para ver só os presentes conhecidos, é preciso a leitura de save, que ainda não está nesta versão.'
const SAVE_NOTICE_EN =
  'To see only known gifts, save reading is required, and it is not in this version yet.'

afterEach(() => {
  clearAppSession()
  vi.unstubAllGlobals()
})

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

async function startSeed(state: PlayerState = savedState()) {
  const storage = createMemoryPersonalStorage()
  expect(persistPersonalState(state, { personalStorage: storage })).toEqual({ ok: true })
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    throw new Error('startApp falhou no catálogo semente')
  }
  return { started, storage }
}

test('RF-PM-06a.1 e CA-PM-06a.1 feliz: Runtime devolve a ficha da banana com Ben ama', async () => {
  await startSeed()
  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(true)
  expect(banana.item.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.1 falha: Runtime não inventa presente para item sem relação', async () => {
  await startSeed()
  const hay = getItem({ itemId: 'hay', language: 'pt-BR' })
  expect(hay.ok).toBe(true)
  if (!hay.ok) {
    return
  }
  expect(hay.item.giftPreferences).toEqual([])
})

test('RF-PM-06a.7 feliz: Runtime lista os itens do NPC escolhido', async () => {
  await startSeed()
  const npcs = listGiftNpcs('pt-BR')
  expect(npcs.some((npc) => npc.id === 'ben')).toBe(true)

  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups.some((group) => group.items.some((row) => row.itemId === 'banana'))).toBe(true)
})

test('RF-PM-06a.7 falha: Runtime recusa NPC que não está no catálogo', async () => {
  await startSeed()
  const missing = getNpcGifts({ npcId: 'npc-ausente', language: 'pt-BR' })
  expect(missing.ok).toBe(false)
})

test('RF-PM-06a.8 e CA-PM-06a.5 feliz: grupo vazio não aparece na lista do Runtime', async () => {
  await startSeed()
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups.length).toBeGreaterThan(0)
  expect(ben.gifts.groups.every((group) => group.items.length > 0)).toBe(true)
  expect(ben.gifts.groups.every((group) => ['love', 'like', 'dislike', 'hate'].includes(group.grade))).toBe(true)
})

test('RF-PM-06a.9 e CA-PM-06a.6 feliz: item no estoque chega com marca de cor plena', async () => {
  await startSeed(savedState({ inventory: { banana: 2 } }))
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const banana = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')
  expect(banana?.quantity).toBe(2)
  expect(banana?.stockAppearance).toBe('in-stock')
})

test('RF-PM-06a.9 e CA-PM-06a.6 falha: item fora do estoque chega apagado', async () => {
  await startSeed(savedState({ inventory: {} }))
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const banana = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')
  expect(banana?.quantity).toBe(0)
  expect(banana?.stockAppearance).toBe('out-of-stock')
})

test('RF-PM-06a.10 feliz: o id da lista do NPC abre a ficha no Runtime', async () => {
  await startSeed()
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const itemId = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')?.itemId
  expect(itemId).toBe('banana')
  const sheet = getItem({ itemId: itemId!, language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }
  expect(sheet.item.id).toBe('banana')
})

test('RF-PM-06a.11 e CA-PM-06a.8 falha: Runtime não mostra grau neutro nem universal da banana', async () => {
  await startSeed()
  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences.some((row) => String(row.grade) === 'neutral')).toBe(false)
  expect(banana.item.giftPreferences.some((row) => row.grade === 'like')).toBe(false)
})

test('RF-PM-06a.13 e CA-PM-06a.9 feliz: Runtime avisa só o NPC pendente, não o preservado nem o grau confirmado', async () => {
  const { started } = await startSeed()
  const benTerm = started.catalog.terms.find((entry) => entry.id === 'ben')
  const pendingTerm = { id: 'npc-example', kind: 'npc', nameEn: 'Example NPC', namePtBr: null, ptBrStatus: 'unconfirmed', sourceId: 'wiki-official-gifts' } as const
  const loveTerm = started.catalog.terms.find((entry) => entry.id === 'gift-grade-love')
  const bananaTerm = started.catalog.terms.find((entry) => entry.id === 'banana')
  expect(benTerm && loveTerm && bananaTerm).toBeTruthy()

  const benName = resolveTermDisplayName(benTerm!, 'pt-BR')
  expect(benName.text).toBe('Ben')
  expect(displayNameWarningVisible(benName)).toBe(false)

  const pendingName = resolveTermDisplayName(pendingTerm, 'pt-BR')
  expect(pendingName.text).toBe('Example NPC')
  expect(displayNameWarningVisible(pendingName)).toBe(true)

  const loveName = resolveTermDisplayName(loveTerm!, 'pt-BR')
  expect(loveName.text).toBe('Adora')
  expect(displayNameWarningVisible(loveName)).toBe(false)

  const bananaName = resolveTermDisplayName(bananaTerm!, 'pt-BR')
  expect(bananaName.text).toBe('Banana')
  expect(displayNameWarningVisible(bananaName)).toBe(false)
})

test('RF-PM-06a.13 falha: inglês não mostra o aviso de pt-BR', async () => {
  const { started } = await startSeed()
  const benTerm = started.catalog.terms.find((entry) => entry.id === 'ben')
  expect(benTerm).toBeTruthy()
  const benEn = resolveTermDisplayName(benTerm!, 'en')
  expect(benEn.text).toBe('Ben')
  expect(displayNameWarningVisible(benEn)).toBe(false)
})

test('RF-PM-06a.15 e CA-PM-06a.10 feliz: ao abrir, a escolha é todos os presentes da wiki', async () => {
  const { started } = await startSeed()
  expect(getGiftScope(started)).toBe('wiki')
  expect(started.personalState.knownGiftFacts).toEqual([])
})

test('RF-PM-06a.15 falha: Runtime recusa escolha inválida e mantém a wiki', async () => {
  const { started, storage } = await startSeed()
  const invalid = setGiftScope('invalido', { started, personalStorage: storage })
  expect(invalid.ok).toBe(false)
  expect(getGiftScope(started)).toBe('wiki')
})

test('RF-PM-06a.16 e CA-PM-06a.11 feliz: opção wiki mostra Ben ama banana', async () => {
  await startSeed(savedState({ giftScope: 'wiki', knownGiftFacts: [] }))
  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(true)
})

test('RF-PM-06a.16, RF-PM-06a.18 e CA-PM-06a.12 falha: só conhecidos omite o fato e mostra o pedido aprovado', async () => {
  const { started, storage } = await startSeed()
  const changed = setGiftScope('save-known', { started, personalStorage: storage })
  expect(changed.ok).toBe(true)
  if (!changed.ok) {
    return
  }

  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences).toEqual([])
  expect(banana.item.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_PT)

  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups).toEqual([])
  expect(ben.gifts.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_PT)
})

test('RF-PM-06a.18 limite: fato injetado e inglês não inventam conhecimento nesta release', async () => {
  expect(GIFT_KNOWLEDGE_FROM_SAVE_ENABLED).toBe(false)
  await startSeed(
    savedState({
      language: 'en',
      giftScope: 'save-known',
      knownGiftFacts: ['ben:banana:love'],
    }),
  )

  const banana = getItem({ itemId: 'banana', language: 'en' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences).toEqual([])
  expect(banana.item.giftSaveReadingNotice?.message).toBe(SAVE_NOTICE_EN)
})

test('RF-PM-06a.17 e CA-PM-06a.13 feliz: consultar e mudar o escopo não grava museu nem oferta', async () => {
  const { started, storage } = await startSeed(
    savedState({
      museumMarks: { shrimp: true },
      offeringMarks: { 'spring-offering': true },
      inventory: { banana: 1 },
    }),
  )

  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)

  const changed = setGiftScope('save-known', { started, personalStorage: storage })
  expect(changed.ok).toBe(true)
  if (!changed.ok) {
    return
  }
  expect(changed.started.personalState.museumMarks).toEqual({ shrimp: true })
  expect(changed.started.personalState.offeringMarks).toEqual({ 'spring-offering': true })
  expect(changed.started.personalState.inventory).toEqual({ banana: 1 })
  expect(changed.started.personalState.knownGiftFacts).toEqual([])
})

test('RF-PM-06a.19 e CA-PM-06a.10 feliz: a escolha persiste, exporta e recarrega', async () => {
  const { started, storage } = await startSeed()
  const changed = setGiftScope('save-known', { started, personalStorage: storage })
  expect(changed.ok).toBe(true)
  if (!changed.ok) {
    return
  }

  const exported = exportPlayerState({ personalStorage: storage })
  expect(exported.ok).toBe(true)
  if (!exported.ok) {
    return
  }
  const payload = JSON.parse(exported.file.contents) as Record<string, unknown>
  expect(payload.giftScope).toBe('save-known')
  expect(payload.knownGiftFacts).toEqual([])

  clearAppSession()
  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)
  if (!reloaded.ok) {
    return
  }
  expect(getGiftScope(reloaded)).toBe('save-known')
})

test('RF-PM-06a.19 limite: limpar o estado devolve todos os presentes da wiki', async () => {
  const { started, storage } = await startSeed()
  const changed = setGiftScope('save-known', { started, personalStorage: storage })
  expect(changed.ok).toBe(true)

  const cleared = clearPlayerState({ personalStorage: storage })
  expect(cleared.ok).toBe(true)
  if (!cleared.ok) {
    return
  }
  expect(cleared.personalState.giftScope).toBe('wiki')
  expect(cleared.personalState.knownGiftFacts).toEqual([])

  clearAppSession()
  const reopened = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reopened.ok).toBe(true)
  if (!reopened.ok) {
    return
  }
  expect(getGiftScope(reopened)).toBe('wiki')
  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(true)
  expect(banana.item.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.18 falha: a consulta do Runtime não chama a wiki', async () => {
  const calls: string[] = []
  vi.stubGlobal('fetch', async (input: string | URL) => {
    calls.push(String(input))
    throw new Error(`consulta não deve buscar rede: ${String(input)}`)
  })

  await startSeed()
  expect(getItem({ itemId: 'banana', language: 'pt-BR' }).ok).toBe(true)
  expect(getNpcGifts({ npcId: 'ben', language: 'pt-BR' }).ok).toBe(true)
  expect(calls).toEqual([])
})
