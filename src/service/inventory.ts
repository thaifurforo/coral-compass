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

function withCollisionName(
  entry: InventoryListEntry,
  nameEn: string,
  collisions: Set<string>,
): InventoryListEntry {
  if (!collisions.has(entry.displayName.text) || entry.displayName.text === nameEn) {
    return entry
  }
  return {
    ...entry,
    displayName: {
      ...entry.displayName,
      text: `${entry.displayName.text} (${nameEn})`,
    },
  }
}

export function listInventory(
  catalog: CatalogDocument,
  playerState: PlayerState,
  language: AppLanguage,
  query = '',
): InventoryListEntry[] {
  const normalized = normalizeName(query)
  const listed = catalog.items.flatMap((item) => {
    const quantity = playerState.inventory[item.id] ?? 0
    if (quantity <= 0) {
      return []
    }
    const term = termById(catalog, item.termId)
    if (!term) {
      return []
    }
    if (normalized.length > 0 && !matchesInventoryQuery(term, normalized)) {
      return []
    }
    return [
      {
        itemId: item.id,
        displayName: displayForTerm(catalog, item.termId, language),
        icon: resolveGameIcon(item.termId, catalog.icons),
        quantity,
        nameEn: term.nameEn,
      },
    ]
  })

  const nameCounts = new Map<string, number>()
  for (const entry of listed) {
    nameCounts.set(entry.displayName.text, (nameCounts.get(entry.displayName.text) ?? 0) + 1)
  }
  const collisions = new Set(
    [...nameCounts.entries()].filter(([, count]) => count > 1).map(([name]) => name),
  )

  return listed.map((entry) => {
    const { nameEn, ...rest } = entry
    return withCollisionName(rest, nameEn, collisions)
  })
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
