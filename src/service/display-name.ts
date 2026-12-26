import type { AppLanguage, DisplayName, GameTerm } from '../types/catalog.ts'

function confirmedPtBrText(term: GameTerm): string | null {
  if (term.ptBrStatus !== 'confirmed') {
    return null
  }
  if (typeof term.namePtBr !== 'string' || term.namePtBr.trim() === '') {
    return null
  }
  return term.namePtBr
}

export function resolveDisplayName(term: GameTerm, language: AppLanguage): DisplayName {
  if (language === 'en') {
    return {
      text: term.nameEn,
      language,
      ptBrConfirmed: term.ptBrStatus === 'confirmed',
    }
  }

  const confirmed = confirmedPtBrText(term)
  if (confirmed) {
    return {
      text: confirmed,
      language,
      ptBrConfirmed: true,
    }
  }

  return {
    text: term.nameEn,
    language,
    ptBrConfirmed: false,
  }
}
