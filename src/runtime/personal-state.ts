import { DEFAULT_LANGUAGE, PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { defaultGiftPersonalFields } from '../service/gift-consult.ts'
import { emptyMasteryLevels } from '../types/player-state.ts'
import { createPersonalExportFile } from '../repository/personal-export-file.ts'
import { createBrowserPersonalStateRepository, createPersonalStateRepository } from '../repository/player-state-store.ts'
import {
  INVALID_IMPORT_MESSAGE,
  parseImportedPlayerState,
  serializePlayerStateExport,
} from '../service/personal-file.ts'
import type {
  PersonalExportFile,
  PersonalStateError,
  PersonalStateRepository,
  PersonalStateWriteResult,
  PersonalStorage,
  PlayerState,
} from '../types/player-state.ts'

export type PersonalStateRuntimeOptions = {
  personalStateRepository?: PersonalStateRepository
  personalStorage?: PersonalStorage
}

export function emptyPersonalState(): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: DEFAULT_LANGUAGE,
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

export function resolvePersonalStateRepository(
  options: PersonalStateRuntimeOptions = {},
): PersonalStateRepository {
  if (options.personalStateRepository) {
    return options.personalStateRepository
  }
  if (options.personalStorage) {
    return createPersonalStateRepository(options.personalStorage)
  }
  return createBrowserPersonalStateRepository()
}

export function persistPersonalState(
  state: PlayerState,
  options: PersonalStateRuntimeOptions = {},
): PersonalStateWriteResult {
  return resolvePersonalStateRepository(options).write(state)
}

export type PersonalExportResult =
  | { ok: true; file: PersonalExportFile }
  | { ok: false; error: PersonalStateError }

export type PersonalImportResult =
  | { ok: true; personalState: PlayerState }
  | { ok: false; error: PersonalStateError }

export type PersonalClearResult =
  | { ok: true; personalState: PlayerState }
  | { ok: false; error: PersonalStateError }

function invalidFileError(): PersonalStateError {
  return { code: 'invalid-file', message: INVALID_IMPORT_MESSAGE }
}

function currentPersonalState(options: PersonalStateRuntimeOptions): PlayerState | PersonalStateError {
  const restored = resolvePersonalStateRepository(options).read()
  if (!restored.ok) {
    return restored.error
  }
  return restored.document ?? emptyPersonalState()
}

function isPersonalStateError(value: PlayerState | PersonalStateError): value is PersonalStateError {
  return 'code' in value && 'message' in value && !('schemaVersion' in value)
}

export function exportPlayerState(options: PersonalStateRuntimeOptions = {}): PersonalExportResult {
  const current = currentPersonalState(options)
  if (isPersonalStateError(current)) {
    return { ok: false, error: current }
  }

  return {
    ok: true,
    file: createPersonalExportFile(serializePlayerStateExport(current)),
  }
}

export function importPlayerState(
  raw: string,
  options: PersonalStateRuntimeOptions = {},
): PersonalImportResult {
  const imported = parseImportedPlayerState(raw)
  if (!imported.ok) {
    return { ok: false, error: invalidFileError() }
  }

  const written = resolvePersonalStateRepository(options).write(imported.document)
  if (!written.ok) {
    return written
  }

  return { ok: true, personalState: imported.document }
}

export function clearPlayerState(options: PersonalStateRuntimeOptions = {}): PersonalClearResult {
  const empty = emptyPersonalState()
  const written = resolvePersonalStateRepository(options).write(empty)
  if (!written.ok) {
    return written
  }
  return { ok: true, personalState: empty }
}
