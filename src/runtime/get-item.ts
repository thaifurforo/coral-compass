import { getItem as getCatalogItem } from '../service/get-item.ts'
import type { AppLanguage, GetItemResult } from '../types/catalog.ts'
import { currentAppSession } from './app-session.ts'

export type { GetItemResult, ItemSheet } from '../types/catalog.ts'

export function getItem(input: { itemId: string; language?: AppLanguage }): GetItemResult {
  const session = currentAppSession()
  if (!session) {
    return { ok: false, error: { message: 'O catálogo ainda não foi carregado.' } }
  }

  return getCatalogItem({
    catalog: session.catalog,
    itemId: input.itemId,
    language: input.language ?? session.language,
    personalState: session.personalState,
  })
}
