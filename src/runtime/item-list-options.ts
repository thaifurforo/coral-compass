import {
  listPublishedIngredientGroupOptions,
  listPublishedItemTypeOptions,
  type ItemListFilterOption,
} from '../service/item-list-options.ts'
import type { AppLanguage } from '../types/catalog.ts'
import { currentAppSession } from './app-session.ts'

export type { ItemListFilterOption }

export function listItemTypeFilterOptions(language: AppLanguage): ItemListFilterOption[] {
  const session = currentAppSession()
  if (!session) {
    return []
  }
  return listPublishedItemTypeOptions(session.catalog, language)
}

export function listIngredientGroupFilterOptions(language: AppLanguage): ItemListFilterOption[] {
  const session = currentAppSession()
  if (!session) {
    return []
  }
  return listPublishedIngredientGroupOptions(session.catalog, language)
}