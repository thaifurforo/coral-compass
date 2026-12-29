import type { AppLanguage, CatalogDocument, CatalogRecipe, DisplayName } from '../types/catalog.ts'
import { resolveDisplayName } from './display-name.ts'

export function resolveUnlockName(
  catalog: CatalogDocument,
  recipe: CatalogRecipe,
  language: AppLanguage,
): DisplayName | null {
  if (recipe.kind !== 'crafting') {
    return null
  }

  const nameOf = (termId: string | undefined, original: string): DisplayName => {
    const term = catalog.terms.find((entry) => entry.id === termId)
    return term
      ? resolveDisplayName(term, language)
      : { text: original, language, ptBrConfirmed: false, ptBrResolved: false }
  }

  if (recipe.unlockKind === 'mastery' && recipe.unlockMasteryId) {
    const mastery = catalog.masteries.find((entry) => entry.id === recipe.unlockMasteryId)
    const name = nameOf(mastery?.termId ?? recipe.unlockMasteryId, recipe.unlockMasteryId)
    return { ...name, text: `${name.text} ${recipe.unlockLevel ?? ''}`.trim() }
  }

  return nameOf(recipe.unlockTermId, recipe.unlockText?.trim() || recipe.unlockKind || '')
}
