import type { CatalogDocument, CatalogRecipe, RecipeKind } from '../types/catalog.ts'

export function recipeKindOf(recipe: CatalogRecipe): RecipeKind {
  if (recipe.kind === 'crafting' || recipe.kind === 'processing') {
    return recipe.kind
  }
  return 'cooking'
}

export function isIndividualCookingRecipe(recipe: CatalogRecipe): boolean {
  return recipeKindOf(recipe) === 'cooking' && !recipe.outputGroupId && Boolean(recipe.outputItemId)
}

export function canonicalRecipeTermId(catalog: CatalogDocument, recipe: CatalogRecipe): string {
  if (!isIndividualCookingRecipe(recipe)) {
    return recipe.termId
  }

  const item = catalog.items.find((entry) => entry.id === recipe.outputItemId)
  if (!item) {
    return recipe.termId
  }

  const term = catalog.terms.find((entry) => entry.id === item.termId)
  if (!term) {
    return recipe.termId
  }

  return item.termId
}
