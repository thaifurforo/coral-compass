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
import { canonicalRecipeTermId, recipeKindOf } from './recipe-term.ts'
import { normalizeSearchText, termMatchesSearch } from './search-text.ts'
import { resolveUnlockName } from './unlock-name.ts'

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

export type RecipeProductBlock = [RecipeSheet, ...RecipeSheet[]]

export type RecipeProductSheet = Pick<
  RecipeSheet, 'displayName' | 'icon' | 'outputItemId' | 'ownedQuantity'
> & {
  blocks: RecipeProductBlock[]
}

export type RecipeProductSheetResult =
  | { ok: true; product: RecipeProductSheet }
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
  unlockName: DisplayName | null
  missing: RecipeMissing[]
}

export type RecipeReadinessList = {
  ready: RecipeReadinessEntry[]
  almost: RecipeReadinessEntry[]
  blocked: RecipeReadinessEntry[]
}

export type RecipeProductEntry = RecipeReadinessEntry & { key: string }

export type RecipeProductList = Record<keyof RecipeReadinessList, RecipeProductEntry[]> & {
  searchStatus: RecipeSearchResult['status']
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
  withMembers: boolean,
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
      ...(withMembers ? { members: groupMembers(catalog, row.groupId, language, personalState) } : {}),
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
  const view = slotView(catalog, slot, language, personalState, false)
  return {
    kind: 'ingredient',
    displayName: view.displayName,
    icon: view.icon,
  }
}

function recipeKind(recipe: CatalogRecipe): RecipeKind {
  return recipeKindOf(recipe)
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
    const term = termsById.get(canonicalRecipeTermId(input.catalog, recipe))
    if (!term || !termMatchesSearch(term, query)) {
      continue
    }

    hits.push({
      id: recipe.id,
      displayName: resolveDisplayName(term, input.language),
      icon: resolveGameIcon(recipe.termId, input.catalog.icons),
    })
  }

  if (hits.length === 0) {
    return { status: 'no-result', hits: [] }
  }

  return { status: 'results', hits }
}

type RecipeSheetInput = {
  catalog: CatalogDocument
  recipeId: string
  language: AppLanguage
  personalState?: PlayerState
}

export function getRecipe(input: RecipeSheetInput): RecipeSheetResult {
  const recipe = input.catalog.recipes.find((entry) => entry.id === input.recipeId)
  if (!recipe) {
    return { ok: false, error: { message: UNKNOWN_RECIPE_MESSAGE } }
  }
  return { ok: true, recipe: recipeSheet(input, recipe) }
}

function recipeSheet(input: RecipeSheetInput, recipe: CatalogRecipe): RecipeSheet {
  const kind = recipeKind(recipe)
  const personalState = input.personalState ?? emptyStock()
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
  const unlockName = resolveUnlockName(input.catalog, recipe, input.language)
  const unlock = unlockName ? { kind: recipe.unlockKind ?? 'initially', displayName: unlockName } : null

  return {
    id: recipe.id,
    displayName: displayForTerm(input.catalog, canonicalRecipeTermId(input.catalog, recipe), input.language),
    icon: resolveGameIcon(recipe.termId, input.catalog.icons),
    kind,
    outputQuantity: recipe.outputQuantity,
    outputItemId: recipe.outputItemId,
    ownedQuantity: stockOf(personalState, recipe.outputItemId),
    ingredients: slotsForRecipe(input.catalog, recipe.id).map((slot) =>
      slotView(input.catalog, slot, input.language, personalState, true),
    ),
    utensil,
    machine,
    processingTime: kind === 'processing' ? (recipe.processingTime ?? null) : null,
    processingTimeStatus:
      kind === 'processing' ? (recipe.processingTimeStatus ?? (recipe.processingTime ? 'informed' : 'missing')) : null,
    unlock,
  }
}

type ReadinessInput = {
  catalog: CatalogDocument
  language: AppLanguage
  personalState: PlayerState
}

export function listRecipeReadiness(input: ReadinessInput): RecipeReadinessList {
  return recipeReadiness(input, input.catalog.recipes)
}

