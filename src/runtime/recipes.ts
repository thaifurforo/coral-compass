import {
  getRecipe as getRecipeFromCatalog,
  listRecipeReadiness as listRecipeReadinessFromCatalog,
  searchRecipes as searchCatalogRecipes,
  type RecipeGroupMemberView,
  type RecipeReadinessEntry,
  type RecipeReadinessList,
  type RecipeSheet,
  type RecipeSheetResult,
} from '../service/recipes.ts'
import type { AppLanguage, RecipeSearchHit, RecipeSearchResult } from '../types/catalog.ts'
import { currentAppSession } from './app-session.ts'

export type {
  RecipeGroupMemberView,
  RecipeReadinessEntry,
  RecipeReadinessList,
  RecipeSearchHit,
  RecipeSearchResult,
  RecipeSheet,
  RecipeSheetResult,
}

const emptyReadiness: RecipeReadinessList = {
  ready: [],
  almost: [],
  blocked: [],
}

export function searchRecipes(input: { query: string; language?: AppLanguage }): RecipeSearchResult {
  const session = currentAppSession()
  if (!session) {
    return { status: 'idle', hits: [] }
  }

  return searchCatalogRecipes({
    catalog: session.catalog,
    query: input.query,
    language: input.language ?? session.language,
  })
}

export function getRecipe(input: { recipeId: string; language?: AppLanguage }): RecipeSheetResult {
  const session = currentAppSession()
  if (!session) {
    return { ok: false, error: { message: 'A receita não está no catálogo.' } }
  }

  return getRecipeFromCatalog({
    catalog: session.catalog,
    recipeId: input.recipeId,
    language: input.language ?? session.language,
    personalState: session.personalState,
  })
}

export function listRecipeReadiness(input: { language?: AppLanguage } = {}): RecipeReadinessList {
  const session = currentAppSession()
  if (!session) {
    return emptyReadiness
  }

  return listRecipeReadinessFromCatalog({
    catalog: session.catalog,
    language: input.language ?? session.language,
    personalState: session.personalState,
  })
}
