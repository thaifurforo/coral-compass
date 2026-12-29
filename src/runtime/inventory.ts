import {
  applyInventoryQuantity,
  applyMachineOwned,
  applyMasteryLevel,
  applyUtensilOwned,
  listInventory as listInventoryFromCatalog,
  listMachines as listMachinesFromCatalog,
  listMasteries as listMasteriesFromCatalog,
  listUtensils as listUtensilsFromCatalog,
  type InventoryListEntry,
  type MachineListEntry,
  type MasteryListEntry,
  type UtensilListEntry,
} from '../service/inventory.ts'
import type { AppLanguage, ItemListControls } from '../types/catalog.ts'
import { getItemListControls } from './item-list-controls.ts'
import type { PersonalStateError } from '../types/player-state.ts'
import { persistPersonalState, type PersonalStateRuntimeOptions } from './personal-state.ts'
import type { StartedApp } from './start-app.ts'

export type { InventoryListEntry, MachineListEntry, MasteryListEntry, UtensilListEntry }

export type InventoryRuntimeOptions = PersonalStateRuntimeOptions & {
  started: StartedApp
}

export type InventoryWriteError = {
  message: string
}

export type InventoryWriteResult =
  | { ok: true; started: StartedApp }
  | { ok: false; error: InventoryWriteError | PersonalStateError }

export function listInventory(
  started: StartedApp,
  language: AppLanguage,
  query = '',
  listControls?: ItemListControls,
): InventoryListEntry[] {
  return listInventoryFromCatalog(
    started.catalog,
    started.personalState,
    language,
    query,
    listControls ?? getItemListControls(),
  )
}

export function listUtensils(started: StartedApp, language: AppLanguage): UtensilListEntry[] {
  return listUtensilsFromCatalog(started.catalog, started.personalState, language)
}

export function listMachines(started: StartedApp, language: AppLanguage): MachineListEntry[] {
  return listMachinesFromCatalog(started.catalog, started.personalState, language)
}

export function listMasteries(started: StartedApp, language: AppLanguage): MasteryListEntry[] {
  return listMasteriesFromCatalog(started.catalog, started.personalState, language)
}

function persistStartedState(
  started: StartedApp,
  nextState: StartedApp['personalState'],
  options: PersonalStateRuntimeOptions,
): InventoryWriteResult {
  const written = persistPersonalState(nextState, options)
  if (!written.ok) {
    return written
  }

  return {
    ok: true,
    started: {
      ...started,
      personalState: nextState,
      persistenceError: null,
    },
  }
}

export function setInventoryQuantity(
  input: { itemId: string; quantity: unknown },
  options: InventoryRuntimeOptions,
): InventoryWriteResult {
  const applied = applyInventoryQuantity(
    options.started.catalog,
    options.started.personalState,
    input.itemId,
    input.quantity,
  )
  if (!applied.ok) {
    return applied
  }

  return persistStartedState(options.started, applied.state, options)
}

export function setUtensilOwned(
  input: { utensilId: string; owned: boolean },
  options: InventoryRuntimeOptions,
): InventoryWriteResult {
  const applied = applyUtensilOwned(
    options.started.catalog,
    options.started.personalState,
    input.utensilId,
    input.owned,
  )
  if (!applied.ok) {
    return applied
  }

  return persistStartedState(options.started, applied.state, options)
}

export function setMachineOwned(
  input: { machineId: string; owned: boolean },
  options: InventoryRuntimeOptions,
): InventoryWriteResult {
  const applied = applyMachineOwned(
    options.started.catalog,
    options.started.personalState,
    input.machineId,
    input.owned,
  )
  if (!applied.ok) {
    return applied
  }

  return persistStartedState(options.started, applied.state, options)
}

export function setMasteryLevel(
  input: { masteryId: string; level: unknown },
  options: InventoryRuntimeOptions,
): InventoryWriteResult {
  const applied = applyMasteryLevel(
    options.started.catalog,
    options.started.personalState,
    input.masteryId,
    input.level,
  )
  if (!applied.ok) {
    return applied
  }

  return persistStartedState(options.started, applied.state, options)
}
