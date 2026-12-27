import { wikiTitleFromName, wikiTitleFromOfficialUrl } from './wiki-item-type-utils.mjs'

/** Título da ficha oficial quando o nome do item colide com personagem ou outra página. */
const OVERRIDES_BY_ITEM_ID = new Map([['lily', 'Lily_(flower)']])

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