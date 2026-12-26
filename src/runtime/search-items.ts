import { searchItems as searchCatalogItems } from '../service/search-items.ts'
import type { AppLanguage, ItemSearchHit, ItemSearchResult } from '../types/catalog.ts'
import { currentAppSession } from './app-session.ts'

export type { ItemSearchHit, ItemSearchResult }

export function searchItems(input: { query: string; language?: AppLanguage }): ItemSearchResult {
  const session = currentAppSession()
  if (!session) {
    return { status: 'idle', hits: [] }
  }

  return searchCatalogItems({
    catalog: session.catalog,
    query: input.query,
    language: input.language ?? session.language,
    personalState: session.personalState,
  })
}
