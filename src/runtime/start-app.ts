import { DEFAULT_LANGUAGE } from '../config/app.ts'
import { catalogIsLoaded } from '../service/catalog-status.ts'
import type { AppLanguage } from '../types/catalog.ts'

export type StartedApp = {
  language: AppLanguage
  catalogLoaded: boolean
}

export function startApp(): StartedApp {
  return {
    language: DEFAULT_LANGUAGE,
    catalogLoaded: catalogIsLoaded(),
  }
}
