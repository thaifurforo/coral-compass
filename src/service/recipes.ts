import type {
  AppLanguage,
  CatalogDocument,
  CatalogRecipe,
  CatalogRecipeIngredient,
  DisplayName,
  GameTerm,
  RecipeKind,
  RecipeSearchHit,
  RecipeSearchResult,
  ResolvedGameIcon,
} from '../types/catalog.ts'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'
import { compareAlphabeticOrder } from './item-list.ts'
import { normalizeSearchText, termMatchesSearch } from './search-text.ts'

const MIN_SEARCH_LENGTH = 2
const ALMOST_MISSING_LIMIT = 2

export const UNKNOWN_RECIPE_MESSAGE = 'A receita não está no catálogo.'

export type RecipeIngredientKind = 'item' | 'group' | 'alternative'

export type RecipeNamedRef = {
  id: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  itemId: string | null
  ownedQuantity: number
}

export type RecipeGroupMemberView = {
  itemId: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  ownedQuantity: number
}

export type RecipeIngredientView = {
  kind: RecipeIngredientKind
  quantity: number
  displayName: DisplayName
  icon: ResolvedGameIcon
  itemId: string | null
  groupId: string | null
  ownedQuantity: number
  alternatives?: RecipeNamedRef[]
  members?: RecipeGroupMemberView[]
}

export type RecipeUtensilView = {
  utensilId: string
  displayName: DisplayName
  icon: ResolvedGameIcon
}

export type RecipeMachineView = {
  machineId: string
  displayName: DisplayName
  icon: ResolvedGameIcon
}

export type RecipeUnlockView = {
  kind: string
  displayName: DisplayName
}

export type RecipeSheet = {
  id: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  kind: RecipeKind
  outputQuantity: number
  outputItemId: string
  ownedQuantity: number
  ingredients: RecipeIngredientView[]
  utensil: RecipeUtensilView | null
  machine: RecipeMachineView | null
  processingTime: string | null
  processingTimeStatus: string | null
  unlock: RecipeUnlockView | null
}

export type RecipeSheetResult =
  | { ok: true; recipe: RecipeSheet }
  | { ok: false; error: { message: string } }

export type RecipeMissing = {
  kind: 'ingredient' | 'utensil' | 'machine' | 'mastery' | 'unlock'
  displayName: DisplayName
  icon: ResolvedGameIcon
}

export type RecipeReadinessEntry = {
  id: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  missing: RecipeMissing[]
}

export type RecipeReadinessList = {
  ready: RecipeReadinessEntry[]
  almost: RecipeReadinessEntry[]
  blocked: RecipeReadinessEntry[]
}

type IngredientSlot = {
  quantity: number
  rows: CatalogRecipeIngredient[]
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

function itemTermId(catalog: CatalogDocument, itemId: string): string {
  return catalog.items.find((item) => item.id === itemId)?.termId ?? itemId
}

function groupTermId(catalog: CatalogDocument, groupId: string): string {
  return catalog.ingredientGroups.find((group) => group.id === groupId)?.termId ?? groupId
}

function utensilTermId(catalog: CatalogDocument, utensilId: string): string {
  return catalog.utensils.find((utensil) => utensil.id === utensilId)?.termId ?? utensilId
}

function machineTermId(catalog: CatalogDocument, machineId: string): string {
  return catalog.machines.find((machine) => machine.id === machineId)?.termId ?? machineId
}

function masteryTermId(catalog: CatalogDocument, masteryId: string): string {
  return catalog.masteries.find((mastery) => mastery.id === masteryId)?.termId ?? masteryId
}

function namedRef(
  catalog: CatalogDocument,
  id: string,
  termId: string,
  language: AppLanguage,
  itemId: string | null,
  ownedQuantity: number,
): RecipeNamedRef {
  return {
    id,
    displayName: displayForTerm(catalog, termId, language),
    icon: resolveGameIcon(termId, catalog.icons),
    itemId,
    ownedQuantity,
  }
}

function alternativeJoiner(language: AppLanguage): string {
  return language === 'en' ? ' or ' : ' ou '
}

function combinedDisplayName(names: DisplayName[], language: AppLanguage): DisplayName {
  return {
    text: names.map((name) => name.text).join(alternativeJoiner(language)),
    language,
    ptBrConfirmed: names.length > 0 && names.every((name) => name.ptBrConfirmed),
    ptBrResolved: names.length > 0 && names.every((name) => name.ptBrResolved),
  }
}

function slotsForRecipe(catalog: CatalogDocument, recipeId: string): IngredientSlot[] {
  const rows = catalog.recipeIngredients
    .filter((entry) => entry.recipeId === recipeId)
    .slice()
    .sort((left, right) => left.position - right.position)

  const slots: IngredientSlot[] = []
  const seenKeys = new Set<string>()

  for (const row of rows) {
    if (row.alternativeKey) {
      if (seenKeys.has(row.alternativeKey)) {
        continue
      }
      seenKeys.add(row.alternativeKey)
      const alternatives = rows.filter((entry) => entry.alternativeKey === row.alternativeKey)
      slots.push({
        quantity: row.quantity,
        rows: alternatives,
      })
      continue
    }

    slots.push({ quantity: row.quantity, rows: [row] })
  }

  return slots
}

function stockOf(personalState: PlayerState, itemId: string): number {
  return personalState.inventory[itemId] ?? 0
}

function emptyStock(): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: 'pt-BR',
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: {},
    ownedUtensils: [],
    ownedMachines: [],
    masteryLevels: emptyMasteryLevels(),
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
    ...defaultGiftPersonalFields(),
  }
}

