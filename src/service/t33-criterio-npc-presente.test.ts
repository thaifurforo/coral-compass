import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { EXPECTED_CATALOG_VERSION } from '../config/app.ts'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogReader, GiftPreferenceGrade } from '../types/catalog.ts'
import { loadCatalog } from './catalog-load.ts'
import { resolveDisplayName } from './display-name.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')
const publishedText = readFileSync(join(seedRoot, 'catalog.json'), 'utf8')

const GRADES: GiftPreferenceGrade[] = ['love', 'like', 'dislike', 'hate']

type CatalogJson = {
  manifest: { catalogVersion: string; generatedAt: string }
  sources: Array<{ id: string; kind?: string; url?: string }>
  terms: Array<{
    id: string
    kind: string
    nameEn: string
    namePtBr: string | null
    ptBrStatus: string
    sourceId: string
    ptBrSourceId?: string
  }>
  items: Array<{ id: string; termId: string }>
  npcs?: Array<{ id: string; termId: string }>
  giftPreferences?: Array<{ npcId: string; itemId: string; grade: string; sourceId: string }>
  fieldTraces: Array<{
    entityKind: string
    entityId: string
    fieldName: string
    sourceId: string
  }>
  wikiDivergences?: Array<{ itemId: string; fieldName: string }>
}

const published = JSON.parse(publishedText) as CatalogJson

function clonePublished(): CatalogJson {
  return JSON.parse(publishedText) as CatalogJson
}

function readerOf(catalog: CatalogJson): CatalogReader {
  return {
    async readCatalogText() {
      return JSON.stringify(catalog)
    },
  }
}

function namesByGrade(itemId: string): Record<string, string[]> {
  const terms = new Map(published.terms.map((term) => [term.id, term]))
  const npcs = new Map((published.npcs ?? []).map((npc) => [npc.id, npc]))
  const grouped: Record<string, string[]> = { love: [], like: [], dislike: [], hate: [] }
  for (const row of published.giftPreferences ?? []) {
    if (row.itemId !== itemId) {
      continue
    }
    const term = terms.get(npcs.get(row.npcId)?.termId ?? '')
    grouped[row.grade] = grouped[row.grade] ?? []
    grouped[row.grade].push(term?.nameEn ?? row.npcId)
  }
  for (const grade of Object.keys(grouped)) {
    grouped[grade].sort()
  }
  return grouped
}

function namedGradesMatch(
  itemId: string,
  expected: Partial<Record<GiftPreferenceGrade, string[]>>,
): string[] {
  const actual = namesByGrade(itemId)
  const mismatches: string[] = []
  for (const grade of GRADES) {
    const wanted = [...(expected[grade] ?? [])].sort()
    const got = actual[grade] ?? []
    if (JSON.stringify(got) !== JSON.stringify(wanted)) {
      mismatches.push(`${itemId}.${grade}: catálogo ${got.join(',') || '(vazio)'}; esperado ${wanted.join(',') || '(vazio)'}`)
    }
  }
  return mismatches
}

test('CA-PM-06a.2 feliz: a carga publica NPCs e preferências na versão esperada', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(seedRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  expect(loaded.catalog.manifest.catalogVersion).toBe('mvp-0.8.8')
  expect(EXPECTED_CATALOG_VERSION).toBe('mvp-0.8.8')
  expect(loaded.catalog.npcs?.length).toBeGreaterThan(0)
  expect(loaded.catalog.giftPreferences?.length).toBeGreaterThan(0)
})

test('RF-PM-06a.1 e CA-PM-06a.2 feliz: banana e nabo publicam os graus nomeados da conferência', () => {
  expect(namedGradesMatch('banana', {
    love: ['Ben'],
    dislike: ['Leah', 'Macy'],
    hate: ['Connor', 'Nina', 'Walter'],
  })).toEqual([])
  expect(namedGradesMatch('turnip', {
    like: ['Aaliyah', 'Eva', 'Scott'],
    dislike: ['Raj', 'Sam'],
  })).toEqual([])
  expect(namedGradesMatch('cauliflower', {
    love: ['Betty'],
    dislike: ['Eva', 'Leah', 'Raj', 'Scott'],
  })).toEqual([])
})

test('RF-PM-06a.2 feliz: cada preferência publicada aponta para coralisland.wiki', () => {
  const sources = new Map(published.sources.map((source) => [source.id, source]))
  expect(published.giftPreferences?.length).toBeGreaterThan(0)
  for (const row of published.giftPreferences ?? []) {
    const source = sources.get(row.sourceId)
    expect(source, `${row.npcId}:${row.itemId}`).toBeTruthy()
    expect(source?.kind, row.sourceId).toBe('wiki')
    expect(source?.url?.startsWith('https://coralisland.wiki/'), row.sourceId).toBe(true)
    expect(source?.url?.includes('fandom.com'), row.sourceId).toBe(false)
  }
})

