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
import { changeStartedPersonalState, type StartedWriteOptions } from './personal-state.ts'
import type { StartedApp } from './start-app.ts'

export type { InventoryListEntry, MachineListEntry, MasteryListEntry, UtensilListEntry }

export type InventoryRuntimeOptions = StartedWriteOptions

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

export function setInventoryQuantity(
  input: { itemId: string; quantity: unknown },
  options: InventoryRuntimeOptions,
): InventoryWriteResult {
  return changeStartedPersonalState(options, (state) => applyInventoryQuantity(
    options.started.catalog,
    state,
    input.itemId,
    input.quantity,
  ))
}

export function setUtensilOwned(
  input: { utensilId: string; owned: boolean },
  options: InventoryRuntimeOptions,
): InventoryWriteResult {
  return changeStartedPersonalState(options, (state) => applyUtensilOwned(
    options.started.catalog,
    state,
    input.utensilId,
    input.owned,
  ))
}

export function setMachineOwned(
  input: { machineId: string; owned: boolean },
  options: InventoryRuntimeOptions,
): InventoryWriteResult {
  return changeStartedPersonalState(options, (state) => applyMachineOwned(
    options.started.catalog,
    state,
    input.machineId,
    input.owned,
  ))
}

export function setMasteryLevel(
  input: { masteryId: string; level: unknown },
  options: InventoryRuntimeOptions,
): InventoryWriteResult {
  return changeStartedPersonalState(options, (state) => applyMasteryLevel(
    options.started.catalog,
    state,
    input.masteryId,
    input.level,
  ))
}
