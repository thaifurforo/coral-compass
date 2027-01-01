import type { CatalogDocument, CatalogRecipe, GameTerm, RecipeKind } from '../types/catalog.ts'

export function recipeKindOf(recipe: CatalogRecipe): RecipeKind {
  if (recipe.kind === 'crafting' || recipe.kind === 'processing') {
    return recipe.kind
  }
  return 'cooking'
}

export function isIndividualCookingRecipe(recipe: CatalogRecipe): boolean {
  return recipeKindOf(recipe) === 'cooking' && !recipe.outputGroupId && Boolean(recipe.outputItemId)
}

// Decisão editorial confirmada para um único par: o termo original da receita
// permanece no catálogo como evidência, e só a exibição usa o nome do item.
const CONFIRMED_RECIPE_TERM_OVERRIDES: readonly {
  recipeId: string
  itemId: string
  recipeTermId: string
  itemTermId: string
  nameEn: string
  recipeNamePtBr: string
  itemNamePtBr: string
}[] = [
  {
    recipeId: 'recipe-sauteed-chard',
    itemId: 'sauteed-chard',
    recipeTermId: 'recipe-sauteed-chard',
    itemTermId: 'sauteed-chard',
    nameEn: 'Sauteed chard',
    recipeNamePtBr: 'Acelga Refogada',
    itemNamePtBr: 'Acelga salteada',
  },
]

function confirmedTermOverride(
  recipe: CatalogRecipe,
  itemId: string,
  recipeTerm: GameTerm,
  itemTerm: GameTerm,
): boolean {
  return CONFIRMED_RECIPE_TERM_OVERRIDES.some(
    (override) =>
      override.recipeId === recipe.id &&
      override.itemId === itemId &&
      override.recipeTermId === recipeTerm.id &&
      override.itemTermId === itemTerm.id &&
      recipeTerm.nameEn === override.nameEn &&
      itemTerm.nameEn === override.nameEn &&
      recipeTerm.namePtBr === override.recipeNamePtBr &&
      itemTerm.namePtBr === override.itemNamePtBr &&
      recipeTerm.ptBrStatus === 'confirmed' &&
      itemTerm.ptBrStatus === 'confirmed',
  )
}

export function canonicalRecipeTermId(catalog: CatalogDocument, recipe: CatalogRecipe): string {
  if (!isIndividualCookingRecipe(recipe)) {
    return recipe.termId
  }

  const itemId = recipe.outputItemId
  const item = catalog.items.find((entry) => entry.id === itemId)
  if (!item || item.termId === recipe.termId) {
    return recipe.termId
  }

  const recipeTerm = catalog.terms.find((entry) => entry.id === recipe.termId)
  const itemTerm = catalog.terms.find((entry) => entry.id === item.termId)
  if (!recipeTerm || !itemTerm) {
    return recipe.termId
  }

  return confirmedTermOverride(recipe, item.id, recipeTerm, itemTerm) ? item.termId : recipe.termId
}
