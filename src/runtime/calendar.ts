import { applyCalendar, calendarErrorText, calendarFormView } from '../service/calendar.ts'
import { listPlantings as listPlantingsFromCatalog } from '../service/plantings.ts'
import type { AppLanguage, CatalogDocument } from '../types/catalog.ts'
import type { CalendarFormView, CalendarInput, CalendarValidationError, PlantingList } from '../types/calendar.ts'
import type { PersonalStateError, PlayerState } from '../types/player-state.ts'
import { emptyPersonalState, persistPersonalState, type PersonalStateRuntimeOptions } from './personal-state.ts'

type CalendarSession = {
  catalog: CatalogDocument
  state: PlayerState
  options: PersonalStateRuntimeOptions
}

let session: CalendarSession | null = null

export function rememberCalendarSession(
  catalog: CatalogDocument,
  state: PlayerState,
  options: PersonalStateRuntimeOptions = {},
): void {
  session = { catalog, state, options }
}

export function clearCalendarSession(): void {
  session = null
}

export function currentPersonalState(): PlayerState | null {
  return session?.state ?? null
}

export function getCalendarForm(language: AppLanguage): CalendarFormView | null {
  if (!session) {
    return null
  }
  return calendarFormView(session.state, session.catalog, language)
}

export function getCalendarErrorText(field: CalendarValidationError['field'], language: AppLanguage): string {
  if (!session) {
    return language === 'en' ? 'The catalog is not loaded.' : 'O catálogo ainda não foi carregado.'
  }
  return calendarErrorText(field, session.catalog, language)
}

export type SetCalendarResult =
  | {
      ok: true
      personalState: PlayerState
      persistenceError: PersonalStateError | null
    }
  | {
      ok: false
      error: CalendarValidationError
      personalState: PlayerState
    }

export function setCalendar(input: CalendarInput, language: AppLanguage): SetCalendarResult {
  if (!session) {
    return {
      ok: false,
      error: { field: 'day', message: getCalendarErrorText('day', language) },
      personalState: { ...emptyPersonalState(), language },
    }
  }

  const applied = applyCalendar(session.state, input, session.catalog, language)
  if (!applied.ok) {
    return { ok: false, error: applied.error, personalState: applied.state }
  }

  const written = persistPersonalState(applied.state, session.options)
  session = { ...session, state: applied.state }
  return {
    ok: true,
    personalState: applied.state,
    persistenceError: written.ok ? null : written.error,
  }
}

export function listPlantings(language: AppLanguage): PlantingList {
  if (!session) {
    return { needsDate: true, viable: [], unviable: [] }
  }
  return listPlantingsFromCatalog(session.catalog, session.state, language)
}