test('RF-PM-06a.2 falha: Fandom não é fonte da preferência publicada', () => {
  const sources = new Map(published.sources.map((source) => [source.id, source]))
  const fandomGift = (published.giftPreferences ?? []).filter((row) => {
    const url = sources.get(row.sourceId)?.url ?? ''
    return url.includes('fandom.com')
  })
  expect(fandomGift).toEqual([])
})

test('CA-PM-06a.2 limite: divergência amostrada da Fandom, se houver, precisa de nota', () => {
  const fandomNamed: Array<{ itemId: string; expected: Partial<Record<GiftPreferenceGrade, string[]>> }> = [
    { itemId: 'banana', expected: { love: ['Ben'], dislike: ['Leah', 'Macy'], hate: ['Connor', 'Nina', 'Walter'] } },
    { itemId: 'turnip', expected: { like: ['Aaliyah', 'Eva', 'Scott'], dislike: ['Raj', 'Sam'] } },
    { itemId: 'cauliflower', expected: { love: ['Betty'], dislike: ['Eva', 'Leah', 'Raj', 'Scott'] } },
    {
      itemId: 'shrimp',
      expected: { like: ['Bree', 'Eleanor'], hate: ['Alice', 'Chaem', 'Leah', 'Millie', 'Paul', 'Randy', 'Suki'] },
    },
    {
      itemId: 'sake',
      expected: {
        love: ['Connor', 'Walter'],
        hate: ['Archie', 'Dippa', 'Jim', 'Oliver', 'Theo', 'Valentina', 'Zoe'],
      },
    },
    { itemId: 'fish-soup', expected: { hate: ['Joko'] } },
    { itemId: 'hay', expected: {} },
  ]

  const unnoted: string[] = []
  for (const sample of fandomNamed) {
    const mismatches = namedGradesMatch(sample.itemId, sample.expected)
    if (mismatches.length === 0) {
      continue
    }
    const note = published.wikiDivergences?.find(
      (entry) => entry.itemId === sample.itemId && entry.fieldName === 'giftPreference',
    )
    if (!note) {
      unnoted.push(...mismatches)
    }
  }
  expect(unnoted).toEqual([])
})

test('RF-PM-06a.3 e CA-PM-06a.3 feliz: todo NPC publicado tem presente nomeado', () => {
  const npcIds = new Set((published.npcs ?? []).map((npc) => npc.id))
  const npcsWithGift = new Set((published.giftPreferences ?? []).map((row) => row.npcId))
  expect(npcIds.size).toBeGreaterThan(0)
  expect([...npcIds].filter((id) => !npcsWithGift.has(id))).toEqual([])
  expect([...npcsWithGift].filter((id) => !npcIds.has(id))).toEqual([])
})

test('CA-PM-06a.3 falha: NPC sem presente na wiki não entra — hay só com universal não cria NPC extra', () => {
  const hayNpcs = (published.giftPreferences ?? []).filter((row) => row.itemId === 'hay')
  expect(hayNpcs).toEqual([])
  expect((published.npcs ?? []).some((npc) => npc.id === 'universal')).toBe(false)
  expect(published.terms.some((term) => term.kind === 'npc' && term.nameEn.toLowerCase() === 'universal')).toBe(
    false,
  )
})

test('CA-PM-06a.3 limite: colisão de termo publica lily-npc e preserva o item lily', () => {
  const lilyItem = published.items.find((item) => item.id === 'lily')
  const lilyTerm = published.terms.find((term) => term.id === 'lily')
  const lilyNpc = (published.npcs ?? []).find((npc) => npc.id === 'lily-npc')
  const lilyNpcTerm = published.terms.find((term) => term.id === 'lily-npc')
  expect(lilyItem).toBeTruthy()
  expect(lilyTerm?.kind).toBe('item')
  expect(lilyNpc).toBeTruthy()
  expect(lilyNpcTerm?.kind).toBe('npc')
  expect(lilyNpcTerm?.nameEn).toBe('Lily')
  expect((published.npcs ?? []).some((npc) => npc.id === 'lily')).toBe(false)
  expect((published.giftPreferences ?? []).some((row) => row.npcId === 'lily-npc')).toBe(true)
})

test('RF-PM-06a.11 e CA-PM-06a.8 feliz: só entram ama, gosta, não gosta e odeia', () => {
  const grades = new Set((published.giftPreferences ?? []).map((row) => row.grade))
  expect([...grades].sort()).toEqual(['dislike', 'hate', 'like', 'love'])
  expect(grades.has('neutral')).toBe(false)
})

