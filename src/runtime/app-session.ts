import type { AppLanguage, CatalogDocument } from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'
import type { PersonalStateRuntimeOptions } from './personal-state.ts'

export type AppSession = {
  catalog: CatalogDocument
  language: AppLanguage
  personalState: PlayerState
}

type RuntimeSession = AppSession & {
  options: PersonalStateRuntimeOptions
  pendingWrite: boolean
}

let session: RuntimeSession | null = null

export function rememberAppSession(next: AppSession, options: PersonalStateRuntimeOptions = {}): void {
  session = { ...next, options, pendingWrite: false }
}

export function clearAppSession(): void {
  session = null
}

export function currentAppSession(): RuntimeSession | null {
  return session
}

export function personalStateSession(options: PersonalStateRuntimeOptions): RuntimeSession | null {
  const storage = options.personalStateRepository ?? options.personalStorage
  const sessionStorage = session?.options.personalStateRepository ?? session?.options.personalStorage
  return storage === sessionStorage ? session : null
}

export function updateAppSession(current: RuntimeSession, personalState: PlayerState, pendingWrite: boolean): void {
  session = { ...current, personalState, language: personalState.language, pendingWrite }
}
