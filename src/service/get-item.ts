import type {
  AppLanguage,
  CatalogDocument,
  CatalogItem,
  DisplayName,
  GameTerm,
  GetItemResult,
  ItemArtisanUse,
  ItemMuseum,
  ItemOffering,
  ItemPreference,
  ItemPriceRow,
  ItemRecipeUse,
  QualityId,
  RecipeIngredient,
  ResolvedGameIcon,
} from '../types/catalog.ts'
import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { defaultGiftPersonalFields, giftPreferencesForItem } from './gift-consult.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'

export const UNKNOWN_ITEM_MESSAGE = 'O item não está no catálogo.'

const QUALITIES: QualityId[] = ['basic', 'bronze', 'silver', 'gold', 'osmium']

const QUALITY_HUNDREDTHS: Record<Exclude<QualityId, 'basic'>, number> = {
  bronze: 115,
  silver: 130,
  gold: 150,
  osmium: 200,
}

function calculatedFromBasic(basic: number, quality: Exclude<QualityId, 'basic'>): number {
  return Math.floor((basic * QUALITY_HUNDREDTHS[quality] + 50) / 100)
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

function iconForTerm(catalog: CatalogDocument, termId: string): ResolvedGameIcon {
  return resolveGameIcon(termId, catalog.icons)
}

function qualityName(
  catalog: CatalogDocument,
  quality: QualityId,
  language: AppLanguage,
): DisplayName {
  return displayForTerm(catalog, `quality-${quality}`, language)
}

function informedAmount(
  catalog: CatalogDocument,
  itemId: string,
  quality: string,
): number | null {
  const price = catalog.itemPrices.find((entry) => entry.itemId === itemId && entry.quality === quality)
  if (!price || price.amountStatus === 'missing' || price.amountStatus === 'not-sellable') {
    return null
  }
  return typeof price.amount === 'number' ? price.amount : null
}

function pricesFor(
  catalog: CatalogDocument,
  item: CatalogItem,
  language: AppLanguage,
): ItemPriceRow[] {
  if (item.sellable === false) {
    if (!item.hasQuality) {
      return [{ quality: 'single', qualityName: null, amount: null, amountStatus: 'not-sellable' }]
    }
    return QUALITIES.map((quality) => ({
      quality,
      qualityName: qualityName(catalog, quality, language),
      amount: null,
      amountStatus: 'not-sellable' as const,
    }))
  }

  if (!item.hasQuality) {
    const amount = informedAmount(catalog, item.id, 'single')
    return [
      {
        quality: 'single',
        qualityName: null,
        amount,
        amountStatus: amount === null ? 'missing' : 'informed',
      },
    ]
  }

  const basic = informedAmount(catalog, item.id, 'basic')
  return QUALITIES.map((quality) => {
    const informed = informedAmount(catalog, item.id, quality)
    if (informed !== null) {
      return {
        quality,
        qualityName: qualityName(catalog, quality, language),
        amount: informed,
        amountStatus: 'informed' as const,
      }
    }

    if (quality !== 'basic' && basic !== null) {
      return {
        quality,
        qualityName: qualityName(catalog, quality, language),
        amount: calculatedFromBasic(basic, quality),
        amountStatus: 'calculated' as const,
      }
    }

    return {
      quality,
      qualityName: qualityName(catalog, quality, language),
      amount: null,
      amountStatus: 'missing' as const,
    }
  })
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

function usesFor(
  catalog: CatalogDocument,
  item: CatalogItem,
  language: AppLanguage,
): ItemRecipeUse[] {
  const uses: ItemRecipeUse[] = []

  for (const recipe of catalog.recipes) {
    const ingredients = ingredientsOf(catalog, recipe.id)
    const named = ingredients.some((entry) => entry.itemId === item.id)
    const groupIngredient = ingredients.find(
      (entry) => entry.groupId !== null && memberOfGroup(catalog, entry.groupId, item.id),
    )

    if (!named && !groupIngredient) {
      continue
    }

    const group = groupIngredient?.groupId
      ? catalog.ingredientGroups.find((entry) => entry.id === groupIngredient.groupId)
      : undefined
    const utensil = recipe.utensilId
      ? catalog.utensils.find((entry) => entry.id === recipe.utensilId)
      : undefined
    const machine = recipe.machineId
      ? catalog.machines.find((entry) => entry.id === recipe.machineId)
      : undefined

    uses.push({
      recipeId: recipe.id,
      recipeName: displayForTerm(catalog, recipe.termId, language),
      recipeIcon: iconForTerm(catalog, recipe.termId),
      kind: recipe.kind,
      via: named ? 'name' : 'group',
      groupName: group ? displayForTerm(catalog, group.termId, language) : null,
      groupIcon: group ? iconForTerm(catalog, group.termId) : null,
      utensilName: utensil ? displayForTerm(catalog, utensil.termId, language) : null,
      utensilIcon: utensil ? iconForTerm(catalog, utensil.termId) : null,
      machineName: machine ? displayForTerm(catalog, machine.termId, language) : null,
      machineIcon: machine ? iconForTerm(catalog, machine.termId) : null,
    })
  }

  return uses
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
      return {
        productName: displayForTerm(catalog, productTermId, language),
        productIcon: iconForTerm(catalog, productTermId),
        machineName: displayForTerm(catalog, row.machineTermId, language),
        machineIcon: iconForTerm(catalog, row.machineTermId),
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
      prices: pricesFor(input.catalog, item, input.language),
      uses: usesFor(input.catalog, item, input.language),
      artisanUses: artisan.artisanUses,
      artisanInformed: artisan.artisanInformed,
      museum: museumFor(item, personalState),
      offerings: offeringsFor(input.catalog, item, input.language, personalState),
      preference: preferenceFor(personalState, item.id),
      quantity: personalState.inventory[item.id] ?? 0,
      giftPreferences: gifts.preferences,
      giftSaveReadingNotice: gifts.giftSaveReadingNotice,
    },
  }
}
