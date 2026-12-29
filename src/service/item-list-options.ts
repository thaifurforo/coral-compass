import type { AppLanguage, CatalogDocument, DisplayName, GameTerm } from '../types/catalog.ts'
import { resolveDisplayName } from './display-name.ts'

export type ItemListFilterOption = {
  id: string
  displayName: DisplayName
}

function termById(catalog: CatalogDocument, termId: string): GameTerm | undefined {
  return catalog.terms.find((term) => term.id === termId)
}

function displayForTerm(
  catalog: CatalogDocument,
  termId: string,
  language: AppLanguage,
): DisplayName {
  const term = termById(catalog, termId)
  if (!term) {
    return { text: termId, language, ptBrConfirmed: false, ptBrResolved: false }
  }
  return resolveDisplayName(term, language)
}

function sortOptions(options: ItemListFilterOption[], language: AppLanguage): ItemListFilterOption[] {
  const locale = language === 'pt-BR' ? 'pt-BR' : 'en'
  return [...options].sort((left, right) =>
    left.displayName.text.localeCompare(right.displayName.text, locale, { sensitivity: 'base' }),
  )
}

export function listPublishedItemTypeOptions(
  catalog: CatalogDocument,
  language: AppLanguage,
): ItemListFilterOption[] {
  const options = catalog.itemTypes.map((itemType) => ({
    id: itemType.id,
    displayName: displayForTerm(catalog, itemType.termId, language),
  }))
  return sortOptions(options, language)
}

export function listPublishedIngredientGroupOptions(
  catalog: CatalogDocument,
  language: AppLanguage,
): ItemListFilterOption[] {
  const options = catalog.ingredientGroups.filter((group) => !group.giftOnly).map((group) => ({
    id: group.id,
    displayName: displayForTerm(catalog, group.termId, language),
  }))
  return sortOptions(options, language)
}