function groupStock(catalog: CatalogDocument, groupId: string, personalState: PlayerState): number {
  return catalog.ingredientGroupMembers
    .filter((member) => member.groupId === groupId)
    .reduce((sum, member) => sum + stockOf(personalState, member.itemId), 0)
}

function groupMembers(
  catalog: CatalogDocument,
  groupId: string,
  language: AppLanguage,
  personalState: PlayerState,
): RecipeGroupMemberView[] {
  return catalog.ingredientGroupMembers
    .filter((member) => member.groupId === groupId)
    .map((member) => {
      const termId = itemTermId(catalog, member.itemId)
      return {
        itemId: member.itemId,
        displayName: displayForTerm(catalog, termId, language),
        icon: resolveGameIcon(termId, catalog.icons),
        ownedQuantity: stockOf(personalState, member.itemId),
      }
    })
    .sort(compareAlphabeticOrder)
}

function rowFulfilled(
  catalog: CatalogDocument,
  row: CatalogRecipeIngredient,
  quantity: number,
  personalState: PlayerState,
): boolean {
  if (row.groupId) {
    return groupStock(catalog, row.groupId, personalState) >= quantity
  }
  if (row.itemId) {
    return stockOf(personalState, row.itemId) >= quantity
  }
  return false
}

function slotFulfilled(
  catalog: CatalogDocument,
  slot: IngredientSlot,
  personalState: PlayerState,
): boolean {
  return slot.rows.some((row) => rowFulfilled(catalog, row, slot.quantity, personalState))
}

function slotView(
  catalog: CatalogDocument,
  slot: IngredientSlot,
  language: AppLanguage,
  personalState: PlayerState,
): RecipeIngredientView {
  if (slot.rows.length > 1 || slot.rows[0]?.alternativeKey) {
    const alternatives = slot.rows.map((row) => {
      if (row.groupId) {
        return namedRef(
          catalog,
          row.groupId,
          groupTermId(catalog, row.groupId),
          language,
          null,
          groupStock(catalog, row.groupId, personalState),
        )
      }
      const itemId = row.itemId ?? ''
      return namedRef(
        catalog,
        itemId,
        itemTermId(catalog, itemId),
        language,
        itemId || null,
        stockOf(personalState, itemId),
      )
    })
    return {
      kind: 'alternative',
      quantity: slot.quantity,
      displayName: combinedDisplayName(
        alternatives.map((entry) => entry.displayName),
        language,
      ),
      icon: alternatives[0]?.icon ?? { status: 'missing' },
      itemId: null,
      groupId: null,
      ownedQuantity: alternatives.reduce((sum, entry) => sum + entry.ownedQuantity, 0),
      alternatives,
    }
  }

  const row = slot.rows[0]
  if (row?.groupId) {
    const named = namedRef(
      catalog,
      row.groupId,
      groupTermId(catalog, row.groupId),
      language,
      null,
      groupStock(catalog, row.groupId, personalState),
    )
    return {
      kind: 'group',
      quantity: slot.quantity,
      displayName: named.displayName,
      icon: named.icon,
      itemId: null,
      groupId: row.groupId,
      ownedQuantity: named.ownedQuantity,
      members: groupMembers(catalog, row.groupId, language, personalState),
    }
  }

  const itemId = row?.itemId ?? ''
  const named = namedRef(
    catalog,
    itemId,
    itemTermId(catalog, itemId),
    language,
    itemId || null,
    stockOf(personalState, itemId),
  )
  return {
    kind: 'item',
    quantity: slot.quantity,
    displayName: named.displayName,
    icon: named.icon,
    itemId: named.itemId,
    groupId: null,
    ownedQuantity: named.ownedQuantity,
  }
}

