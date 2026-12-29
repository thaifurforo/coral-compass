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
import type { CatalogDocument } from '../types/catalog.ts'
import { personalStateSession, updateAppSession } from './app-session.ts'
import type { StartedApp } from './start-app.ts'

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

export function writePersonalChange(
  state: PlayerState,
  options: PersonalStateRuntimeOptions,
  { session = personalStateSession(options), keepWhenRejected = false } = {},
): PersonalStateWriteResult {
  const written = persistPersonalState(state, options)
  if (session && (written.ok || keepWhenRejected)) {
    updateAppSession(session, state, !written.ok)
  }
  return written
}

export type StartedWriteOptions = PersonalStateRuntimeOptions & { started: StartedApp }

type PersonalChange =
  | { ok: true; state: PlayerState }
  | { ok: false; error: { message: string } }

export function changeStartedPersonalState(
  options: StartedWriteOptions,
  change: (state: PlayerState, catalog: CatalogDocument) => PersonalChange,
): { ok: true; started: StartedApp } | { ok: false; error: { message: string } | PersonalStateError } {
  const { started } = options
  const session = personalStateSession(options)
  const { personalState, catalog } = session ?? started
  const applied = change(personalState, catalog)
  if (!applied.ok) {
    return applied
  }

  const written = writePersonalChange(applied.state, options, { session })
  if (!written.ok) {
    return written
  }

  return {
    ok: true,
    started: {
      ...started,
      ...(session && { catalog, catalogVersion: catalog.manifest.catalogVersion, terms: catalog.terms }),
      language: applied.state.language,
      personalState: applied.state,
      persistenceError: null,
    },
  }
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

export function exportPlayerState(options: PersonalStateRuntimeOptions = {}): PersonalExportResult {
  const restored = resolvePersonalStateRepository(options).read()
  if (!restored.ok) {
    return restored
  }

  const session = personalStateSession(options)
  const current = session?.pendingWrite ? session.personalState : restored.document ?? emptyPersonalState()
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

  const written = writePersonalChange(imported.document, options)
  if (!written.ok) {
    return written
  }

  return { ok: true, personalState: imported.document }
}

export function clearPlayerState(options: PersonalStateRuntimeOptions = {}): PersonalClearResult {
  const empty = emptyPersonalState()
  const written = writePersonalChange(empty, options)
  if (!written.ok) {
    return written
  }
  return { ok: true, personalState: empty }
}
