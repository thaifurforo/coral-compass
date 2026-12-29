import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, expect, test, vi } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { GIFT_KNOWLEDGE_FROM_SAVE_ENABLED } from '../config/gift.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { clearAppSession, rememberAppSession } from './app-session.ts'
import { getItem } from './get-item.ts'
import { getNpcGifts, listGiftNpcs } from './get-npc-gifts.ts'
import { getGiftScope, setGiftScope } from './gift-settings.ts'
import { setInventoryQuantity } from './inventory.ts'
import { displayNameWarningVisible, resolveTermDisplayName } from './language.ts'
import {
  clearPlayerState,
  exportPlayerState,
  importPlayerState,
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

test('RF-PM-06a.1 e CA-PM-06a.1 feliz: Runtime devolve a ficha com NPC e grau da banana', async () => {
  await startSeed()
  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(
    true,
  )
  expect(banana.item.giftPreferences.every((row) => ['love', 'like', 'dislike', 'hate'].includes(row.grade))).toBe(
    true,
  )
})

test('RF-PM-06a.1 falha: Runtime não inventa presente para item sem relação', async () => {
  await startSeed()
  const hay = getItem({ itemId: 'hay', language: 'pt-BR' })
  expect(hay.ok).toBe(true)
  if (!hay.ok) {
    return
  }
  expect(hay.item.giftPreferences).toEqual([])
  expect(hay.item.giftSaveReadingNotice).toBeNull()
})

test('RF-PM-06a.1 limite: sem sessão o Runtime não devolve ficha', () => {
  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(false)
})

test('RF-PM-06a.6 feliz: Runtime lista os NPCs para a aba Presentes', async () => {
  await startSeed()
  const npcs = listGiftNpcs('pt-BR')
  expect(npcs.some((npc) => npc.id === 'ben')).toBe(true)
  expect(npcs.every((npc) => npc.displayName.text.length > 0)).toBe(true)
})

test('RF-PM-06a.6 falha: sem sessão a lista de NPCs fica vazia', () => {
  expect(listGiftNpcs('pt-BR')).toEqual([])
})

test('RF-PM-06a.6 limite: trocar o idioma troca o nome mostrado, não o id', async () => {
  const { started } = await startSeed()
  const pt = listGiftNpcs('pt-BR')
  const en = listGiftNpcs('en')
  expect(pt.map((npc) => npc.id).sort()).toEqual(en.map((npc) => npc.id).sort())
  expect(pt.find((npc) => npc.id === 'king-krakatoa')?.displayName.text).toBe('Rei Krakatoa')
  expect(en.find((npc) => npc.id === 'king-krakatoa')?.displayName.text).toBe('King Krakatoa')
  for (const [npcs, language] of [[pt, 'pt-BR'], [en, 'en']] as const) {
    const names = npcs.map((npc) => npc.displayName.text)
    expect(names).toEqual([...names].sort((left, right) => left.localeCompare(right, language, { sensitivity: 'base' })))
  }
  const evaTerm = started.catalog.terms.find((entry) => entry.id === 'eva' || entry.id === pt.find((npc) => npc.id === 'eva')?.id)
  expect(pt.some((npc) => npc.id === 'eva')).toBe(true)
  expect(en.find((npc) => npc.id === 'eva')?.displayName.language).toBe('en')
  expect(evaTerm).toBeTruthy()
})

test('RF-PM-06a.7 feliz: Runtime lista os itens do NPC escolhido', async () => {
  await startSeed()
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups.some((group) => group.items.some((row) => row.itemId === 'banana'))).toBe(
    true,
  )
})

test('RF-PM-06a.7 falha: Runtime recusa NPC que não está no catálogo', async () => {
  await startSeed()
  expect(getNpcGifts({ npcId: 'npc-ausente', language: 'pt-BR' }).ok).toBe(false)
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
  expect(
    ben.gifts.groups.every((group) => ['love', 'like', 'dislike', 'hate'].includes(group.grade)),
  ).toBe(true)
})

test('RF-PM-06a.8 falha: a lista do NPC não inclui item fora do catálogo', async () => {
  await startSeed()
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  expect(ben.gifts.groups.flatMap((group) => group.items).some((row) => row.itemId === 'ghost-item')).toBe(
    false,
  )
})

test('RF-PM-06a.9 e CA-PM-06a.6 feliz: gravar quantidade na sessão marca o item em estoque', async () => {
  const { started, storage } = await startSeed()
  const written = setInventoryQuantity(
    { itemId: 'banana', quantity: 2 },
    { started, personalStorage: storage },
  )
  expect(written.ok).toBe(true)
  if (!written.ok) {
    return
  }
  rememberAppSession({
    catalog: written.started.catalog,
    language: written.started.language,
    personalState: written.started.personalState,
  })

  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const banana = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')
  expect(banana?.quantity).toBe(2)
  expect(banana?.stockAppearance).toBe('in-stock')
})

