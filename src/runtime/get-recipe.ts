import { getRecipe as getCatalogRecipe } from '../service/get-recipe.ts'
import type { AppLanguage, GetRecipeResult } from '../types/catalog.ts'
import { currentAppSession } from './app-session.ts'

export type { GetRecipeResult, RecipeSheet } from '../types/catalog.ts'

export function getRecipe(input: { recipeId: string; language?: AppLanguage }): GetRecipeResult {
  const session = currentAppSession()
  if (!session) {
    return { ok: false, error: { message: 'O catálogo ainda não foi carregado.' } }
  }

  return getCatalogRecipe({
    catalog: session.catalog,
    recipeId: input.recipeId,
    language: input.language ?? session.language,
    personalState: session.personalState,
  })
}
