import {
  DEFAULT_GIFT_SCOPE,
  GIFT_KNOWLEDGE_FROM_SAVE_ENABLED,
  giftFactKey,
  giftSaveReadingNotice,
} from '../config/gift.ts'
import {
  GIFT_PREFERENCE_GRADES,
  type AppLanguage,
  type CatalogDocument,
  type CatalogNpc,
  type GiftPreferenceGrade,
  type GiftSaveReadingNotice,
  type GetNpcGiftsResult,
  type ItemGiftPreference,
  type NpcGiftGroup,
  type NpcGiftListItem,
  type NpcListEntry,
} from '../types/catalog.ts'

const GRADE_ORDER = GIFT_PREFERENCE_GRADES
import type { GiftScope, PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'

export const UNKNOWN_NPC_MESSAGE = 'O NPC não está no catálogo.'

function termById(catalog: CatalogDocument, termId: string) {
  return catalog.terms.find((term) => term.id === termId)
}

function displayForTerm(catalog: CatalogDocument, termId: string, language: AppLanguage) {
  const term = termById(catalog, termId)
  if (!term) {
    return { text: termId, language, ptBrConfirmed: false, ptBrResolved: false }
  }
  return resolveDisplayName(term, language)
}

function iconForTerm(catalog: CatalogDocument, termId: string) {
  return resolveGameIcon(termId, catalog.icons)
}

function knownFactKeys(state: PlayerState): Set<string> {
  return new Set(state.knownGiftFacts)
}

function saveReadingNotice(language: AppLanguage): GiftSaveReadingNotice {
  return { message: giftSaveReadingNotice(language), language }
}

function shouldShowSaveReadingNotice(scope: GiftScope): boolean {
  return scope === 'save-known' && !GIFT_KNOWLEDGE_FROM_SAVE_ENABLED
}

function preferenceVisible(
  state: PlayerState,
  npcId: string,
  itemId: string,
  grade: GiftPreferenceGrade,
): boolean {
  if (shouldShowSaveReadingNotice(state.giftScope)) {
    return false
  }
  if (state.giftScope === 'wiki') {
    return true
  }
  return knownFactKeys(state).has(giftFactKey(npcId, itemId, grade))
}

function catalogItemIds(catalog: CatalogDocument): Set<string> {
  return new Set(catalog.items.map((entry) => entry.id))
}

function npcById(catalog: CatalogDocument, npcId: string): CatalogNpc | undefined {
  return catalog.npcs?.find((entry) => entry.id === npcId)
}

function gradeDisplayName(catalog: CatalogDocument, grade: GiftPreferenceGrade, language: AppLanguage) {
  return displayForTerm(catalog, `gift-grade-${grade}`, language)
}

function isNamedGiftGrade(grade: string): grade is GiftPreferenceGrade {
  return (GRADE_ORDER as readonly string[]).includes(grade)
}

export function defaultGiftPersonalFields(): Pick<PlayerState, 'giftScope' | 'knownGiftFacts'> {
  return {
    giftScope: DEFAULT_GIFT_SCOPE,
    knownGiftFacts: [],
  }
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

export function giftPreferencesForItem(input: {
  catalog: CatalogDocument
  itemId: string
  language: AppLanguage
  personalState: PlayerState
}): { preferences: ItemGiftPreference[]; giftSaveReadingNotice: GiftSaveReadingNotice | null } {
  const itemIds = catalogItemIds(input.catalog)
  if (!itemIds.has(input.itemId)) {
    return { preferences: [], giftSaveReadingNotice: null }
  }

  if (shouldShowSaveReadingNotice(input.personalState.giftScope)) {
    return {
      preferences: [],
      giftSaveReadingNotice: saveReadingNotice(input.language),
    }
  }

  const npcs = new Map((input.catalog.npcs ?? []).map((npc) => [npc.id, npc]))
  const preferences: ItemGiftPreference[] = []

  for (const row of input.catalog.giftPreferences ?? []) {
    if (row.itemId !== input.itemId || !itemIds.has(row.itemId)) {
      continue
    }
    if (!isNamedGiftGrade(row.grade)) {
      continue
    }
    const npc = npcs.get(row.npcId)
    if (!npc) {
      continue
    }
    if (!preferenceVisible(input.personalState, row.npcId, row.itemId, row.grade)) {
      continue
    }

    preferences.push({
      npcId: row.npcId,
      npcName: displayForTerm(input.catalog, npc.termId, input.language),
      grade: row.grade,
      gradeName: gradeDisplayName(input.catalog, row.grade, input.language),
    })
  }

  preferences.sort((left, right) => {
    const gradeDelta = GRADE_ORDER.indexOf(left.grade) - GRADE_ORDER.indexOf(right.grade)
    if (gradeDelta !== 0) {
      return gradeDelta
    }
    const nameDelta = left.npcName.text.localeCompare(right.npcName.text, input.language, {
      sensitivity: 'base',
    })
    if (nameDelta !== 0) {
      return nameDelta
    }
    return left.npcId.localeCompare(right.npcId)
  })

  return { preferences, giftSaveReadingNotice: null }
}

function stockAppearance(quantity: number): NpcGiftListItem['stockAppearance'] {
  return quantity > 0 ? 'in-stock' : 'out-of-stock'
}

function itemRow(
  catalog: CatalogDocument,
  itemId: string,
  language: AppLanguage,
  quantity: number,
): NpcGiftListItem | null {
  const item = catalog.items.find((entry) => entry.id === itemId)
  if (!item) {
    return null
  }

  return {
    itemId,
    displayName: displayForTerm(catalog, item.termId, language),
    icon: iconForTerm(catalog, item.termId),
    quantity,
    stockAppearance: stockAppearance(quantity),
  }
}

export function getNpcGifts(input: {
  catalog: CatalogDocument
  npcId: string
  language: AppLanguage
  personalState: PlayerState
}): GetNpcGiftsResult {
  const npc = npcById(input.catalog, input.npcId)
  if (!npc) {
    return { ok: false, error: { message: UNKNOWN_NPC_MESSAGE } }
  }

  const npcName = displayForTerm(input.catalog, npc.termId, input.language)

  if (shouldShowSaveReadingNotice(input.personalState.giftScope)) {
    return {
      ok: true,
      gifts: {
        npcId: input.npcId,
        npcName,
        groups: [],
        giftSaveReadingNotice: saveReadingNotice(input.language),
      },
    }
  }

  const itemIds = catalogItemIds(input.catalog)
  const grouped = new Map<GiftPreferenceGrade, NpcGiftListItem[]>()

  for (const grade of GRADE_ORDER) {
    grouped.set(grade, [])
  }

  for (const row of input.catalog.giftPreferences ?? []) {
    if (row.npcId !== input.npcId || !itemIds.has(row.itemId)) {
      continue
    }
    if (!isNamedGiftGrade(row.grade)) {
      continue
    }
    if (!preferenceVisible(input.personalState, row.npcId, row.itemId, row.grade)) {
      continue
    }

    const quantity = input.personalState.inventory[row.itemId] ?? 0
    const listItem = itemRow(input.catalog, row.itemId, input.language, quantity)
    if (!listItem) {
      continue
    }
    grouped.get(row.grade)?.push(listItem)
  }

  const groups: NpcGiftGroup[] = []
  for (const grade of GRADE_ORDER) {
    const items = grouped.get(grade) ?? []
    if (items.length === 0) {
      continue
    }
    items.sort((left, right) => {
      const nameDelta = left.displayName.text.localeCompare(right.displayName.text, input.language, {
        sensitivity: 'base',
      })
      if (nameDelta !== 0) {
        return nameDelta
      }
      return left.itemId.localeCompare(right.itemId)
    })
    groups.push({
      grade,
      gradeName: gradeDisplayName(input.catalog, grade, input.language),
      items,
    })
  }

  return {
    ok: true,
    gifts: {
      npcId: input.npcId,
      npcName,
      groups,
      giftSaveReadingNotice: null,
    },
  }
}

export function listGiftNpcs(catalog: CatalogDocument, language: AppLanguage): NpcListEntry[] {
  const entries: NpcListEntry[] = []

  for (const npc of catalog.npcs ?? []) {
    entries.push({
      id: npc.id,
      displayName: displayForTerm(catalog, npc.termId, language),
    })
  }

  entries.sort((left, right) => {
    const nameDelta = left.displayName.text.localeCompare(right.displayName.text, language, {
      sensitivity: 'base',
    })
    if (nameDelta !== 0) {
      return nameDelta
    }
    return left.id.localeCompare(right.id)
  })

  return entries
}