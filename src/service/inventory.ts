import type {
  AppLanguage,
  CatalogDocument,
  DisplayName,
  GameTerm,
  ResolvedGameIcon,
} from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'

export const INVALID_QUANTITY_MESSAGE =
  'A quantidade precisa ser um inteiro maior ou igual a zero.'

export const UNKNOWN_ITEM_MESSAGE = 'O item não está no catálogo.'

export const UNKNOWN_UTENSIL_MESSAGE = 'O utensílio não está no catálogo.'

export type InventoryListEntry = {
  itemId: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  quantity: number
}

export type UtensilListEntry = {
  utensilId: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  owned: boolean
}

export type InventoryMutationError = {
  message: string
}

export type InventoryMutationResult =
  | { ok: true; state: PlayerState }
  | { ok: false; error: InventoryMutationError }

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
    return { text: termId, language, ptBrConfirmed: false }
  }
  return resolveDisplayName(term, language)
}

export function isInventoryQuantity(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
}

export function listInventory(
  catalog: CatalogDocument,
  playerState: PlayerState,
  language: AppLanguage,
): InventoryListEntry[] {
  return catalog.items.map((item) => ({
    itemId: item.id,
    displayName: displayForTerm(catalog, item.termId, language),
    icon: resolveGameIcon(item.termId, catalog.icons),
    quantity: playerState.inventory[item.id] ?? 0,
  }))
}

export function listUtensils(
  catalog: CatalogDocument,
  playerState: PlayerState,
  language: AppLanguage,
): UtensilListEntry[] {
  const owned = new Set(playerState.ownedUtensils)
  return catalog.utensils.map((utensil) => ({
    utensilId: utensil.id,
    displayName: displayForTerm(catalog, utensil.termId, language),
    icon: resolveGameIcon(utensil.termId, catalog.icons),
    owned: owned.has(utensil.id),
  }))
}

export function applyInventoryQuantity(
  catalog: CatalogDocument,
  playerState: PlayerState,
  itemId: string,
  quantity: unknown,
): InventoryMutationResult {
  if (!catalog.items.some((item) => item.id === itemId)) {
    return { ok: false, error: { message: UNKNOWN_ITEM_MESSAGE } }
  }
  if (!isInventoryQuantity(quantity)) {
    return { ok: false, error: { message: INVALID_QUANTITY_MESSAGE } }
  }

  const inventory = { ...playerState.inventory }
  if (quantity === 0) {
    delete inventory[itemId]
  } else {
    inventory[itemId] = quantity
  }

  return {
    ok: true,
    state: {
      ...playerState,
      inventory,
    },
  }
}

export function applyUtensilOwned(
  catalog: CatalogDocument,
  playerState: PlayerState,
  utensilId: string,
  owned: unknown,
): InventoryMutationResult {
  if (!catalog.utensils.some((utensil) => utensil.id === utensilId)) {
    return { ok: false, error: { message: UNKNOWN_UTENSIL_MESSAGE } }
  }
  if (typeof owned !== 'boolean') {
    return { ok: false, error: { message: UNKNOWN_UTENSIL_MESSAGE } }
  }

  const current = playerState.ownedUtensils.filter((id) => id !== utensilId)
  return {
    ok: true,
    state: {
      ...playerState,
      ownedUtensils: owned ? [...current, utensilId] : current,
    },
  }
}
