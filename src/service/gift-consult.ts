import {
  DEFAULT_GIFT_SCOPE, GIFT_KNOWLEDGE_FROM_SAVE_ENABLED, giftFactKey,
  giftSaveReadingNotice, universalGiftMessage,
} from '../config/gift.ts'
import {
  GIFT_PREFERENCE_GRADES as GRADE_ORDER,
  type AppLanguage, type CatalogDocument, type CatalogGiftGrade, type DisplayName, type GameTerm,
  type GiftPreferenceGrade, type GiftPreferenceKind, type GiftSaveReadingNotice, type GiftUniversalPreference,
  type GetNpcGiftsResult, type ItemGiftPreference, type ItemGiftUniversal, type NpcGiftGroup,
  type NpcGiftListItem, type NpcListEntry,
} from '../types/catalog.ts'
import type { GiftScope, PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { displayGameIcon } from './game-icon.ts'

export const UNKNOWN_NPC_MESSAGE = 'O NPC não está no catálogo.'

function groupBy<T>(rows: T[], keyFor: (row: T) => string): Map<string, T[]> {
  const groups = new Map<string, T[]>()
  for (const row of rows) {
    const key = keyFor(row)
    const previous = groups.get(key)
    if (previous) previous.push(row)
    else groups.set(key, [row])
  }
  return groups
}

function buildIndexes(catalog: CatalogDocument) {
  return {
    items: new Map(catalog.items.map((item) => [item.id, item])),
    npcs: new Map((catalog.npcs ?? []).map((npc) => [npc.id, npc])),
    terms: new Map(catalog.terms.map((term) => [term.id, term])),
    icons: new Map(catalog.icons.map((icon) => [icon.termId, icon])),
    pairsByNpc: groupBy(catalog.giftPreferences ?? [], (row) => row.npcId),
    pairsByItem: groupBy(catalog.giftPreferences ?? [], (row) => row.itemId),
    generalByItem: groupBy(catalog.giftUniversalPreferences ?? [], (row) => row.itemId),
  }
}

type GiftIndexes = ReturnType<typeof buildIndexes>
const indexesByCatalog = new WeakMap<CatalogDocument, GiftIndexes>()

function indexesFor(catalog: CatalogDocument) {
  const cached = indexesByCatalog.get(catalog)
  if (cached) return cached
  const indexes = buildIndexes(catalog)
  indexesByCatalog.set(catalog, indexes)
  return indexes
}

function displayForTerm(terms: Map<string, GameTerm>, id: string, language: AppLanguage): DisplayName {
  const term = terms.get(id)
  return term ? resolveDisplayName(term, language) : { text: id, language, ptBrConfirmed: false, ptBrResolved: false }
}

function saveReadingNotice(language: AppLanguage): GiftSaveReadingNotice {
  return { message: giftSaveReadingNotice(language), language }
}

function shouldShowSaveReadingNotice(scope: GiftScope): boolean {
  return scope === 'save-known' && !GIFT_KNOWLEDGE_FROM_SAVE_ENABLED
}

function isVisibleGrade(grade: CatalogGiftGrade | null): grade is GiftPreferenceGrade {
  return grade !== null && GRADE_ORDER.includes(grade as GiftPreferenceGrade)
}

function appliesToNpc(general: GiftUniversalPreference, npcId: string): boolean {
  return general.npcIds ? general.npcIds.includes(npcId) : !general.excludedNpcIds?.includes(npcId)
}

type ResolvedGift = { grade: CatalogGiftGrade | null; kind: GiftPreferenceKind }

function effectiveGift(indexes: GiftIndexes, npcId: string, itemId: string, override?: ResolvedGift): ResolvedGift | undefined {
  if (override) return override
  const general = indexes.generalByItem.get(itemId)?.find((row) => appliesToNpc(row, npcId))
  return general && { grade: general.grade, kind: 'general' }
}

function nameOrder(language: AppLanguage) {
  const collator = new Intl.Collator(language, { sensitivity: 'base' })
  return (leftName: string, rightName: string, leftId: string, rightId: string) =>
    collator.compare(leftName, rightName) || leftId.localeCompare(rightId)
}

export function defaultGiftPersonalFields(): Pick<PlayerState, 'giftScope' | 'knownGiftFacts'> {
  return { giftScope: DEFAULT_GIFT_SCOPE, knownGiftFacts: [] }
}

export function normalizeGiftScope(value: unknown): GiftScope {
  return value === 'save-known' ? 'save-known' : DEFAULT_GIFT_SCOPE
}

export function readKnownGiftFacts(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
    return null
  }
  return [...value]
}

