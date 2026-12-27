import type {
  AppLanguage,
  CatalogDocument,
  DisplayName,
  GameTerm,
  ItemListControls,
  ResolvedGameIcon,
} from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'
import {
  applyDisplayNameCollisions,
  buildItemListIndexes,
  matchesIngredientGroupFilter,
  matchesItemTypeFilter,
  resolveListControls,
  sortItemListRows,
} from './item-list.ts'

export const INVALID_QUANTITY_MESSAGE =
  'A quantidade precisa ser um inteiro maior ou igual a zero.'

export const UNKNOWN_ITEM_MESSAGE = 'O item não está no catálogo.'

export const UNKNOWN_UTENSIL_MESSAGE = 'O utensílio não está no catálogo.'

export const UNKNOWN_MACHINE_MESSAGE = 'A máquina não está no catálogo.'

export const UNKNOWN_MASTERY_MESSAGE = 'O Domínio não está no catálogo.'

export const INVALID_MASTERY_LEVEL_MESSAGE =
  'O nível de Domínio precisa ser um inteiro de 0 a 10, ou ficar vazio quando ainda não foi informado.'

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

export type MachineListEntry = {
  machineId: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  owned: boolean
}

export type MasteryListEntry = {
  masteryId: string
  displayName: DisplayName
  level: number | null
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

function normalizeName(value: string): string {
  return value.trim().toLocaleLowerCase()
}

function confirmedPtBrName(term: GameTerm): string | null {
  if (term.ptBrStatus !== 'confirmed') {
    return null
  }
  if (typeof term.namePtBr !== 'string' || term.namePtBr.trim() === '') {
    return null
  }
  return term.namePtBr
}

function matchesInventoryQuery(term: GameTerm, query: string): boolean {
  if (normalizeName(term.nameEn).includes(query)) {
    return true
  }

  const ptBrName = confirmedPtBrName(term)
  return ptBrName !== null && normalizeName(ptBrName).includes(query)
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
  query = '',
  listControls?: ItemListControls,
): InventoryListEntry[] {
  const normalized = normalizeName(query)
  const controls = resolveListControls(listControls)
  const indexes = buildItemListIndexes(catalog)
  const listed: Array<InventoryListEntry & { nameEn: string }> = []

  for (const item of catalog.items) {
    const quantity = playerState.inventory[item.id] ?? 0
    if (quantity <= 0) {
      continue
    }
    const term = termById(catalog, item.termId)
    if (!term) {
      continue
    }
    if (normalized.length > 0 && !matchesInventoryQuery(term, normalized)) {
      continue
    }
    if (!matchesItemTypeFilter(item.id, controls.typeFilter, indexes)) {
      continue
    }
    if (!matchesIngredientGroupFilter(item.id, controls.groupFilter, indexes)) {
      continue
    }
    listed.push({
      itemId: item.id,
      displayName: displayForTerm(catalog, item.termId, language),
      icon: resolveGameIcon(item.termId, catalog.icons),
      quantity,
      nameEn: term.nameEn,
    })
  }

  const entries: InventoryListEntry[] = listed.map((entry) => ({
    itemId: entry.itemId,
    displayName: entry.displayName,
    icon: entry.icon,
    quantity: entry.quantity,
  }))
  const nameEns = listed.map((entry) => entry.nameEn)
  applyDisplayNameCollisions(entries, nameEns)

  return sortItemListRows(
    entries.map((entry) => ({
      itemId: entry.itemId,
      displayName: entry.displayName,
      quantity: entry.quantity,
      entry,
    })),
    controls.sort,
    catalog,
  ).map((row) => row.entry)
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

export function listMachines(
  catalog: CatalogDocument,
  playerState: PlayerState,
  language: AppLanguage,
): MachineListEntry[] {
  const owned = new Set(playerState.ownedMachines)
  return catalog.machines.map((machine) => ({
    machineId: machine.id,
    displayName: displayForTerm(catalog, machine.termId, language),
    icon: resolveGameIcon(machine.termId, catalog.icons),
    owned: owned.has(machine.id),
  }))
}

export function listMasteries(
  catalog: CatalogDocument,
  playerState: PlayerState,
  language: AppLanguage,
): MasteryListEntry[] {
  return catalog.masteries.map((mastery) => ({
    masteryId: mastery.id,
    displayName: displayForTerm(catalog, mastery.termId, language),
    level: masteryLevelOf(playerState, mastery.id),
  }))
}

function masteryLevelOf(playerState: PlayerState, masteryId: string): number | null {
  if (!(masteryId in playerState.masteryLevels)) {
    return null
  }
  return playerState.masteryLevels[masteryId as keyof PlayerState['masteryLevels']] ?? null
}

export function isMasteryLevel(value: unknown): value is number | null {
  if (value === null) {
    return true
  }
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= 10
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

export function applyMachineOwned(
  catalog: CatalogDocument,
  playerState: PlayerState,
  machineId: string,
  owned: unknown,
): InventoryMutationResult {
  if (!catalog.machines.some((machine) => machine.id === machineId)) {
    return { ok: false, error: { message: UNKNOWN_MACHINE_MESSAGE } }
  }
  if (typeof owned !== 'boolean') {
    return { ok: false, error: { message: UNKNOWN_MACHINE_MESSAGE } }
  }

  const current = playerState.ownedMachines.filter((id) => id !== machineId)
  return {
    ok: true,
    state: {
      ...playerState,
      ownedMachines: owned ? [...current, machineId] : current,
    },
  }
}

export function applyMasteryLevel(
  catalog: CatalogDocument,
  playerState: PlayerState,
  masteryId: string,
  level: unknown,
): InventoryMutationResult {
  if (!catalog.masteries.some((mastery) => mastery.id === masteryId)) {
    return { ok: false, error: { message: UNKNOWN_MASTERY_MESSAGE } }
  }
  if (!isMasteryLevel(level)) {
    return { ok: false, error: { message: INVALID_MASTERY_LEVEL_MESSAGE } }
  }
  if (!(masteryId in playerState.masteryLevels)) {
    return { ok: false, error: { message: UNKNOWN_MASTERY_MESSAGE } }
  }

  return {
    ok: true,
    state: {
      ...playerState,
      masteryLevels: {
        ...playerState.masteryLevels,
        [masteryId]: level,
      },
    },
  }
}
