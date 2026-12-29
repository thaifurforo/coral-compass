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
    if (row?.types?.length || row?.officialTypes?.length) continue
    const page = pages.find((entry) => entry.wikiTitle === title && entry.officialCaptured && entry.ficha)
    if (page && !row) {
      byItemId.set(itemId, { ...page.ficha, itemId, wikiTitle: title, officialCaptured: true })
    } else if (page?.ficha.types?.length) {
      byItemId.set(itemId, { ...row, types: page.ficha.types, officialCaptured: true })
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