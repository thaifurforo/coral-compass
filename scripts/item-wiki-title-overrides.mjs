import { fold, slug, wikiTitleFromName, wikiTitleFromOfficialUrl } from './wiki-item-type-utils.mjs'

/** Título da ficha oficial quando o nome do item colide com personagem ou outra página. */
const OVERRIDES_BY_ITEM_ID = new Map([
  ['lily', 'Lily_(flower)'],
  ['brussel-sprouts', 'Brussel_sprouts'],
])

const MERGED_ITEM_IDS = new Map([
  ['lily-flower', 'lily'],
  ['brussel-sprout', 'brussel-sprouts'],
])
const KEPT_ITEM_IDS = new Set(MERGED_ITEM_IDS.values())

const MERGED_ITEM_NAMES = new Map([
  ['lily', 'Lily'],
  ['brussel-sprouts', 'Brussel sprouts'],
  ['brussels-sprouts', 'Brussel sprouts'],
])

export function canonicalMergedItemName(name) {
  const id = slug(name)
  return MERGED_ITEM_NAMES.get(MERGED_ITEM_IDS.get(id) ?? id) ?? name
}

export function isMergedItemId(id) {
  return KEPT_ITEM_IDS.has(id)
}

export function canonicalItemWikiRows(rows, pages = []) {
  const byItemId = new Map()
  for (const row of rows) {
    const itemId = MERGED_ITEM_IDS.get(row.itemId) ?? row.itemId
    const title = wikiTitleOverrideForItem(itemId)
    if (title && fold(wikiTitleFromName(row.wikiTitle ?? '')) !== fold(title)) continue
    if (!byItemId.has(itemId) || row.itemId === itemId) {
      byItemId.set(itemId, { ...row, itemId })
    }
  }
  for (const [itemId, title] of OVERRIDES_BY_ITEM_ID) {
    const row = byItemId.get(itemId)
    const ficha = pages.find((entry) => entry.wikiTitle === title && entry.officialCaptured && entry.ficha)?.ficha
    if (!ficha) continue
    if (!row) {
      byItemId.set(itemId, { ...ficha, itemId, wikiTitle: title, officialCaptured: true })
      continue
    }
    const missingTypes = !row.types?.length && !row.officialTypes?.length && ficha.types?.length
    const missingGifting = !row.gifting && ficha.gifting
    if (missingTypes || missingGifting) {
      byItemId.set(itemId, {
        ...row,
        ...(missingTypes ? { types: ficha.types } : {}),
        ...(missingGifting ? { gifting: ficha.gifting } : {}),
        officialCaptured: true,
      })
    }
  }
  return byItemId
}

export function wikiTitleOverrideForItem(itemId) {
  return OVERRIDES_BY_ITEM_ID.get(itemId) ?? null
}

export function resolveWikiTitleForItem(itemId, nameEn, officialUrl) {
  const override = wikiTitleOverrideForItem(itemId)
  if (override) {
    return override
  }
  const fromUrl = wikiTitleFromOfficialUrl(officialUrl)
  if (fromUrl) {
    return fromUrl
  }
  return wikiTitleFromName(nameEn ?? itemId)
}