export function giftPreferencesForItem({ catalog, itemId, language, personalState }: {
  catalog: CatalogDocument
  itemId: string
  language: AppLanguage
  personalState: PlayerState
}): { preferences: ItemGiftPreference[]; giftUniversal: ItemGiftUniversal | null; giftSaveReadingNotice: GiftSaveReadingNotice | null } {
  const indexes = indexesFor(catalog)
  if (!indexes.items.has(itemId)) return { preferences: [], giftUniversal: null, giftSaveReadingNotice: null }
  if (shouldShowSaveReadingNotice(personalState.giftScope)) {
    return { preferences: [], giftUniversal: null, giftSaveReadingNotice: saveReadingNotice(language) }
  }

  const known = personalState.giftScope === 'save-known' ? new Set(personalState.knownGiftFacts) : null
  const overrides = new Map((indexes.pairsByItem.get(itemId) ?? []).map((row) => [row.npcId, row]))
  const visible = new Map<string, ItemGiftPreference>()
  const generalCounts = new Map<GiftPreferenceGrade, number>()
  for (const npc of indexes.npcs.values()) {
    const override = overrides.get(npc.id)
    const gift = effectiveGift(indexes, npc.id, itemId, override && { grade: override.grade, kind: override.kind ?? 'own' })
    if (!gift || !isVisibleGrade(gift.grade) || (known && !known.has(giftFactKey(npc.id, itemId, gift.grade)))) continue
    visible.set(npc.id, {
      npcId: npc.id, npcName: displayForTerm(indexes.terms, npc.termId, language), grade: gift.grade,
      gradeName: displayForTerm(indexes.terms, `gift-grade-${gift.grade}`, language),
    })
    if (gift.kind === 'general') generalCounts.set(gift.grade, (generalCounts.get(gift.grade) ?? 0) + 1)
  }

  const order = nameOrder(language)
  const mostGeneral = [...GRADE_ORDER].sort((a, b) => (generalCounts.get(b) ?? 0) - (generalCounts.get(a) ?? 0))[0]
  const canSummarize = !known && (generalCounts.get(mostGeneral) ?? 0) > 1
  const exceptions = canSummarize
    ? [...indexes.npcs.values()].filter(({ id }) => visible.get(id)?.grade !== mostGeneral)
      .map(({ id, termId }) => ({ id, name: displayForTerm(indexes.terms, termId, language).text }))
      .sort((a, b) => order(a.name, b.name, a.id, b.id)).map(({ name }) => name)
    : []
  const giftUniversal = canSummarize ? {
    grade: mostGeneral, gradeName: displayForTerm(indexes.terms, `gift-grade-${mostGeneral}`, language),
    exceptionNames: exceptions, message: universalGiftMessage(language, mostGeneral, exceptions),
  } : null
  const preferences = [...visible.values()].filter((row) => !giftUniversal || row.grade !== giftUniversal.grade)
    .sort((left, right) => GRADE_ORDER.indexOf(left.grade) - GRADE_ORDER.indexOf(right.grade)
      || order(left.npcName.text, right.npcName.text, left.npcId, right.npcId))
  return { preferences, giftUniversal, giftSaveReadingNotice: null }
}

export function getNpcGifts({ catalog, npcId, language, personalState }: {
  catalog: CatalogDocument
  npcId: string
  language: AppLanguage
  personalState: PlayerState
}): GetNpcGiftsResult {
  const indexes = indexesFor(catalog)
  const npc = indexes.npcs.get(npcId)
  if (!npc) return { ok: false, error: { message: UNKNOWN_NPC_MESSAGE } }

  const npcName = displayForTerm(indexes.terms, npc.termId, language)
  if (shouldShowSaveReadingNotice(personalState.giftScope)) {
    return { ok: true, gifts: { npcId, npcName, groups: [], giftSaveReadingNotice: saveReadingNotice(language) } }
  }
  const known = personalState.giftScope === 'save-known' ? new Set(personalState.knownGiftFacts) : null
  const overrides = new Map((indexes.pairsByNpc.get(npcId) ?? []).map((row) => [row.itemId, row]))
  const order = nameOrder(language)
  const groups = GRADE_ORDER.map((grade): NpcGiftGroup => ({
    grade, gradeName: displayForTerm(indexes.terms, `gift-grade-${grade}`, language), items: [], universalItems: [],
  }))
  for (const itemId of new Set([...overrides.keys(), ...indexes.generalByItem.keys()])) {
    const item = indexes.items.get(itemId)
    const override = overrides.get(itemId)
    const gift = effectiveGift(indexes, npcId, itemId, override && { grade: override.grade, kind: override.kind ?? 'own' })
    if (!item || !gift || !isVisibleGrade(gift.grade) || (known && !known.has(giftFactKey(npcId, itemId, gift.grade)))) continue
    const quantity = personalState.inventory[itemId] ?? 0
    const listItem: NpcGiftListItem = {
      itemId, quantity,
      displayName: displayForTerm(indexes.terms, item.termId, language),
      icon: displayGameIcon(indexes.icons.get(item.termId)),
      stockAppearance: quantity > 0 ? 'in-stock' : 'out-of-stock',
    }
    const group = groups[GRADE_ORDER.indexOf(gift.grade)]
    if (gift.kind === 'general') group.universalItems.push(listItem)
    else group.items.push(listItem)
  }
  const orderItems = (a: NpcGiftListItem, b: NpcGiftListItem) => order(a.displayName.text, b.displayName.text, a.itemId, b.itemId)
  for (const group of groups) {
    group.items.sort(orderItems)
    group.universalItems.sort(orderItems)
  }
  return {
    ok: true,
    gifts: { npcId, npcName, groups: groups.filter((group) => group.items.length || group.universalItems.length), giftSaveReadingNotice: null },
  }
}

export function listGiftNpcs(catalog: CatalogDocument, language: AppLanguage): NpcListEntry[] {
  const indexes = indexesFor(catalog)
  const order = nameOrder(language)
  return [...indexes.npcs.values()].map(({ id, termId }) => ({
    id, displayName: displayForTerm(indexes.terms, termId, language),
  })).sort((a, b) => order(a.displayName.text, b.displayName.text, a.id, b.id))
}
