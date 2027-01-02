import type {
  AppLanguage,
  CatalogDocument,
  CatalogItem,
  CatalogRecipe,
  DisplayName,
  GameTerm,
  GetItemResult,
  ItemArtisanUse,
  ItemEquipment,
  ItemMuseum,
  ItemOffering,
  ItemPreference,
  ItemProducingRecipe,
  ItemProductionEquipment,
  ItemProductionIngredient,
  ItemProductionMethod,
  ItemRecipeUse,
  ItemUseRelation,
  RecipeIngredient,
  RecipeKind,
  ResolvedGameIcon,
} from '../types/catalog.ts'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { defaultGiftPersonalFields, giftPreferencesForItem } from './gift-consult.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'
import { resolveItemPrices } from './item-prices.ts'
import { canonicalRecipeTermId } from './recipe-term.ts'
import {
  getRecipe as getResolvedRecipe,
  getRecipeProduct,
  type RecipeSheet as ResolvedRecipe,
} from './recipes.ts'

export const UNKNOWN_ITEM_MESSAGE = 'O item não está no catálogo.'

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

function iconForTerm(catalog: CatalogDocument, termId: string): ResolvedGameIcon {
  return resolveGameIcon(termId, catalog.icons)
}

function ingredientsOf(catalog: CatalogDocument, recipeId: string): RecipeIngredient[] {
  return catalog.recipeIngredients
    .filter((entry) => entry.recipeId === recipeId)
    .sort((left, right) => left.position - right.position)
}

function memberOfGroup(catalog: CatalogDocument, groupId: string, itemId: string): boolean {
  return catalog.ingredientGroupMembers.some(
    (member) => member.groupId === groupId && member.itemId === itemId,
  )
}

function equipmentFromRecipe(catalog: CatalogDocument, method: ResolvedRecipe): ItemEquipment[] {
  const equipment: ItemEquipment[] = []
  if (method.utensil) {
    const utensil = method.utensil
    if (catalog.utensils.some((entry) => entry.id === utensil.utensilId)) {
      equipment.push({
        kind: 'utensil',
        id: utensil.utensilId,
        displayName: utensil.displayName,
        icon: utensil.icon,
      })
    }
  }
  if (method.machine) {
    const machine = method.machine
    if (catalog.machines.some((entry) => entry.id === machine.machineId)) {
      equipment.push({
        kind: 'machine',
        id: machine.machineId,
        displayName: machine.displayName,
        icon: machine.icon,
      })
    }
  }
  return equipment
}

function productionIngredient(ingredient: ResolvedRecipe['ingredients'][number]): ItemProductionIngredient {
  const base: ItemProductionIngredient = {
    kind: ingredient.kind,
    quantity: ingredient.quantity,
    displayName: ingredient.displayName,
    icon: ingredient.icon,
  }
  if (ingredient.kind === 'alternative') {
    return {
      ...base,
      alternatives: (ingredient.alternatives ?? []).map((alternative) => ({
        id: alternative.id,
        displayName: alternative.displayName,
        icon: alternative.icon,
      })),
    }
  }
  return base
}

function productionMethod(
  catalog: CatalogDocument,
  method: ResolvedRecipe,
): ItemProductionMethod {
  const equipment: ItemProductionEquipment[] = equipmentFromRecipe(catalog, method).map(
    ({ kind, displayName, icon }) => ({ kind, displayName, icon }),
  )
  return {
    recipeId: method.id,
    ingredients: method.ingredients.map(productionIngredient),
    equipment,
  }
}

function destinationKey(recipe: CatalogRecipe): string {
  return recipe.outputItemId && !recipe.outputGroupId
    ? `item:${recipe.outputItemId}`
    : `recipe:${recipe.id}`
}

type UseAccumulator = {
  firstRecipe: CatalogRecipe
  recipeIds: string[]
  direct: boolean
  groupIds: string[]
  methods: ResolvedRecipe[]
}

