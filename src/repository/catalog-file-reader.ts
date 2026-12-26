import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { CATALOG_JSON_FILE } from '../config/app.ts'
import type { CatalogReader } from '../types/catalog.ts'

export function createFileCatalogReader(catalogRoot: string): CatalogReader {
  return {
    async readCatalogText() {
      return readFileSync(join(catalogRoot, CATALOG_JSON_FILE), 'utf8')
    },
    async iconFileExists(assetPath: string) {
      return existsSync(join(catalogRoot, assetPath))
    },
  }
}
