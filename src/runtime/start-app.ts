import { createBrowserCatalogReader } from '../repository/catalog-store.ts'
import { loadCatalog } from '../service/catalog-load.ts'
import type { AppLanguage, CatalogDocument, CatalogLoadError, CatalogReader, GameTerm } from '../types/catalog.ts'
import type { PersonalStateError, PlayerState } from '../types/player-state.ts'
import { clearAppSession, rememberAppSession } from './app-session.ts'
import { clearCalendarSession, rememberCalendarSession } from './calendar.ts'
import {
  displayNameWarningVisible,
  isAppLanguage,
  resolveCatalogDisplayNames,
  resolveTermDisplayName,
  setLanguage,
} from './language.ts'
import { resetItemListControls } from './item-list-controls.ts'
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
  catalog: CatalogDocument
  terms: GameTerm[]
  persistenceError: PersonalStateError | null
}

export type FailedStart = {
  ok: false
  language: AppLanguage
  error: CatalogLoadError
}

export type StartAppResult = StartedApp | FailedStart

export type StartAppOptions = PersonalStateRuntimeOptions & {
  catalogReader?: CatalogReader
}

export {
  clearPlayerState,
  displayNameWarningVisible,
  exportPlayerState,
  importPlayerState,
  isAppLanguage,
  persistPersonalState,
  resolveCatalogDisplayNames,
  resolveTermDisplayName,
  setLanguage,
}

export type { AppLanguage, DisplayName, GameTerm } from '../types/catalog.ts'
export type { PersonalExportFile, PersonalStateError, PlayerState } from '../types/player-state.ts'

export async function startApp(options: StartAppOptions = {}): Promise<StartAppResult> {
  const reader = options.catalogReader ?? createBrowserCatalogReader()
  const loaded = await loadCatalog(reader)
  const restored = resolvePersonalStateRepository(options).read()
  const personalState = restored.ok && restored.document ? restored.document : emptyPersonalState()

  if (!loaded.ok) {
    clearAppSession()
    clearCalendarSession()
    return { ...loaded, language: personalState.language }
  }

  resetItemListControls()

  const persistenceError = restored.ok ? null : restored.error
  rememberCalendarSession(loaded.catalog, personalState, options)

  rememberAppSession({
    catalog: loaded.catalog,
    language: personalState.language,
    personalState,
  })

  return {
    ok: true,
    language: personalState.language,
    personalState,
    catalogVersion: loaded.catalog.manifest.catalogVersion,
    catalog: loaded.catalog,
    terms: loaded.catalog.terms,
    persistenceError,
  }
}
