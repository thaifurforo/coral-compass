import type {
  AppLanguage,
  CatalogDocument,
  DisplayName,
  GameTerm,
  GetRecipeResult,
  RecipeIngredient,
  RecipeIngredientView,
  ResolvedGameIcon,
} from '../types/catalog.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'

export const UNKNOWN_RECIPE_MESSAGE = 'A receita não está no catálogo.'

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
    return { text: termId, language, ptBrConfirmed: language === 'en' }
  }
  return resolveDisplayName(term, language)
}

function iconForTerm(catalog: CatalogDocument, termId: string): ResolvedGameIcon {
  return resolveGameIcon(termId, catalog.icons)
}

function ingredientView(
  catalog: CatalogDocument,
  ingredient: RecipeIngredient,
  language: AppLanguage,
): RecipeIngredientView {
  if (ingredient.groupId) {
    const group = catalog.ingredientGroups.find((entry) => entry.id === ingredient.groupId)
    const termId = group?.termId ?? ingredient.groupId
    return {
      position: ingredient.position,
      quantity: ingredient.quantity,
      displayName: displayForTerm(catalog, termId, language),
      icon: iconForTerm(catalog, termId),
      kind: 'group',
    }
  }

  if (ingredient.itemId) {
    const item = catalog.items.find((entry) => entry.id === ingredient.itemId)
    const termId = item?.termId ?? ingredient.itemId
    return {
      position: ingredient.position,
      quantity: ingredient.quantity,
      displayName: displayForTerm(catalog, termId, language),
      icon: iconForTerm(catalog, termId),
      kind: 'item',
    }
  }

  const alternative = ingredient.alternativeKey ?? `alternativa-${ingredient.position}`
  return {
    position: ingredient.position,
    quantity: ingredient.quantity,
    displayName: { text: alternative, language, ptBrConfirmed: language === 'en' },
    icon: { status: 'missing' },
    kind: 'alternative',
  }
}

export function getRecipe(input: {
  catalog: CatalogDocument
  recipeId: string
  language: AppLanguage
}): GetRecipeResult {
  const recipe = input.catalog.recipes.find((entry) => entry.id === input.recipeId)
  if (!recipe) {
    return { ok: false, error: { message: UNKNOWN_RECIPE_MESSAGE } }
  }

  const ingredients = input.catalog.recipeIngredients
    .filter((entry) => entry.recipeId === recipe.id)
    .sort((left, right) => left.position - right.position)
    .map((entry) => ingredientView(input.catalog, entry, input.language))

  const utensil = recipe.utensilId
    ? input.catalog.utensils.find((entry) => entry.id === recipe.utensilId)
    : undefined
  const machine = recipe.machineId
    ? input.catalog.machines.find((entry) => entry.id === recipe.machineId)
    : undefined
  let unlockName = null
  if (recipe.kind === 'crafting') {
    if (recipe.unlockKind === 'mastery' && recipe.unlockMasteryId) {
      const mastery = input.catalog.masteries.find((entry) => entry.id === recipe.unlockMasteryId)
      const masteryName = displayForTerm(
        input.catalog,
        mastery?.termId ?? recipe.unlockMasteryId,
        input.language,
      )
      unlockName = {
        text: `${masteryName.text} ${recipe.unlockLevel ?? ''}`.trim(),
        language: input.language,
        ptBrConfirmed: masteryName.ptBrConfirmed,
      }
    } else {
      unlockName = {
        text: recipe.unlockText?.trim() || recipe.unlockKind || '',
        language: input.language,
        ptBrConfirmed: input.language === 'en',
      }
    }
  }

  return {
    ok: true,
    recipe: {
      id: recipe.id,
      displayName: displayForTerm(input.catalog, recipe.termId, input.language),
      icon: iconForTerm(input.catalog, recipe.termId),
      kind: recipe.kind,
      outputQuantity: recipe.outputQuantity,
      ingredients,
      utensilName: utensil ? displayForTerm(input.catalog, utensil.termId, input.language) : null,
      utensilIcon: utensil ? iconForTerm(input.catalog, utensil.termId) : null,
      machineName: machine ? displayForTerm(input.catalog, machine.termId, input.language) : null,
      machineIcon: machine ? iconForTerm(input.catalog, machine.termId) : null,
      processingTime: recipe.kind === 'processing' ? (recipe.processingTime ?? null) : null,
      processingTimeStatus:
        recipe.kind === 'processing'
          ? (recipe.processingTimeStatus ?? (recipe.processingTime ? 'informed' : 'missing'))
          : null,
      unlockName,
    },
  }
}
