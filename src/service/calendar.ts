import type { AppLanguage, CatalogDocument, DisplayName, GameTerm } from '../types/catalog.ts'
import type {
  CalendarFields,
  CalendarFormView,
  CalendarInput,
  CalendarOption,
  CalendarSeasonId,
  CalendarValidationError,
} from '../types/calendar.ts'
import type { PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'

export const CALENDAR_SEASONS: CalendarSeasonId[] = ['spring', 'summer', 'fall', 'winter']

export const DAYS_PER_SEASON = 28

export const DAYS_PER_YEAR = DAYS_PER_SEASON * CALENDAR_SEASONS.length

export const TOWN_RANK_ORDER = ['F', 'E', 'D', 'C', 'B', 'A', 'S'] as const

const SEASON_FALLBACK: Record<CalendarSeasonId, string> = {
  spring: 'Spring',
  summer: 'Summer',
  fall: 'Fall',
  winter: 'Winter',
}

const messages = {
  'pt-BR': {
    day: 'Dia precisa ser um inteiro de 1 a 28.',
    season: (names: string[]) => `Estação precisa ser ${names.slice(0, -1).join(', ')} ou ${names.at(-1)}.`,
    year: 'Ano precisa ser um inteiro maior ou igual a 1.',
    townRank: 'Selecione um nível válido da Classificação da Cidade para verificar quais sementes estão disponíveis.',
    greenhouseUnlocked: 'Estufa precisa ser marcada como liberada ou não liberada.',
    oceanFarmUnlocked: 'Fazenda subaquática precisa ser marcada como liberada ou não liberada.',
  },
  en: {
    day: 'Day must be an integer from 1 to 28.',
    season: (names: string[]) => `Season must be ${names.slice(0, -1).join(', ')} or ${names.at(-1)}.`,
    year: 'Year must be an integer greater than or equal to 1.',
    townRank: 'Town Rank must be a rank used by the source to unlock a seed.',
    greenhouseUnlocked: 'Greenhouse must be marked as unlocked or locked.',
    oceanFarmUnlocked: 'Ocean farm must be marked as unlocked or locked.',
  },
} as const

export type CalendarValidationResult =
  | { ok: true; calendar: CalendarFields }
  | { ok: false; error: CalendarValidationError }

function parseInteger(value: unknown): number | null {
  if (typeof value === 'number' && Number.isInteger(value)) {
    return value
  }
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value)
    if (Number.isInteger(parsed)) {
      return parsed
    }
  }
  return null
}

export function normalizeSeason(value: unknown): CalendarSeasonId | null {
  if (typeof value !== 'string') {
    return null
  }
  const id = value.trim().toLowerCase()
  return CALENDAR_SEASONS.find((season) => season === id) ?? null
}

export function normalizeTownRank(value: unknown): string | null {
  if (typeof value !== 'string' || value.trim() === '') {
    return null
  }
  return value.trim().toUpperCase()
}

export function townRankIndex(rank: string): number {
  return TOWN_RANK_ORDER.findIndex((entry) => entry === rank.toUpperCase())
}

export function catalogTownRanks(catalog: CatalogDocument): string[] {
  const ranks = new Set<string>()
  for (const term of catalog.terms) {
    if (term.kind === 'town-rank') {
      const rank = normalizeTownRank(term.nameEn)
      if (rank) {
        ranks.add(rank)
      }
    }
  }
  for (const fact of catalog.plantingFacts) {
    const rank = normalizeTownRank(fact.townRankRequired)
    if (rank) {
      ranks.add(rank)
    }
  }

  return [...ranks].sort((left, right) => {
    const leftIndex = townRankIndex(left)
    const rightIndex = townRankIndex(right)
    if (leftIndex === -1 && rightIndex === -1) {
      return left.localeCompare(right)
    }
    if (leftIndex === -1) {
      return 1
    }
    if (rightIndex === -1) {
      return -1
    }
    return leftIndex - rightIndex
  })
}

function seasonTerm(catalog: CatalogDocument, season: CalendarSeasonId): GameTerm | null {
  return (
    catalog.terms.find((term) => term.kind === 'season' && term.id === `season-${season}`) ??
    catalog.terms.find(
      (term) => term.kind === 'season' && term.nameEn.toLowerCase() === SEASON_FALLBACK[season].toLowerCase(),
    ) ??
    null
  )
}

function rankTerm(catalog: CatalogDocument, rank: string): GameTerm | null {
  return (
    catalog.terms.find((term) => term.kind === 'town-rank' && term.nameEn.toUpperCase() === rank) ?? null
  )
}

function fallbackDisplayName(text: string, language: AppLanguage): DisplayName {
  return {
    text,
    language,
    ptBrConfirmed: false,
    ptBrResolved: false,
  }
}