test('RF-PM-06a.11 e CA-PM-06a.8 falha: neutro e universal da conferência não viram preferência', () => {
  const cauliflower = published.giftPreferences ?? []
  expect(cauliflower.some((row) => row.itemId === 'cauliflower' && (row.npcId === 'macy' || row.npcId === 'pablo'))).toBe(
    false,
  )
  expect(
    (published.giftPreferences ?? []).some((row) => row.itemId === 'shrimp' && (row.npcId === 'jim' || row.npcId === 'theo')),
  ).toBe(false)
  expect((published.giftPreferences ?? []).some((row) => row.itemId === 'banana' && row.grade === 'like')).toBe(false)
  expect((published.giftPreferences ?? []).some((row) => row.itemId === 'turnip' && row.grade === 'love')).toBe(false)
})

test('RF-PM-06a.11 limite: item sem grau nomeado fica sem rastro de presente', () => {
  const hayTraces = published.fieldTraces.filter(
    (trace) => trace.entityId === 'hay' && trace.fieldName === 'giftPreference',
  )
  expect(hayTraces).toEqual([])
  const itemsWithGift = new Set((published.giftPreferences ?? []).map((row) => row.itemId))
  expect(itemsWithGift.has('hay')).toBe(false)
  expect(itemsWithGift.has('aging-barrel')).toBe(false)
})

test('RF-PM-06a.12 feliz: toda preferência aponta para item já publicado', () => {
  const itemIds = new Set(published.items.map((item) => item.id))
  for (const row of published.giftPreferences ?? []) {
    expect(itemIds.has(row.itemId), row.itemId).toBe(true)
  }
})

test('RF-PM-06a.12 falha: a carga recusa presente cujo item não está no catálogo', async () => {
  const catalog = clonePublished()
  catalog.giftPreferences = [
    ...(catalog.giftPreferences ?? []),
    {
      npcId: 'ben',
      itemId: 'item-fora-do-catalogo',
      grade: 'love',
      sourceId: catalog.giftPreferences?.[0]?.sourceId ?? 'wiki-banana',
    },
  ]
  const loaded = await loadCatalog(readerOf(catalog))
  expect(loaded.ok).toBe(false)
})

test('RF-PM-06a.12 limite: a carga aceita catálogo sem preferências', async () => {
  const catalog = clonePublished()
  catalog.npcs = []
  catalog.giftPreferences = []
  const loaded = await loadCatalog(readerOf(catalog))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }
  expect(loaded.catalog.npcs).toEqual([])
  expect(loaded.catalog.giftPreferences).toEqual([])
})

test('RF-PM-06a.13 e CA-PM-06a.9 feliz: item e grau confirmados usam o texto do jogo; NPC preservado não avisa e pendente avisa', () => {
  const terms = new Map(published.terms.map((term) => [term.id, term]))
  const turnip = resolveDisplayName(terms.get('turnip')!, 'pt-BR')
  expect(turnip.text).toBe('Nabo')
  expect(turnip.ptBrConfirmed).toBe(true)

  const banana = resolveDisplayName(terms.get('banana')!, 'pt-BR')
  expect(banana.text).toBe('Banana')
  expect(banana.ptBrConfirmed).toBe(true)

  const ben = resolveDisplayName(terms.get('ben')!, 'pt-BR')
  expect(ben).toMatchObject({ text: 'Ben', ptBrConfirmed: false, ptBrResolved: true })

  const love = resolveDisplayName(terms.get('gift-grade-love')!, 'pt-BR')
  expect(love).toMatchObject({ text: 'Adora', ptBrConfirmed: true, ptBrResolved: true })

  const pending = resolveDisplayName({ id: 'npc-example', kind: 'npc', nameEn: 'Example NPC', namePtBr: null, ptBrStatus: 'unconfirmed', sourceId: 'wiki-official-gifts' }, 'pt-BR')
  expect(pending).toMatchObject({ text: 'Example NPC', ptBrConfirmed: false, ptBrResolved: false })
})

test('CA-PM-06a.9 falha: em inglês o aviso de pt-BR não aparece', () => {
  const terms = new Map(published.terms.map((term) => [term.id, term]))
  const ben = resolveDisplayName(terms.get('ben')!, 'en')
  expect(ben.text).toBe('Ben')
  expect(ben.language).toBe('en')
  expect(ben.ptBrConfirmed).toBe(false)

  const love = resolveDisplayName(terms.get('gift-grade-love')!, 'en')
  expect(love.text).toBe('Love')
  expect(love.language).toBe('en')
})