test('RF-PM-06a.9 falha: zerar a quantidade devolve o item apagado', async () => {
  const { started, storage } = await startSeed(savedState({ inventory: { banana: 3 } }))
  const written = setInventoryQuantity(
    { itemId: 'banana', quantity: 0 },
    { started, personalStorage: storage },
  )
  expect(written.ok).toBe(true)
  if (!written.ok) {
    return
  }
  rememberAppSession({
    catalog: written.started.catalog,
    language: written.started.language,
    personalState: written.started.personalState,
  })

  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const banana = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')
  expect(banana?.stockAppearance).toBe('out-of-stock')
})

test('RF-PM-06a.10 e CA-PM-06a.7 feliz: o id da lista abre a ficha no Runtime', async () => {
  await startSeed()
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const itemId = ben.gifts.groups.flatMap((group) => group.items).find((row) => row.itemId === 'banana')
    ?.itemId
  const sheet = getItem({ itemId: itemId ?? '', language: 'pt-BR' })
  expect(sheet.ok).toBe(true)
  if (!sheet.ok) {
    return
  }
  expect(sheet.item.id).toBe('banana')
  expect(sheet.item.giftPreferences.some((row) => row.npcId === 'ben')).toBe(true)
})

test('RF-PM-06a.10 falha: item inexistente não abre ficha a partir da lista', async () => {
  await startSeed()
  expect(getItem({ itemId: 'item-que-nao-existe', language: 'pt-BR' }).ok).toBe(false)
})

test('RF-PM-06a.13 e CA-PM-06a.9 feliz: Runtime avisa só o NPC pendente, não o preservado nem o grau confirmado', async () => {
  const { started } = await startSeed()
  const benTerm = started.catalog.terms.find((entry) => entry.id === 'ben')
  const pendingTerm = { id: 'npc-example', kind: 'npc', nameEn: 'Example NPC', namePtBr: null, ptBrStatus: 'unconfirmed', sourceId: 'wiki-official-gifts' } as const
  const loveTerm = started.catalog.terms.find((entry) => entry.id === 'gift-grade-love')
  expect(benTerm && loveTerm).toBeTruthy()

  const benName = resolveTermDisplayName(benTerm!, 'pt-BR')
  expect(benName.text).toBe('Ben')
  expect(displayNameWarningVisible(benName)).toBe(false)

  const pendingName = resolveTermDisplayName(pendingTerm, 'pt-BR')
  expect(pendingName.text).toBe('Example NPC')
  expect(displayNameWarningVisible(pendingName)).toBe(true)

  const loveName = resolveTermDisplayName(loveTerm!, 'pt-BR')
  expect(loveName.text).toBe('Adora')
  expect(displayNameWarningVisible(loveName)).toBe(false)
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

test('RF-PM-06a.16 feliz: opção wiki mostra Ben ama banana', async () => {
  await startSeed(savedState({ giftScope: 'wiki', knownGiftFacts: [] }))
  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  expect(banana.ok).toBe(true)
  if (!banana.ok) {
    return
  }
  expect(banana.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(
    true,
  )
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

test('RF-PM-06a.19 falha: importar arquivo inválido mantém a escolha atual', async () => {
  const { started, storage } = await startSeed()
  expect(getGiftScope(started)).toBe('wiki')
  const imported = importPlayerState('não é json', { personalStorage: storage })
  expect(imported.ok).toBe(false)

  clearAppSession()
  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)
  if (!reloaded.ok) {
    return
  }
  expect(getGiftScope(reloaded)).toBe('wiki')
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
  expect(banana.item.giftPreferences.some((row) => row.npcId === 'ben' && row.grade === 'love')).toBe(
    true,
  )
})

test('RF-PM-06a.21 feliz: a ficha aberta pelo id da lista continua disponível para voltar a Presentes', async () => {
  await startSeed()
  const ben = getNpcGifts({ npcId: 'ben', language: 'pt-BR' })
  expect(ben.ok).toBe(true)
  if (!ben.ok) {
    return
  }
  const itemId = ben.gifts.groups.flatMap((group) => group.items)[0]?.itemId
  expect(itemId).toBeTruthy()
  expect(getItem({ itemId: itemId!, language: 'pt-BR' }).ok).toBe(true)
  expect(getNpcGifts({ npcId: 'ben', language: 'pt-BR' }).ok).toBe(true)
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
  expect(setGiftScope).toBeTypeOf('function')
  expect(calls).toEqual([])
})
