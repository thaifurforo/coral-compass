import type { AppLanguage } from '../types/catalog.ts'

export const DEFAULT_LANGUAGE: AppLanguage = 'pt-BR'

export const EXPECTED_CATALOG_VERSION = 'mvp-0.7.0'

export const CATALOG_JSON_FILE = 'catalog.json'

export const PUBLIC_BASE_URL = import.meta.env.BASE_URL

export const CATALOG_PUBLIC_BASE = `${PUBLIC_BASE_URL}catalog`

export const PERSONAL_SCHEMA_VERSION = 2

export const PERSONAL_SCHEMA_VERSION_1 = 1

export const PERSONAL_EXPORT_FILE_NAME = 'coral-compass-export.json'

export const PAGES_BASE_PATH = '/coral-compass/'

export const PAGES_SITE_URL = 'https://thaifurforo.github.io/coral-compass/'

export const PREVIEW_PAGES_BASE_PATH = '/coral-compass/preview/'

export const PREVIEW_PAGES_SITE_URL = 'https://thaifurforo.github.io/coral-compass/preview/'

export function personalStorageKey(baseUrl: string = PUBLIC_BASE_URL): string {
  return baseUrl.startsWith(PREVIEW_PAGES_BASE_PATH)
    ? 'coral-compass.preview.player-state'
    : 'coral-compass.player-state'
}

export const PERSONAL_STORAGE_KEY = personalStorageKey()
