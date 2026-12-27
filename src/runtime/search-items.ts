import { searchItems as searchCatalogItems } from '../service/search-items.ts'
import type { AppLanguage, ItemListControls, ItemSearchHit, ItemSearchResult } from '../types/catalog.ts'
import { currentAppSession } from './app-session.ts'
import { getItemListControls } from './item-list-controls.ts'

export type { ItemListControls, ItemSearchHit, ItemSearchResult }

export function searchItems(input: {
  query: string
  language?: AppLanguage
  listControls?: ItemListControls
}): ItemSearchResult {
  const session = currentAppSession()
  if (!session) {
    return { status: 'idle', hits: [] }
  }

  return searchCatalogItems({
    catalog: session.catalog,
    query: input.query,
    language: input.language ?? session.language,
    personalState: session.personalState,
    listControls: input.listControls ?? getItemListControls(),
  })
}