function missingFromSlot(
  catalog: CatalogDocument,
  slot: IngredientSlot,
  language: AppLanguage,
  personalState: PlayerState,
): RecipeMissing {
  const view = slotView(catalog, slot, language, personalState)
  return {
    kind: 'ingredient',
    displayName: view.displayName,
    icon: view.icon,
  }
}

function recipeKind(recipe: CatalogRecipe): RecipeKind {
  if (recipe.kind === 'crafting' || recipe.kind === 'processing') {
    return recipe.kind
  }
  return 'cooking'
}

function unlockDisplayName(
  catalog: CatalogDocument,
  recipe: CatalogRecipe,
  language: AppLanguage,
): DisplayName {
  if (recipe.unlockKind === 'mastery' && recipe.unlockMasteryId) {
    const masteryName = displayForTerm(catalog, masteryTermId(catalog, recipe.unlockMasteryId), language)
    const level = recipe.unlockLevel ?? ''
    return {
      text: `${masteryName.text} ${level}`.trim(),
      language,
      ptBrConfirmed: masteryName.ptBrConfirmed,
      ptBrResolved: masteryName.ptBrResolved,
    }
  }

  const text = recipe.unlockText?.trim() || recipe.unlockKind || ''
  return {
    text,
    language,
    ptBrConfirmed: false,
    ptBrResolved: false,
  }
}

function craftUnlocked(recipe: CatalogRecipe, personalState: PlayerState): boolean {
  const kind = recipe.unlockKind
  if (!kind || kind === 'initially') {
    return true
  }
  if (kind === 'ocean-farm' || kind === 'oracle') {
    return personalState.oceanFarmUnlocked
  }
  if (kind === 'mastery') {
    if (!recipe.unlockMasteryId || typeof recipe.unlockLevel !== 'number') {
      return false
    }
    const level = personalState.masteryLevels[recipe.unlockMasteryId as keyof PlayerState['masteryLevels']]
    return typeof level === 'number' && level >= recipe.unlockLevel
  }
  return false
}

export function searchRecipes(input: {
  catalog: CatalogDocument
  query: string
  language: AppLanguage
}): RecipeSearchResult {
  const query = normalizeSearchText(input.query)
  if (query.length < MIN_SEARCH_LENGTH) {
    return { status: 'idle', hits: [] }
  }

  const termsById = new Map(input.catalog.terms.map((term) => [term.id, term]))
  const hits: RecipeSearchHit[] = []

  for (const recipe of input.catalog.recipes) {
    const term = termsById.get(recipe.termId)
    if (!term || !termMatchesSearch(term, query)) {
      continue
    }

    hits.push({
      id: recipe.id,
      displayName: resolveDisplayName(term, input.language),
      icon: resolveGameIcon(term.id, input.catalog.icons),
    })
  }

  if (hits.length === 0) {
    return { status: 'no-result', hits: [] }
  }

  return { status: 'results', hits }
}

