import { createBrowserCatalogReader } from '../repository/catalog-store.ts'
import { loadCatalog } from '../service/catalog-load.ts'
import type { AppLanguage, CatalogLoadError, CatalogReader, GameTerm } from '../types/catalog.ts'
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
import {
  emptyPersonalState,
  persistPersonalState,
  resolvePersonalStateRepository,
  type PersonalStateRuntimeOptions,
} from './personal-state.ts'

export type StartedApp = {
  ok: true
  language: AppLanguage
  personalState: PlayerState
  catalogVersion: string
  terms: GameTerm[]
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

export {
  displayNameWarningVisible,
  isAppLanguage,
  persistPersonalState,
  resolveCatalogDisplayNames,
  resolveTermDisplayName,
  setLanguage,
}

export type { AppLanguage, DisplayName, GameTerm } from '../types/catalog.ts'
export type { PersonalStateError, PlayerState } from '../types/player-state.ts'

export async function startApp(options: StartAppOptions = {}): Promise<StartAppResult> {
  const reader = options.catalogReader ?? createBrowserCatalogReader()
  const loaded = await loadCatalog(reader)

  if (!loaded.ok) {
    clearAppSession()
    clearCalendarSession()
    return loaded
  }

  const restored = resolvePersonalStateRepository(options).read()
  const personalState = restored.ok && restored.document ? restored.document : emptyPersonalState()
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
    terms: loaded.catalog.terms,
    persistenceError,
  }
}
