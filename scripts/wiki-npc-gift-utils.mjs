import { slug, wikiTitleFromName } from './wiki-item-type-utils.mjs'
import { resolveWikiTitleForItem } from './item-wiki-title-overrides.mjs'

export const GIFT_GRADES = ['love', 'like', 'dislike', 'hate']

const SKIP_NPC_TOKENS = new Set(['universal', 'everyone', 'all', 'every villager', 'every character'])
const NPC_NAME_ALIASES = new Map([
  ['krakatoa', 'King Krakatoa'],
  ['king krakatoa', 'King Krakatoa'],
  ['miranjani', 'Princess Miranjani'],
  ['princess miranjani', 'Princess Miranjani'],
])

function fold(value) {
  return String(value).trim().replace(/['’]/g, "'").toLocaleLowerCase('en')
}

export function isSkippableNpcToken(name) {
  const folded = fold(name)
  return folded === '' || SKIP_NPC_TOKENS.has(folded)
}

export function resolveNpcName(nameEn) {
  const cleaned = String(nameEn || '').trim()
  return NPC_NAME_ALIASES.get(fold(cleaned)) ?? cleaned
}

export function resolveNpcId(nameEn, reservedTermIds = new Set()) {
  const cleaned = resolveNpcName(nameEn)
  if (!cleaned || isSkippableNpcToken(cleaned)) {
    return null
  }
  const base = slug(cleaned)
  if (!base) {
    return null
  }
  if (!reservedTermIds.has(base)) {
    return base
  }
  const suffixed = `${base}-npc`
  if (reservedTermIds.has(suffixed)) {
    throw new Error(`Não foi possível resolver o id do NPC ${cleaned} sem colisão de termo.`)
  }
  return suffixed
}

export function giftGradeTermId(grade) {
  if (!GIFT_GRADES.includes(grade)) {
    return null
  }
  return `gift-grade-${grade}`
}

export function giftGradeLabelEn(grade) {
  switch (grade) {
    case 'love':
      return 'Love'
    case 'like':
      return 'Like'
    case 'dislike':
      return 'Dislike'
    case 'hate':
      return 'Hate'
    default:
      return null
  }
}

export function wikiSourceIdForItem(wikiTitle) {
  return `wiki-${slug(String(wikiTitle).replace(/_/g, ' '))}`
}

export function resolveItemWikiTitle(item, termsById, sourcesById) {
  const term = termsById.get(item.termId)
  const source = term ? sourcesById.get(term.sourceId) : null
  return resolveWikiTitleForItem(item.id, term?.nameEn, source?.url) ?? wikiTitleFromName(term?.nameEn ?? item.id)
}

export function collectGiftPreferencesFromGifting({
  gifting,
  itemId,
  wikiSourceId,
  itemIds,
  reservedTermIds = new Set(),
}) {
  if (!gifting || !itemIds.has(itemId)) {
    return []
  }
  const rows = []
  for (const grade of GIFT_GRADES) {
    const names = Array.isArray(gifting[grade]) ? gifting[grade] : []
    for (const rawName of names) {
      const npcId = resolveNpcId(rawName, reservedTermIds)
      if (!npcId) {
        continue
      }
      rows.push({
        npcId,
        npcNameEn: resolveNpcName(rawName),
        itemId,
        grade,
        sourceId: wikiSourceId,
      })
    }
  }
  return rows
}
