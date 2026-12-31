import {
  getRecipe as getRecipeFromCatalog,
  getRecipeProduct as getRecipeProductFromCatalog,
  listRecipeProducts as listRecipeProductsFromCatalog,
  listRecipeReadiness as listRecipeReadinessFromCatalog,
  searchRecipes as searchCatalogRecipes,
  UNKNOWN_RECIPE_MESSAGE,
  type RecipeGroupMemberView,
  type RecipeProductBlock,
  type RecipeProductEntry,
  type RecipeProductList,
  type RecipeProductSheetResult,
  type RecipeReadinessEntry,
  type RecipeReadinessList,
  type RecipeSheet,
  type RecipeSheetResult,
} from '../service/recipes.ts'
import type { AppLanguage, RecipeKind, RecipeSearchHit, RecipeSearchResult } from '../types/catalog.ts'
import { currentAppSession } from './app-session.ts'

export type {
  RecipeGroupMemberView,
  RecipeProductBlock,
  RecipeProductEntry,
  RecipeProductList,
  RecipeProductSheetResult,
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

export function getRecipeProduct(input: { recipeId: string; language?: AppLanguage }): RecipeProductSheetResult {
  const session = currentAppSession()
  if (!session) {
    return { ok: false, error: { message: UNKNOWN_RECIPE_MESSAGE } }
  }

  return getRecipeProductFromCatalog({
    catalog: session.catalog,
    recipeId: input.recipeId,
    language: input.language ?? session.language,
    personalState: session.personalState,
  })
}

export function listRecipeProducts(
  input: { query?: string; language?: AppLanguage; kind?: RecipeKind },
): RecipeProductList {
  const session = currentAppSession()
  if (!session) {
    return { ready: [], almost: [], blocked: [], searchStatus: 'idle' }
  }

  return listRecipeProductsFromCatalog({
    catalog: session.catalog,
    query: input.query,
    kind: input.kind,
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