function usesFor(
  catalog: CatalogDocument,
  item: CatalogItem,
  language: AppLanguage,
): ItemRecipeUse[] {
  const accumulators = new Map<string, UseAccumulator>()

  for (const recipe of catalog.recipes) {
    const ingredients = ingredientsOf(catalog, recipe.id)
    const direct = ingredients.some((entry) => entry.itemId === item.id)
    const groupIds: string[] = []
    for (const entry of ingredients) {
      if (
        entry.groupId !== null &&
        !groupIds.includes(entry.groupId) &&
        memberOfGroup(catalog, entry.groupId, item.id)
      ) {
        groupIds.push(entry.groupId)
      }
    }
    if (!direct && groupIds.length === 0) {
      continue
    }

    const key = destinationKey(recipe)
    let accumulator = accumulators.get(key)
    if (!accumulator) {
      accumulator = {
        firstRecipe: recipe,
        recipeIds: [],
        direct: false,
        groupIds: [],
        methods: [],
      }
      accumulators.set(key, accumulator)
    }
    if (accumulator.recipeIds.includes(recipe.id)) {
      continue
    }

    accumulator.recipeIds.push(recipe.id)
    accumulator.direct = accumulator.direct || direct
    for (const groupId of groupIds) {
      if (!accumulator.groupIds.includes(groupId)) {
        accumulator.groupIds.push(groupId)
      }
    }
    const resolved = getResolvedRecipe({ catalog, recipeId: recipe.id, language })
    if (resolved.ok) {
      accumulator.methods.push(resolved.recipe)
    }
  }

  const uses: ItemRecipeUse[] = []
  for (const accumulator of accumulators.values()) {
    const { firstRecipe, recipeIds } = accumulator
    const multiple = recipeIds.length > 1
    const outputItem =
      firstRecipe.outputItemId && !firstRecipe.outputGroupId
        ? catalog.items.find((entry) => entry.id === firstRecipe.outputItemId)
        : undefined

    const recipeName = multiple && outputItem
      ? displayForTerm(catalog, outputItem.termId, language)
      : displayForTerm(catalog, canonicalRecipeTermId(catalog, firstRecipe), language)
    const productName = outputItem ? displayForTerm(catalog, outputItem.termId, language) : null
    const recipeIcon = multiple && outputItem
      ? iconForTerm(catalog, outputItem.termId)
      : iconForTerm(catalog, firstRecipe.termId)

    const relations: ItemUseRelation[] = []
    if (accumulator.direct) {
      relations.push({ via: 'name', groupId: null, groupName: null, groupIcon: null })
    }
    for (const groupId of accumulator.groupIds) {
      const group = catalog.ingredientGroups.find((entry) => entry.id === groupId)
      const termId = group?.termId
      relations.push({
        via: 'group',
        groupId,
        groupName: termId ? displayForTerm(catalog, termId, language) : null,
        groupIcon: termId ? iconForTerm(catalog, termId) : null,
      })
    }

    const equipment: ItemEquipment[] = []
    const seenEquipment = new Set<string>()
    for (const method of accumulator.methods) {
      for (const entry of equipmentFromRecipe(catalog, method)) {
        const equipmentKey = `${entry.kind}:${entry.id}`
        if (seenEquipment.has(equipmentKey)) {
          continue
        }
        seenEquipment.add(equipmentKey)
        equipment.push(entry)
      }
    }

    const groupRelation = relations.find((relation) => relation.via === 'group')
    const utensil = equipment.find((entry) => entry.kind === 'utensil') ?? null
    const machine = equipment.find((entry) => entry.kind === 'machine') ?? null

    uses.push({
      recipeId: firstRecipe.id,
      recipeIds,
      recipeName,
      productName,
      recipeIcon,
      kind: firstRecipe.kind,
      via: accumulator.direct ? 'name' : 'group',
      relations,
      groupName: groupRelation?.groupName ?? null,
      groupIcon: groupRelation?.groupIcon ?? null,
      equipment,
      utensilName: utensil?.displayName ?? null,
      utensilIcon: utensil?.icon ?? null,
      machineName: machine?.displayName ?? null,
      machineIcon: machine?.icon ?? null,
    })
  }

  return uses
}

const PRODUCTION_KINDS: readonly RecipeKind[] = ['cooking', 'processing', 'crafting']

function producingRecipesFor(
  catalog: CatalogDocument,
  item: CatalogItem,
  language: AppLanguage,
): ItemProducingRecipe[] {
  const groups = new Map<RecipeKind, CatalogRecipe[]>()
  const seen = new Set<string>()

  for (const recipe of catalog.recipes) {
    if (!PRODUCTION_KINDS.includes(recipe.kind as RecipeKind)) {
      continue
    }
    if (recipe.outputGroupId || recipe.outputItemId !== item.id || seen.has(recipe.id)) {
      continue
    }
    seen.add(recipe.id)
    const kind = recipe.kind as RecipeKind
    const entries = groups.get(kind)
    if (entries) {
      entries.push(recipe)
    } else {
      groups.set(kind, [recipe])
    }
  }

  const productions: ItemProducingRecipe[] = []
  const destinationsWithControl = new Set<string>()
  for (const [kind, recipes] of groups) {
    const first = recipes[0]
    const destination = destinationKey(first)
    const productResult = getRecipeProduct({ catalog, recipeId: first.id, language })
    const methodById = new Map<string, ResolvedRecipe>()
    if (productResult.ok) {
      for (const block of productResult.product.blocks) {
        for (const method of block) {
          if (!methodById.has(method.id)) {
            methodById.set(method.id, method)
          }
        }
      }
    }

    const methods: ItemProductionMethod[] = []
    for (const recipe of recipes) {
      const resolved =
        methodById.get(recipe.id) ??
        (() => {
          const fallback = getResolvedRecipe({ catalog, recipeId: recipe.id, language })
          return fallback.ok ? fallback.recipe : undefined
        })()
      if (resolved) {
        methods.push(productionMethod(catalog, resolved))
      }
    }
    if (methods.length === 0) {
      continue
    }

    productions.push({
      recipeId: first.id,
      recipeIds: recipes.map((recipe) => recipe.id),
      recipeName: productResult.ok
        ? productResult.product.displayName
        : displayForTerm(catalog, canonicalRecipeTermId(catalog, first), language),
      recipeIcon: productResult.ok
        ? productResult.product.icon
        : iconForTerm(catalog, first.termId),
      kind,
      opensRecipe: !destinationsWithControl.has(destination),
      methods,
    })
    destinationsWithControl.add(destination)
  }

  return productions
}

