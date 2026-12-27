import type { AppLanguage, DisplayName, GameTerm } from '../types/catalog.ts'

function gamePtBrText(term: GameTerm): string | null {
  if (typeof term.namePtBr !== 'string' || term.namePtBr.trim() === '') {
    return null
  }
  return term.namePtBr
}

function hasKnownGameName(term: GameTerm): boolean {
  return term.ptBrStatus === 'confirmed' || term.ptBrStatus === 'game-shows-english'
}

export function resolveDisplayName(term: GameTerm, language: AppLanguage): DisplayName {
  if (language === 'en') {
    return {
      text: term.nameEn,
      language,
      ptBrConfirmed: hasKnownGameName(term),
    }
  }

  if (term.ptBrStatus === 'confirmed') {
    const confirmed = gamePtBrText(term)
    if (confirmed) {
      return {
        text: confirmed,
        language,
        ptBrConfirmed: true,
      }
    }
  }

  if (term.ptBrStatus === 'game-shows-english') {
    return {
      text: gamePtBrText(term) ?? term.nameEn,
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