function recipeReadiness(input: ReadinessInput, recipes: CatalogRecipe[]): RecipeReadinessList {
  const ready: RecipeReadinessEntry[] = []
  const almost: RecipeReadinessEntry[] = []
  const blocked: RecipeReadinessEntry[] = []
  const ownedUtensils = new Set(input.personalState.ownedUtensils)
  const ownedMachines = new Set(input.personalState.ownedMachines)

  for (const recipe of recipes) {
    const slots = slotsForRecipe(input.catalog, recipe.id)
    const missingIngredients = slots
      .filter((slot) => !slotFulfilled(input.catalog, slot, input.personalState))
      .map((slot) => missingFromSlot(input.catalog, slot, input.language, input.personalState))

    const kind = recipeKind(recipe)
    const utensilMissing =
      kind === 'cooking' && Boolean(recipe.utensilId) && !ownedUtensils.has(recipe.utensilId ?? '')
    const machineMissing =
      kind === 'processing' && Boolean(recipe.machineId) && !ownedMachines.has(recipe.machineId ?? '')
    const unlockName = resolveUnlockName(input.catalog, recipe, input.language)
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
    if (unlockMissing && unlockName) {
      missing.push({
        kind: recipe.unlockKind === 'mastery' ? 'mastery' : 'unlock',
        displayName: unlockName,
        icon: recipe.unlockKind === 'mastery' && recipe.unlockMasteryId
          ? resolveGameIcon(masteryTermId(input.catalog, recipe.unlockMasteryId), input.catalog.icons)
          : { status: 'missing' },
      })
    }

    const requirementMissing = utensilMissing || machineMissing || unlockMissing
    const entry: RecipeReadinessEntry = {
      id: recipe.id,
      displayName: displayForTerm(input.catalog, canonicalRecipeTermId(input.catalog, recipe), input.language),
      icon: resolveGameIcon(recipe.termId, input.catalog.icons),
      unlockName,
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

function recipeProductKey(recipe: CatalogRecipe): string {
  return recipe.outputItemId && !recipe.outputGroupId
    ? `item:${recipe.outputItemId}`
    : `recipe:${recipe.id}`
}

function productDisplayTermId(
  catalog: CatalogDocument,
  firstMethod: CatalogRecipe,
  multiple: boolean,
): string {
  if (!multiple) return canonicalRecipeTermId(catalog, firstMethod)
  return catalog.items.find((item) => item.id === firstMethod.outputItemId)?.termId ?? firstMethod.termId
}

function productIconTermId(
  catalog: CatalogDocument,
  firstMethod: CatalogRecipe,
  multiple: boolean,
): string {
  if (!multiple) return firstMethod.termId
  return catalog.items.find((item) => item.id === firstMethod.outputItemId)?.termId ?? firstMethod.termId
}

export function listRecipeProducts(input: ReadinessInput & { query?: string; kind?: RecipeKind }): RecipeProductList {
  const query = normalizeSearchText(input.query ?? '')
  const searching = query.length >= MIN_SEARCH_LENGTH
  const products = new Map<string, [CatalogRecipe, ...CatalogRecipe[]]>()
  for (const recipe of input.catalog.recipes) {
    const key = recipeProductKey(recipe)
    const methods = products.get(key)
    if (methods) {
      methods.push(recipe)
    } else {
      products.set(key, [recipe])
    }
  }

  const terms = new Map(input.catalog.terms.map((term) => [term.id, term]))
  const matches = (termId: string) => {
    const term = terms.get(termId)
    return term ? termMatchesSearch(term, query) : false
  }
  const list: RecipeProductList = { ready: [], almost: [], blocked: [], searchStatus: 'idle' }

  for (const [key, allMethods] of products) {
    const methods = input.kind ? allMethods.filter((method) => recipeKind(method) === input.kind) : allMethods
    if (methods.length === 0) continue
    const multiple = allMethods.length > 1
    const termId = productDisplayTermId(input.catalog, allMethods[0], multiple)
    const iconTermId = productIconTermId(input.catalog, allMethods[0], multiple)
    if (
      searching &&
      !matches(termId) &&
      !methods.some((method) => matches(canonicalRecipeTermId(input.catalog, method)))
    ) {
      continue
    }
    if (searching) list.searchStatus = 'results'

    const readiness = recipeReadiness(input, methods)
    const status = readiness.ready.length ? 'ready' : readiness.almost.length ? 'almost' : 'blocked'
    const [first, ...others] = readiness[status]
    const best = others.reduce(
      (best, method) => method.missing.length < best.missing.length ? method : best,
      first,
    )
    const entry = { ...best, key }
    if (multiple) {
      entry.displayName = displayForTerm(input.catalog, termId, input.language)
      entry.icon = resolveGameIcon(iconTermId, input.catalog.icons)
    }
    list[status].push(entry)
  }

  if (searching && list.searchStatus === 'idle') list.searchStatus = 'no-result'
  return list
}

function sharedPreparationKey(recipe: CatalogRecipe, method: RecipeSheet): string | null {
  // Só compacte escolhas completas de um ingrediente. Métodos com vários
  // ingredientes preservam cada conjunto inteiro em seu próprio bloco.
  if (method.ingredients.length !== 1 || method.ingredients[0].kind === 'alternative') return null
  if (method.kind === 'processing' && (method.processingTimeStatus !== 'informed' || !method.processingTime)) {
    return null
  }
  return JSON.stringify({
    kind: recipe.kind,
    utensil: recipe.utensilId,
    machine: recipe.machineId ?? null,
    quantity: recipe.outputQuantity,
    time: method.processingTime,
    unlock: recipe.unlockKind ?? null,
    mastery: recipe.unlockMasteryId ?? null,
    level: recipe.unlockLevel ?? null,
    unlockTerm: recipe.unlockTermId ?? null,
    unlockText: recipe.unlockText ?? null,
  })
}

export function getRecipeProduct(input: RecipeSheetInput): RecipeProductSheetResult {
  const recipe = input.catalog.recipes.find((entry) => entry.id === input.recipeId)
  if (!recipe) {
    return { ok: false, error: { message: UNKNOWN_RECIPE_MESSAGE } }
  }

  const key = recipeProductKey(recipe)
  const recipes = input.catalog.recipes.filter((entry) => recipeProductKey(entry) === key)
  const multiple = recipes.length > 1
  const displayTermId = productDisplayTermId(input.catalog, recipes[0], multiple)
  const iconTermId = productIconTermId(input.catalog, recipes[0], multiple)
  const blocks: RecipeProductBlock[] = []
  const sharedBlocks = new Map<string, RecipeProductBlock>()
  for (const entry of recipes) {
    const method = recipeSheet(input, entry)
    const preparation = sharedPreparationKey(entry, method)
    const shared = preparation === null ? undefined : sharedBlocks.get(preparation)
    if (shared) {
      shared.push(method)
    } else {
      const block: RecipeProductBlock = [method]
      blocks.push(block)
      if (preparation !== null) sharedBlocks.set(preparation, block)
    }
  }

  return {
    ok: true,
    product: {
      displayName: displayForTerm(input.catalog, displayTermId, input.language),
      icon: resolveGameIcon(iconTermId, input.catalog.icons),
      outputItemId: recipe.outputItemId,
      ownedQuantity: input.personalState ? stockOf(input.personalState, recipe.outputItemId) : 0,
      blocks,
    },
  }
}
