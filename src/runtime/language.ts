import { resolveDisplayName } from '../service/display-name.ts'
import type { AppLanguage, DisplayName, GameTerm } from '../types/catalog.ts'
import type { PersonalStateError, PlayerState } from '../types/player-state.ts'
import { personalStateSession } from './app-session.ts'
import { writePersonalChange, type PersonalStateRuntimeOptions } from './personal-state.ts'

export type { DisplayName }

export type SetLanguageInput = {
  language: AppLanguage
}

export type SetLanguageResult = {
  language: AppLanguage
  personalState: PlayerState
  persistenceError: PersonalStateError | null
}

export function isAppLanguage(value: string): value is AppLanguage {
  return value === 'pt-BR' || value === 'en'
}

export function setLanguage(
  fallback: PlayerState,
  input: SetLanguageInput,
  options: PersonalStateRuntimeOptions = {},
): SetLanguageResult {
  const session = personalStateSession(options)
  const current = session?.personalState ?? fallback
  const personalState: PlayerState = {
    ...current,
    language: input.language,
    inventory: { ...current.inventory },
    ownedUtensils: [...current.ownedUtensils],
    ownedMachines: [...current.ownedMachines],
    masteryLevels: { ...current.masteryLevels },
    museumMarks: { ...current.museumMarks },
    offeringMarks: { ...current.offeringMarks },
    preferences: { ...current.preferences },
  }
  const written = writePersonalChange(personalState, options, { session, keepWhenRejected: true })

  return {
    language: input.language,
    personalState,
    persistenceError: written.ok ? null : written.error,
  }
}

export function resolveTermDisplayName(term: GameTerm, language: AppLanguage): DisplayName {
  return resolveDisplayName(term, language)
}

export function resolveCatalogDisplayNames(
  terms: readonly GameTerm[],
  language: AppLanguage,
): Record<string, DisplayName> {
  const names: Record<string, DisplayName> = {}
  for (const term of terms) {
    names[term.id] = resolveDisplayName(term, language)
  }
  return names
}

export function displayNameWarningVisible(name: DisplayName): boolean {
  return name.language === 'pt-BR' && !name.ptBrResolved
}
