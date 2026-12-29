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

const MERGED_ITEM_NAMES = new Map([
  ['lily', 'Lily'],
  ['brussel-sprouts', 'Brussel sprouts'],
  ['brussels-sprouts', 'Brussel sprouts'],
])

export function canonicalMergedItemName(name) {
  const id = slug(name)
  return MERGED_ITEM_NAMES.get(MERGED_ITEM_IDS.get(id) ?? id) ?? name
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
    if (byItemId.has(itemId)) continue
    const page = pages.find((entry) => entry.wikiTitle === title && entry.officialCaptured && entry.ficha)
    if (page) byItemId.set(itemId, { ...page.ficha, itemId, wikiTitle: title, officialCaptured: true })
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