import { createBrowserCatalogReader } from '../repository/catalog-store.ts'
import { loadCatalog } from '../service/catalog-load.ts'
import type { AppLanguage, CatalogLoadError, CatalogReader } from '../types/catalog.ts'
import type { PersonalStateError, PlayerState } from '../types/player-state.ts'
import { clearAppSession, rememberAppSession } from './app-session.ts'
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

export { persistPersonalState }

export async function startApp(options: StartAppOptions = {}): Promise<StartAppResult> {
  const reader = options.catalogReader ?? createBrowserCatalogReader()
  const loaded = await loadCatalog(reader)

  if (!loaded.ok) {
    clearAppSession()
    return loaded
  }

  const restored = resolvePersonalStateRepository(options).read()
  const personalState = restored.ok && restored.document ? restored.document : emptyPersonalState()
  const persistenceError = restored.ok ? null : restored.error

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
    persistenceError,
  }
}
