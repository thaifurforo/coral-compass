import { DEFAULT_LANGUAGE, PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createBrowserCatalogReader } from '../repository/catalog-store.ts'
import { loadCatalog } from '../service/catalog-load.ts'
import type { AppLanguage, CatalogLoadError, CatalogReader } from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'

export type StartedApp = {
  ok: true
  language: AppLanguage
  personalState: PlayerState
  catalogVersion: string
}

export type FailedStart = {
  ok: false
  error: CatalogLoadError
}

export type StartAppResult = StartedApp | FailedStart

export type StartAppOptions = {
  catalogReader?: CatalogReader
}

function emptyPersonalState(): PlayerState {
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
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
  }
}

export async function startApp(options: StartAppOptions = {}): Promise<StartAppResult> {
  const reader = options.catalogReader ?? createBrowserCatalogReader()
  const loaded = await loadCatalog(reader)

  if (!loaded.ok) {
    return loaded
  }

  const personalState = emptyPersonalState()

  return {
    ok: true,
    language: personalState.language,
    personalState,
    catalogVersion: loaded.catalog.manifest.catalogVersion,
  }
}
