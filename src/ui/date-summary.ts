export type DateSummaryInput = {
  day: number | null
  season: string | null
  year: number | null
}

export type UiLanguage = 'pt-BR' | 'en'

export function dateSummaryText(date: DateSummaryInput, language: UiLanguage): string {
  if (date.day == null || date.season == null || date.season.trim() === '' || date.year == null) {
    return language === 'en'
      ? 'The date has not been entered yet.'
      : 'A data ainda não foi informada.'
  }

  if (language === 'en') {
    return `Day ${date.day} · ${date.season} · Year ${date.year}`
  }

  return `Dia ${date.day} · ${date.season} · Ano ${date.year}`
}
