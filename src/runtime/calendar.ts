import { applyCalendar, calendarErrorText, calendarFormView } from '../service/calendar.ts'
import { listPlantings as listPlantingsFromCatalog } from '../service/plantings.ts'
import type { AppLanguage } from '../types/catalog.ts'
import type { CalendarFormView, CalendarInput, CalendarValidationError, PlantingList } from '../types/calendar.ts'
import type { PersonalStateError, PlayerState } from '../types/player-state.ts'
import { currentAppSession } from './app-session.ts'
import { emptyPersonalState, writePersonalChange } from './personal-state.ts'

export function getCalendarForm(language: AppLanguage): CalendarFormView | null {
  const session = currentAppSession()
  if (!session) {
    return null
  }
  return calendarFormView(session.personalState, session.catalog, language)
}

export function getCalendarErrorText(field: CalendarValidationError['field'], language: AppLanguage): string {
  const session = currentAppSession()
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
  const session = currentAppSession()
  if (!session) {
    return {
      ok: false,
      error: { field: 'day', message: getCalendarErrorText('day', language) },
      personalState: { ...emptyPersonalState(), language },
    }
  }

  const applied = applyCalendar(session.personalState, input, session.catalog, language)
  if (!applied.ok) {
    return { ok: false, error: applied.error, personalState: applied.state }
  }

  const written = writePersonalChange(applied.state, session.options, { session, keepWhenRejected: true })
  return {
    ok: true,
    personalState: applied.state,
    persistenceError: written.ok ? null : written.error,
  }
}

export function listPlantings(language: AppLanguage): PlantingList {
  const session = currentAppSession()
  if (!session) {
    return { needsDate: true, viable: [], unviable: [] }
  }
  return listPlantingsFromCatalog(session.catalog, session.personalState, language)
}
