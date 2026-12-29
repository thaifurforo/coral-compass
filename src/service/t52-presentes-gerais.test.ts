import { readFileSync } from 'node:fs'
import { expect, test, vi } from 'vitest'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { universalGiftMessage } from '../config/gift.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { loadCatalog } from './catalog-load.ts'
import { getNpcGifts, giftPreferencesForItem, listGiftNpcs } from './gift-consult.ts'
import { buildItemListIndexes, matchesIngredientGroupFilter } from './item-list.ts'
import { listPublishedIngredientGroupOptions } from './item-list-options.ts'

vi.mock('../config/gift.ts', async (importOriginal) => ({
  ...await importOriginal<typeof import('../config/gift.ts')>(),
  GIFT_KNOWLEDGE_FROM_SAVE_ENABLED: true,
}))

const seed = readFileSync(new URL('../../catalog/catalog.json', import.meta.url), 'utf8')
const reader = (raw: string) => ({ readCatalogText: async () => raw })
const state: PlayerState = {
  schemaVersion: PERSONAL_SCHEMA_VERSION, language: 'pt-BR', day: null, season: null, year: null,
  townRank: null, greenhouseUnlocked: false, oceanFarmUnlocked: false, inventory: {}, ownedUtensils: [],
  ownedMachines: [], masteryLevels: emptyMasteryLevels(), museumMarks: {}, offeringMarks: {}, preferences: {},
  giftScope: 'wiki', knownGiftFacts: [],
}

async function catalog() {
  const result = await loadCatalog(reader(seed))
  if (!result.ok) throw new Error(result.error.message)
  return result.catalog
}

test('CA-REF.15: a chave exata revela apenas um par e não revela neutro nem curinga', async () => {
  const document = await catalog()
  const personalState: PlayerState = {
    ...state, giftScope: 'save-known',
    knownGiftFacts: ['ben:almond-flour:like', 'olan:almond-flour:neutral', '*:almond-flour:like', 'gort:*:like'],
  }
  const input = { catalog: document, language: 'pt-BR' as const, personalState }
  const item = giftPreferencesForItem({ ...input, itemId: 'almond-flour' })
  expect(item.giftUniversal).toBeNull()
  expect(item.preferences.map(({ npcId, grade }) => [npcId, grade])).toEqual([['ben', 'like']])
  const ben = getNpcGifts({ ...input, npcId: 'ben' })
  expect(ben.ok && ben.gifts.groups[0]?.universalItems.map((row) => row.itemId)).toEqual(['almond-flour'])
  for (const npcId of ['gort', 'olan']) {
    const result = getNpcGifts({ ...input, npcId })
    expect(result.ok && result.gifts.groups).toEqual([])
  }
})

test('CA-PRE.1 e CA-PRE.5: resumo agrupa os graus e só lista exceções visíveis', async () => {
  const document = await catalog()
  const input = { catalog: document, language: 'pt-BR' as const, personalState: state }
  const almond = giftPreferencesForItem({ ...input, itemId: 'almond-flour' })
  expect(almond.giftUniversal?.message).toBe('Todos gostam, exceto Emily, Olan e Sunny')
  expect(almond.preferences.map(({ npcId }) => npcId)).toEqual(['sunny', 'emily'])
  expect(giftPreferencesForItem({ ...input, itemId: 'ball-of-goop' }).giftUniversal?.message).toBe('Todos gostam')
  const beer = giftPreferencesForItem({ ...input, itemId: 'beer' })
  expect(beer.giftUniversal).toBeNull()
  expect(beer.preferences.find(({ npcId }) => npcId === 'gort')?.grade).toBe('like')
  expect(beer.preferences.find(({ npcId }) => npcId === 'archie')?.grade).toBe('hate')
  const pear = giftPreferencesForItem({ ...input, itemId: 'pear-juice' })
  expect(pear.giftUniversal?.exceptionNames).toContain('Gort')
  expect(pear.preferences.some(({ npcId }) => npcId === 'gort')).toBe(false)
  const barley = giftPreferencesForItem({ ...input, itemId: 'barley' })
  expect(barley.giftUniversal?.grade).toBe('like')
  expect(barley.preferences.find(({ npcId }) => npcId === 'gort')?.grade).toBe('dislike')
})

test('RF-PRE.3: as duas consultas expõem os mesmos pares visíveis em todo o catálogo', async () => {
  const document = await catalog()
  const input = { catalog: document, language: 'en' as const, personalState: state }
  const npcs = listGiftNpcs(document, 'en')
  const byNpc = new Map<string, string>()
  for (const npc of npcs) {
    const result = getNpcGifts({ ...input, npcId: npc.id })
    if (!result.ok) throw new Error(result.error.message)
    for (const group of result.gifts.groups) {
      for (const item of [...group.items, ...group.universalItems]) {
        const key = `${npc.id}:${item.itemId}`
        if (byNpc.has(key)) throw new Error(`Presente duplicado na aba: ${key}`)
        byNpc.set(key, group.grade)
      }
    }
  }
  const byItem = new Map<string, string>()
  for (const item of document.items) {
    const { preferences, giftUniversal } = giftPreferencesForItem({ ...input, itemId: item.id })
    if (giftUniversal) {
      const excluded = new Set(giftUniversal.exceptionNames)
      for (const npc of npcs) {
        if (!excluded.has(npc.displayName.text)) byItem.set(`${npc.id}:${item.id}`, giftUniversal.grade)
      }
    }
    for (const row of preferences) {
      const key = `${row.npcId}:${item.id}`
      if (byItem.has(key)) throw new Error(`Presente duplicado na ficha: ${key}`)
      byItem.set(key, row.grade)
    }
  }
  expect(byNpc.size).toBe(55_922)
  expect(byItem.size).toBe(byNpc.size)
  expect([...byNpc].filter(([key, grade]) => byItem.get(key) !== grade)).toEqual([])
})

