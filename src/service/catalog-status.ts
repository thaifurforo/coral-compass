import { readCatalogVersion } from '../repository/catalog-store.ts'

export function catalogIsLoaded(): boolean {
  return readCatalogVersion() !== null
}
