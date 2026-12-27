import { CATALOG_JSON_FILE, CATALOG_PUBLIC_BASE, EXPECTED_CATALOG_VERSION } from '../config/app.ts'
import type { CatalogReader } from '../types/catalog.ts'

export function createBrowserCatalogReader(): CatalogReader {
  return {
    async readCatalogText() {
      const catalogUrl = `${CATALOG_PUBLIC_BASE}/${CATALOG_JSON_FILE}?v=${EXPECTED_CATALOG_VERSION}`
      const response = await fetch(catalogUrl, { cache: 'no-cache' })
      if (!response.ok) {
        throw new Error('Catálogo ausente.')
      }
      return response.text()
    },
  }
}