test('P-PRE2: item só em grupo de presentes aparece em Sem grupo', async () => {
  const document = await catalog()
  const giftOnlyIds = new Set(document.ingredientGroups.filter((group) => group.giftOnly).map(({ id }) => id))
  const ordinaryIds = new Set(document.ingredientGroupMembers.filter(({ groupId }) => !giftOnlyIds.has(groupId)).map(({ itemId }) => itemId))
  const member = document.ingredientGroupMembers.find(({ itemId, groupId }) => giftOnlyIds.has(groupId) && !ordinaryIds.has(itemId))
  if (!member) throw new Error('Faltou um membro exclusivo de presentes no catálogo.')
  const indexes = buildItemListIndexes(document)
  expect(matchesIngredientGroupFilter(member.itemId, 'no-group', indexes)).toBe(true)
  expect(matchesIngredientGroupFilter(member.itemId, member.groupId, indexes)).toBe(false)
  expect(listPublishedIngredientGroupOptions(document, 'pt-BR')).toHaveLength(32)
})

test('CA-REF.5: versão anterior continua legível quando solicitada e gerais sobrepostas são recusadas', async () => {
  const original = JSON.parse(seed)
  const legacy = {
    ...original,
    manifest: { ...original.manifest, catalogVersion: 'mvp-0.8.8' },
    giftPreferences: [{ npcId: 'ben', itemId: 'banana', grade: 'love', sourceId: 'wiki-banana' }],
    giftUniversalPreferences: undefined,
  }
  expect(await loadCatalog(reader(JSON.stringify(legacy)))).toMatchObject({ ok: false, error: { code: 'version-mismatch' } })
  const result = await loadCatalog(reader(JSON.stringify(legacy)), 'mvp-0.8.8')
  expect(result).toMatchObject({ ok: true, catalog: { giftUniversalPreferences: [], giftPreferences: legacy.giftPreferences } })
  original.giftUniversalPreferences.push(original.giftUniversalPreferences[0])
  expect(await loadCatalog(reader(JSON.stringify(original)))).toMatchObject({ ok: false, error: { code: 'invalid' } })
})

test('o loader valida as chaves por variante e a integridade dos membros de grupo', async () => {
  const fixture = () => JSON.parse(seed)
  const scoped = { itemId: 'banana', grade: 'neutral', sourceId: 'wiki-banana', excludedNpcIds: ['gort'] }
  const fact = { npcId: 'ben', itemId: 'banana', grade: 'love', sourceId: 'wiki-banana', kind: 'own' }
  const block = { npcId: 'gort', itemId: 'banana', reason: 'Conflito confirmado' }
  const setup = () => ({
    ...fixture(), giftUniversalPreferences: [scoped], giftPreferences: [fact, block],
  })
  expect((await loadCatalog(reader(JSON.stringify(setup())))).ok).toBe(true)
  for (const wrong of [
    { giftUniversalPreferences: [{ ...scoped, excludedNPCIds: ['gort'] }] },
    { giftUniversalPreferences: [{ ...scoped, npcIds: ['ben'] }] },
    { giftPreferences: [{ ...fact, reason: 'Incompatível' }] },
    { giftPreferences: [{ ...fact, kind: undefined }] },
    { giftPreferences: [{ ...block, grade: null }] },
    { giftPreferences: [{ ...block, sourceId: 'wiki-banana' }] },
    { giftPreferences: [{ ...block, kind: 'own' }] },
  ]) {
    expect((await loadCatalog(reader(JSON.stringify({ ...setup(), ...wrong })))).ok).toBe(false)
  }
  for (const groupId of ['gift-jam', 'any-fish']) {
    const original = setup()
    const member = original.ingredientGroupMembers.find((row: { groupId: string }) => row.groupId === groupId)
    for (const row of [member, { groupId, itemId: 'fora-do-catalogo' }]) {
      const candidate = { ...original, ingredientGroupMembers: [...original.ingredientGroupMembers, row] }
      expect((await loadCatalog(reader(JSON.stringify(candidate)))).ok).toBe(false)
    }
  }
})

test('os quatro resumos têm texto de interface nos dois idiomas', () => {
  const grades = ['love', 'like', 'dislike', 'hate'] as const
  expect(grades.map((grade) => universalGiftMessage('pt-BR', grade, [])))
    .toEqual(['Todos amam', 'Todos gostam', 'Todos não gostam', 'Todos odeiam'])
  expect(grades.map((grade) => universalGiftMessage('en', grade, ['Ben'])))
    .toEqual(['Everyone loves it, except Ben', 'Everyone likes it, except Ben', 'Everyone dislikes it, except Ben', 'Everyone hates it, except Ben'])
})