export function getRecipe(input: {
  catalog: CatalogDocument
  recipeId: string
  language: AppLanguage
  personalState?: PlayerState
}): RecipeSheetResult {
  const recipe = input.catalog.recipes.find((entry) => entry.id === input.recipeId)
  if (!recipe) {
    return { ok: false, error: { message: UNKNOWN_RECIPE_MESSAGE } }
  }

  const kind = recipeKind(recipe)
  const utensil =
    kind === 'cooking' && recipe.utensilId
      ? {
          utensilId: recipe.utensilId,
          displayName: displayForTerm(
            input.catalog,
            utensilTermId(input.catalog, recipe.utensilId),
            input.language,
          ),
          icon: resolveGameIcon(utensilTermId(input.catalog, recipe.utensilId), input.catalog.icons),
        }
      : null
  const machine =
    kind === 'processing' && recipe.machineId
      ? {
          machineId: recipe.machineId,
          displayName: displayForTerm(
            input.catalog,
            machineTermId(input.catalog, recipe.machineId),
            input.language,
          ),
          icon: resolveGameIcon(machineTermId(input.catalog, recipe.machineId), input.catalog.icons),
        }
      : null
  const unlock =
    kind === 'crafting'
      ? {
          kind: recipe.unlockKind ?? 'initially',
          displayName: unlockDisplayName(input.catalog, recipe, input.language),
        }
      : null

  return {
    ok: true,
    recipe: {
      id: recipe.id,
      displayName: displayForTerm(input.catalog, recipe.termId, input.language),
      icon: resolveGameIcon(recipe.termId, input.catalog.icons),
      kind,
      outputQuantity: recipe.outputQuantity,
      outputItemId: recipe.outputItemId,
      ownedQuantity: stockOf(input.personalState ?? emptyStock(), recipe.outputItemId),
      ingredients: slotsForRecipe(input.catalog, recipe.id).map((slot) =>
        slotView(input.catalog, slot, input.language, input.personalState ?? emptyStock()),
      ),
      utensil,
      machine,
      processingTime: kind === 'processing' ? (recipe.processingTime ?? null) : null,
      processingTimeStatus:
        kind === 'processing' ? (recipe.processingTimeStatus ?? (recipe.processingTime ? 'informed' : 'missing')) : null,
      unlock,
    },
  }
}

export function listRecipeReadiness(input: {
  catalog: CatalogDocument
  language: AppLanguage
  personalState: PlayerState
}): RecipeReadinessList {
  const ready: RecipeReadinessEntry[] = []
  const almost: RecipeReadinessEntry[] = []
  const blocked: RecipeReadinessEntry[] = []
  const ownedUtensils = new Set(input.personalState.ownedUtensils)
  const ownedMachines = new Set(input.personalState.ownedMachines)

  for (const recipe of input.catalog.recipes) {
    const slots = slotsForRecipe(input.catalog, recipe.id)
    const missingIngredients = slots
      .filter((slot) => !slotFulfilled(input.catalog, slot, input.personalState))
      .map((slot) => missingFromSlot(input.catalog, slot, input.language, input.personalState))

    const kind = recipeKind(recipe)
    const utensilMissing =
      kind === 'cooking' && Boolean(recipe.utensilId) && !ownedUtensils.has(recipe.utensilId ?? '')
    const machineMissing =
      kind === 'processing' && Boolean(recipe.machineId) && !ownedMachines.has(recipe.machineId ?? '')
    const unlockMissing = kind === 'crafting' && !craftUnlocked(recipe, input.personalState)

    const missing: RecipeMissing[] = [...missingIngredients]
    if (utensilMissing && recipe.utensilId) {
      const termId = utensilTermId(input.catalog, recipe.utensilId)
      missing.push({
        kind: 'utensil',
        displayName: displayForTerm(input.catalog, termId, input.language),
        icon: resolveGameIcon(termId, input.catalog.icons),
      })
    }
    if (machineMissing && recipe.machineId) {
      const termId = machineTermId(input.catalog, recipe.machineId)
      missing.push({
        kind: 'machine',
        displayName: displayForTerm(input.catalog, termId, input.language),
        icon: resolveGameIcon(termId, input.catalog.icons),
      })
    }
    if (unlockMissing) {
      missing.push({
        kind: recipe.unlockKind === 'mastery' ? 'mastery' : 'unlock',
        displayName: unlockDisplayName(input.catalog, recipe, input.language),
        icon: recipe.unlockKind === 'mastery' && recipe.unlockMasteryId
          ? resolveGameIcon(masteryTermId(input.catalog, recipe.unlockMasteryId), input.catalog.icons)
          : { status: 'missing' },
      })
    }

    const requirementMissing = utensilMissing || machineMissing || unlockMissing
    const entry: RecipeReadinessEntry = {
      id: recipe.id,
      displayName: displayForTerm(input.catalog, recipe.termId, input.language),
      icon: resolveGameIcon(recipe.termId, input.catalog.icons),
      missing,
    }

    if (missingIngredients.length === 0 && !requirementMissing) {
      ready.push(entry)
      continue
    }

    if (missingIngredients.length >= ALMOST_MISSING_LIMIT + 1) {
      blocked.push(entry)
      continue
    }

    almost.push(entry)
  }

  return { ready, almost, blocked }
}