test('CA-PM-06a.9 limite: NPC confirmado na fixture devolve o texto do jogo', () => {
  const resolved = resolveDisplayName(
    {
      id: 'ben',
      kind: 'npc',
      nameEn: 'Ben',
      namePtBr: 'Ben-jogo',
      ptBrStatus: 'confirmed',
      sourceId: 'game-text-fixture',
    },
    'pt-BR',
  )
  expect(resolved.text).toBe('Ben-jogo')
  expect(resolved.ptBrConfirmed).toBe(true)
})

test('RF-PM-06a.13 limite: NPC ou grau confirmado no catálogo aponta para fonte do jogo', () => {
  const sources = new Map(published.sources.map((source) => [source.id, source]))
  const npcOrGrade = published.terms.filter((term) => term.kind === 'npc' || term.kind === 'gift-grade')
  expect(npcOrGrade.length).toBeGreaterThan(0)
  for (const term of npcOrGrade) {
    if (term.ptBrStatus !== 'confirmed' && term.ptBrStatus !== 'game-shows-english') {
      continue
    }
    expect(term.namePtBr, term.id).toBeTruthy()
    expect(sources.get(term.ptBrSourceId ?? term.sourceId)?.kind, term.id).toBe('game-text')
  }
})

test('CA-PM-06a.8 falha: a carga recusa grau neutro', async () => {
  const catalog = clonePublished()
  catalog.giftPreferences = [
    ...(catalog.giftPreferences ?? []),
    {
      npcId: 'ben',
      itemId: 'turnip',
      grade: 'neutral',
      sourceId: catalog.giftPreferences?.[0]?.sourceId ?? 'wiki-banana',
    },
  ]
  const loaded = await loadCatalog(readerOf(catalog))
  expect(loaded.ok).toBe(false)
})

test('CA-PM-06a.3 falha: a carga recusa preferência de NPC que não foi publicado', async () => {
  const catalog = clonePublished()
  catalog.giftPreferences = [
    ...(catalog.giftPreferences ?? []),
    {
      npcId: 'npc-sem-lista',
      itemId: 'banana',
      grade: 'love',
      sourceId: catalog.giftPreferences?.[0]?.sourceId ?? 'wiki-banana',
    },
  ]
  const loaded = await loadCatalog(readerOf(catalog))
  expect(loaded.ok).toBe(false)
})

test('CA-PM-06a.3 falha: a carga recusa NPC cujo termo não é de NPC', async () => {
  const catalog = clonePublished()
  const npc = catalog.npcs?.[0]
  expect(npc).toBeTruthy()
  const term = catalog.terms.find((entry) => entry.id === npc?.termId)
  expect(term).toBeTruthy()
  term!.kind = 'item'
  const loaded = await loadCatalog(readerOf(catalog))
  expect(loaded.ok).toBe(false)
})

test('RF-PM-06a.2 falha: a carga recusa preferência sem fonte conhecida', async () => {
  const catalog = clonePublished()
  catalog.giftPreferences = [
    ...(catalog.giftPreferences ?? []),
    {
      npcId: 'ben',
      itemId: 'turnip',
      grade: 'like',
      sourceId: 'fonte-inexistente',
    },
  ]
  const loaded = await loadCatalog(readerOf(catalog))
  expect(loaded.ok).toBe(false)
})

test('RF-PM-06a.1 limite: a carga recusa o mesmo NPC e item com dois graus', async () => {
  const catalog = clonePublished()
  const sample = catalog.giftPreferences?.[0]
  expect(sample).toBeTruthy()
  catalog.giftPreferences = [
    ...(catalog.giftPreferences ?? []),
    {
      npcId: sample!.npcId,
      itemId: sample!.itemId,
      grade: sample!.grade === 'love' ? 'hate' : 'love',
      sourceId: sample!.sourceId,
    },
  ]
  const loaded = await loadCatalog(readerOf(catalog))
  expect(loaded.ok).toBe(false)
})

test('RF-PM-06a.3 limite: npcs e giftPreferences ausentes carregam vazios e não inventam relação', async () => {
  const catalog = clonePublished()
  delete catalog.npcs
  delete catalog.giftPreferences
  const loaded = await loadCatalog(readerOf(catalog))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }
  expect(loaded.catalog.npcs).toEqual([])
  expect(loaded.catalog.giftPreferences).toEqual([])
})

test('RF-PM-06a.1 limite: os quatro graus existem como termo, e Cho Oyu entra com id hifenizado', () => {
  const gradeIds = published.terms.filter((term) => term.kind === 'gift-grade').map((term) => term.id).sort()
  expect(gradeIds).toEqual(['gift-grade-dislike', 'gift-grade-hate', 'gift-grade-like', 'gift-grade-love'])
  expect((published.npcs ?? []).some((npc) => npc.id === 'cho-oyu')).toBe(true)
  expect(published.terms.find((term) => term.id === 'cho-oyu')?.nameEn).toBe('Cho Oyu')
})
