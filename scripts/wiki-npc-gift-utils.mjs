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

export function giftTitleKey(value) {
  return fold(value.normalize('NFC').replace(/[\s_]+/g, ' '))
}

function giftCell(value) {
  return value.replace(/\[\[([^|\]]+)(?:\|([^\]]+))?\]\]/g, (_, title, label) => label ?? title)
    .replace(/<[^>]+>|'{2,3}/g, '').trim()
}

export function withoutWikiComments(text) {
  return text.replace(/<!--[\s\S]*?-->/g, '')
}

export function* wikiTableRows(text) {
  for (const table of text.matchAll(/^\{\|[^\n]*\n([\s\S]*?)^\|\}/gm)) {
    for (const row of table[1].split(/^\|-[^\n]*\n/m)) {
      const cells = [...row.matchAll(/^[!|](?![+*-])(.*)$/gm)].map((cell) => cell[1])
      if (cells.length) yield { table, cells }
    }
  }
}

const GRADE_HEADINGS = {
  love: 'love', loved: 'love', like: 'like', likes: 'like', liked: 'like',
  neutral: 'neutral', dislike: 'dislike', dislikes: 'dislike', disliked: 'dislike',
  hate: 'hate', hates: 'hate', hated: 'hate',
}

export function characterGiftRows(text) {
  const clean = withoutWikiComments(text)
  if (!/\{\{\s*Infobox character\b/i.test(clean)) return []
  const giftSection = clean.match(/^==[ \t]*Gifts[ \t]*==[ \t]*\n([\s\S]*?)(?=^==(?!=)[ \t]*[^=\s]|(?![\s\S]))/im)?.[1]
  if (!giftSection) return []
  const rows = []
  for (const { table, cells } of wikiTableRows(giftSection)) {
    if (!/\{\{\s*TableGift\b/i.test(table[1]) || !cells[1]) continue
    const headings = [...giftSection.slice(0, table.index).matchAll(/^===[ \t]*([^=\n]+)[ \t]*===[ \t]*$/gm)]
    const grade = GRADE_HEADINGS[giftTitleKey(giftCell(headings.at(-1)?.[1] ?? ''))]
    const label = giftCell(cells[1])
    if (label && grade) rows.push({ grade, label, cells: cells.slice(0, 5) })
  }
  return rows
}

export function itemGiftFacts(text, npcFor, source, gradeOrder) {
  const own = new Map()
  let general = null
  for (const [, template] of text.matchAll(/\{\{\s*Gifted item\s*(?=\|)([\s\S]*?)\}\}/gi)) {
    const parameters = Object.fromEntries([...template.matchAll(/\|\s*(love|like|neutral|dislike|hate)\s*=\s*([^|]*)/gi)]
      .map(([, grade, names]) => [grade.toLowerCase(), names]))
    for (const grade of gradeOrder) {
      for (const name of (parameters[grade] ?? '').split(';').map(giftTitleKey).filter(Boolean)) {
        const fact = { grade, source }
        if (SKIP_NPC_TOKENS.has(name)) {
          general ??= fact
          continue
        }
        const npcId = npcFor(name)
        // O módulo oficial usa a primeira ocorrência nominal (noDupe).
        if (npcId && !own.has(npcId)) own.set(npcId, [fact])
      }
    }
  }
  return { own, general }
}

export function fandomGiftFacts(categories, npcFor, source) {
  const grades = { loved: 'love', liked: 'like', neutral: 'neutral', disliked: 'dislike', hated: 'hate' }
  const general = []
  const own = new Map()
  for (const category of new Set(categories)) {
    const universal = category.match(/^Item universally (\w+)$/i)
    const personal = category.match(/^(Loved|Liked|Neutral|Disliked|Hated) gift by (.+)$/i)
    if (universal && grades[universal[1].toLowerCase()]) {
      general.push({ grade: grades[universal[1].toLowerCase()], source })
    } else if (personal) {
      const npc = npcFor(personal[2])
      if (!npc) continue
      if (!own.has(npc)) own.set(npc, [])
      own.get(npc).push({ grade: grades[personal[1].toLowerCase()], source })
    }
  }
  return { general, own }
}

export function resolveGiftPair({
  gort = false, confirmedOwn, officialOwn = [], officialGroups = [],
  confirmedGeneral, officialGeneral, fandomOwn = [], fandomGeneral = [],
}) {
  const result = (step, fact, kind = null, reason = null, evidence = []) => ({
    step, grade: fact?.grade ?? null, source: fact?.source ?? null, kind, reason, evidence,
  })
  const distinct = (facts) => [...new Map(facts.map((fact) => [fact.grade, fact])).values()]
  const fanOwn = distinct(fandomOwn)
  const fanGeneral = distinct(fandomGeneral)
  const fanConflict = fanOwn.length > 1 || fanGeneral.length > 1
  const personal = fanOwn[0] && fanOwn[0].grade !== fanGeneral[0]?.grade ? fanOwn[0] : null

  if (gort) {
    if (fanConflict) return result('a', null, null, 'Conflito interno da Fandom', [...fandomOwn, ...fandomGeneral])
    if (personal) return result('a', personal, 'own')
    return fanGeneral.length ? result('a', fanGeneral[0], 'general') : result('a')
  }

  if (confirmedOwn) return result('jogo', confirmedOwn, 'own')
  if (distinct(officialOwn).length > 1) return result('b', null, null, 'Conflito nominal oficial', officialOwn)
  if (officialOwn.length) return result('b', officialOwn[0], 'own')
  if (distinct(officialGroups).length > 1) return result('b', null, null, 'Conflito de grupos oficiais', officialGroups)
  if (officialGroups.length) return result('b', officialGroups[0], 'own')
  if (fanConflict) return result('c', null, null, 'Conflito interno da Fandom', [...fandomOwn, ...fandomGeneral])
  if (personal) return result('c', personal, 'own')
  if (confirmedGeneral) return result('d', confirmedGeneral, 'general')
  if (officialGeneral) return result('d', officialGeneral, 'general')
  if (fanGeneral.length) return result('e', fanGeneral[0], 'general')
  return result('f')
}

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