export function resolveSeasonName(
  catalog: CatalogDocument,
  season: CalendarSeasonId,
  language: AppLanguage,
): DisplayName {
  const term = seasonTerm(catalog, season)
  if (term) {
    return resolveDisplayName(term, language)
  }
  return fallbackDisplayName(SEASON_FALLBACK[season], language)
}

export function resolveTownRankName(
  catalog: CatalogDocument,
  rank: string,
  language: AppLanguage,
): DisplayName {
  const term = rankTerm(catalog, rank)
  if (term) {
    return resolveDisplayName(term, language)
  }
  return fallbackDisplayName(rank, language)
}

export function calendarOptions(
  catalog: CatalogDocument,
  language: AppLanguage,
): { seasons: CalendarOption[]; townRanks: CalendarOption[] } {
  return {
    seasons: CALENDAR_SEASONS.map((season) => ({
      id: season,
      displayName: resolveSeasonName(catalog, season, language),
    })),
    townRanks: catalogTownRanks(catalog).map((rank) => ({
      id: rank,
      displayName: resolveTownRankName(catalog, rank, language),
    })),
  }
}

export function hasValidCalendar(state: PlayerState, catalog: CatalogDocument): boolean {
  if (state.day == null || state.year == null || state.season == null || state.townRank == null) {
    return false
  }
  return validateCalendarInput(
    {
      day: state.day,
      season: state.season,
      year: state.year,
      townRank: state.townRank,
      greenhouseUnlocked: state.greenhouseUnlocked,
      oceanFarmUnlocked: state.oceanFarmUnlocked,
    },
    catalog,
    state.language,
  ).ok
}

export function calendarErrorText(
  field: CalendarValidationError['field'],
  catalog: CatalogDocument,
  language: AppLanguage,
): string {
  const text = messages[language]
  return field === 'season'
    ? text.season(CALENDAR_SEASONS.map((id) => resolveSeasonName(catalog, id, language).text))
    : text[field]
}

export function validateCalendarInput(
  input: CalendarInput,
  catalog: CatalogDocument,
  language: AppLanguage,
): CalendarValidationResult {
  const reject = (field: CalendarValidationError['field']): CalendarValidationResult => ({
    ok: false,
    error: { field, message: calendarErrorText(field, catalog, language) },
  })
  const day = parseInteger(input.day)
  if (day == null || day < 1 || day > DAYS_PER_SEASON) {
    return reject('day')
  }

  const season = normalizeSeason(input.season)
  if (!season) {
    return reject('season')
  }

  const year = parseInteger(input.year)
  if (year == null || year < 1) {
    return reject('year')
  }

  const townRank = normalizeTownRank(input.townRank)
  const allowedRanks = catalogTownRanks(catalog)
  if (!townRank || (allowedRanks.length > 0 && !allowedRanks.includes(townRank))) {
    return reject('townRank')
  }

  if (typeof input.greenhouseUnlocked !== 'boolean') {
    return reject('greenhouseUnlocked')
  }
  if (typeof input.oceanFarmUnlocked !== 'boolean') {
    return reject('oceanFarmUnlocked')
  }

  return {
    ok: true,
    calendar: {
      day,
      season,
      year,
      townRank,
      greenhouseUnlocked: input.greenhouseUnlocked,
      oceanFarmUnlocked: input.oceanFarmUnlocked,
    },
  }
}

export function applyCalendar(
  state: PlayerState,
  input: CalendarInput,
  catalog: CatalogDocument,
  language: AppLanguage,
): { ok: true; state: PlayerState } | { ok: false; error: CalendarValidationError; state: PlayerState } {
  const validated = validateCalendarInput(input, catalog, language)
  if (!validated.ok) {
    return { ok: false, error: validated.error, state }
  }

  return {
    ok: true,
    state: {
      ...state,
      day: validated.calendar.day,
      season: validated.calendar.season,
      year: validated.calendar.year,
      townRank: validated.calendar.townRank,
      greenhouseUnlocked: validated.calendar.greenhouseUnlocked,
      oceanFarmUnlocked: validated.calendar.oceanFarmUnlocked,
    },
  }
}

export function calendarFormView(
  state: PlayerState,
  catalog: CatalogDocument,
  language: AppLanguage,
): CalendarFormView {
  const options = calendarOptions(catalog, language)
  const season = normalizeSeason(state.season)
  return {
    day: state.day,
    season: season ?? state.season,
    year: state.year,
    townRank: state.townRank,
    greenhouseUnlocked: state.greenhouseUnlocked,
    oceanFarmUnlocked: state.oceanFarmUnlocked,
    seasons: options.seasons,
    townRanks: options.townRanks,
    dateReady: hasValidCalendar(state, catalog),
    seasonSummary: season ? resolveSeasonName(catalog, season, language).text : state.season,
  }
}
