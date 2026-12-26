import { createBrowserCatalogReader } from '../repository/catalog-store.ts'
import { loadCatalog } from '../service/catalog-load.ts'
import type { AppLanguage, CatalogLoadError, CatalogReader } from '../types/catalog.ts'
import type { PersonalExportFile, PersonalStateError, PlayerState } from '../types/player-state.ts'
import {
  clearPlayerState,
  emptyPersonalState,
  exportPlayerState,
  importPlayerState,
  persistPersonalState,
  resolvePersonalStateRepository,
  type PersonalStateRuntimeOptions,
} from './personal-state.ts'

export type StartedApp = {
  ok: true
  language: AppLanguage
  personalState: PlayerState
  catalogVersion: string
  persistenceError: PersonalStateError | null
}

export type FailedStart = {
  ok: false
  error: CatalogLoadError
}

export type StartAppResult = StartedApp | FailedStart

export type StartAppOptions = PersonalStateRuntimeOptions & {
  catalogReader?: CatalogReader
}

export { persistPersonalState, exportPlayerState, importPlayerState, clearPlayerState }
export type { PersonalExportFile, PlayerState }

export async function startApp(options: StartAppOptions = {}): Promise<StartAppResult> {
  const reader = options.catalogReader ?? createBrowserCatalogReader()
  const loaded = await loadCatalog(reader)

  if (!loaded.ok) {
    return loaded
  }

  const restored = resolvePersonalStateRepository(options).read()
  const personalState = restored.ok && restored.document ? restored.document : emptyPersonalState()
  const persistenceError = restored.ok ? null : restored.error

  return {
    ok: true,
    language: personalState.language,
    personalState,
    catalogVersion: loaded.catalog.manifest.catalogVersion,
    persistenceError,
  }
}
