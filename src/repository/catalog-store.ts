import { CATALOG_JSON_FILE, CATALOG_PUBLIC_BASE } from '../config/app.ts'
import type { CatalogReader } from '../types/catalog.ts'

export function createBrowserCatalogReader(): CatalogReader {
  return {
    async readCatalogText() {
      const response = await fetch(`${CATALOG_PUBLIC_BASE}/${CATALOG_JSON_FILE}`)
      if (!response.ok) {
        throw new Error('Catálogo ausente.')
      }
      return response.text()
    },
    async iconFileExists(assetPath: string) {
      const response = await fetch(`${CATALOG_PUBLIC_BASE}/${assetPath}`, { method: 'HEAD' })
      return response.ok
    },
  }
}