function artisanFor(
  catalog: CatalogDocument,
  item: CatalogItem,
  language: AppLanguage,
): { artisanUses: ItemArtisanUse[]; artisanInformed: boolean } {
  const rows = catalog.artisanUses.filter((entry) => entry.itemId === item.id)
  if (rows.length === 0) {
    return { artisanUses: [], artisanInformed: false }
  }

  return {
    artisanInformed: true,
    artisanUses: rows.map((row) => {
      const product = catalog.items.find((entry) => entry.id === row.productItemId)
      const productTermId = product?.termId ?? row.productItemId
      const machineIds = catalog.machines
        .filter((machine) => machine.termId === row.machineTermId)
        .map((machine) => machine.id)
      const recipeLinked = catalog.recipes.some((recipe) => {
        if (
          recipe.kind !== 'processing' ||
          recipe.outputGroupId ||
          recipe.outputItemId !== row.productItemId ||
          !recipe.machineId ||
          !machineIds.includes(recipe.machineId)
        ) {
          return false
        }
        return ingredientsOf(catalog, recipe.id).some(
          (entry) =>
            entry.itemId === item.id ||
            (entry.groupId !== null && memberOfGroup(catalog, entry.groupId, item.id)),
        )
      })

      return {
        productItemId: row.productItemId,
        machineTermId: row.machineTermId,
        productName: displayForTerm(catalog, productTermId, language),
        productIcon: iconForTerm(catalog, productTermId),
        machineName: displayForTerm(catalog, row.machineTermId, language),
        machineIcon: iconForTerm(catalog, row.machineTermId),
        recipeLinked,
      }
    }),
  }
}

function emptyPersonalMarks(): PlayerState {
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

function museumFor(item: CatalogItem, personalState: PlayerState): ItemMuseum {
  if (!item.museumDonatable) {
    return { donatable: false, donated: false }
  }

  return {
    donatable: true,
    donated: personalState.museumMarks[item.id] === true,
  }
}

function preferenceFor(personalState: PlayerState, itemId: string): ItemPreference | null {
  const preference = personalState.preferences[itemId]
  return preference === 'sell' || preference === 'keep' ? preference : null
}

function qualityDisplay(
  catalog: CatalogDocument,
  quality: string,
  language: AppLanguage,
): DisplayName {
  return displayForTerm(catalog, `quality-${quality}`, language)
}

function offeringsFor(
  catalog: CatalogDocument,
  item: CatalogItem,
  language: AppLanguage,
  personalState: PlayerState,
): ItemOffering[] {
  const requirements = catalog.offeringRequirements.filter((entry) => entry.itemId === item.id)
  const offerings: ItemOffering[] = []

  for (const requirement of requirements) {
    const offering = catalog.templeOfferings.find((entry) => entry.id === requirement.offeringId)
    if (!offering) {
      continue
    }

    offerings.push({
      offeringId: offering.id,
      offeringName: displayForTerm(catalog, offering.termId, language),
      altarName: displayForTerm(catalog, offering.altarTermId, language),
      quantity: requirement.quantity,
      requiredQualityName: requirement.requiredQuality
        ? qualityDisplay(catalog, requirement.requiredQuality, language)
        : null,
      completed: personalState.offeringMarks[offering.id] === true,
    })
  }

  return offerings
}

export function getItem(input: {
  catalog: CatalogDocument
  itemId: string
  language: AppLanguage
  personalState?: PlayerState
}): GetItemResult {
  const item = input.catalog.items.find((entry) => entry.id === input.itemId)
  if (!item) {
    return { ok: false, error: { message: UNKNOWN_ITEM_MESSAGE } }
  }

  const personalState = input.personalState ?? emptyPersonalMarks()
  const artisan = artisanFor(input.catalog, item, input.language)
  const gifts = giftPreferencesForItem({
    catalog: input.catalog,
    itemId: item.id,
    language: input.language,
    personalState,
  })

  return {
    ok: true,
    item: {
      id: item.id,
      displayName: displayForTerm(input.catalog, item.termId, input.language),
      icon: iconForTerm(input.catalog, item.termId),
      sellable: item.sellable,
      hasQuality: item.hasQuality,
      prices: resolveItemPrices({ catalog: input.catalog, item, language: input.language }),
      producingRecipes: producingRecipesFor(input.catalog, item, input.language),
      uses: usesFor(input.catalog, item, input.language),
      artisanUses: artisan.artisanUses,
      artisanInformed: artisan.artisanInformed,
      museum: museumFor(item, personalState),
      offerings: offeringsFor(input.catalog, item, input.language, personalState),
      preference: preferenceFor(personalState, item.id),
      quantity: personalState.inventory[item.id] ?? 0,
      giftPreferences: gifts.preferences,
      giftUniversal: gifts.giftUniversal,
      giftSaveReadingNotice: gifts.giftSaveReadingNotice,
    },
  }
}
