import type { AppLanguage, CatalogDocument } from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'

export type AppSession = {
  catalog: CatalogDocument
  language: AppLanguage
  personalState: PlayerState
}

let session: AppSession | null = null

export function rememberAppSession(next: AppSession): void {
  session = next
}

export function clearAppSession(): void {
  session = null
}

export function currentAppSession(): AppSession | null {
  return session
}
