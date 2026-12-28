import type { AppLanguage, DisplayName, GameTerm } from '../types/catalog.ts'

export function resolvedPtBrName(term: GameTerm): string | null {
  const name = term.namePtBr
  if (typeof name !== 'string' || !name.trim()) return null
  if (term.ptBrStatus === 'editorial-approved' || term.ptBrStatus === 'preserved-name') {
    if (!term.ptBrSourceId?.trim() || !term.ptBrReference?.trim()) return null
  }

  switch (term.ptBrStatus) {
    case 'confirmed':
    case 'editorial-approved':
      return name
    case 'game-shows-english':
      return name === term.nameEn ? name : null
    case 'preserved-name':
      return term.kind === 'npc' && name === term.nameEn ? name : null
    default:
      return null
  }
}

export function resolveDisplayName(term: GameTerm, language: AppLanguage): DisplayName {
  const name = resolvedPtBrName(term)
  return {
    text: language === 'pt-BR' && name !== null ? name : term.nameEn,
    language,
    ptBrConfirmed: name !== null &&
      (term.ptBrStatus === 'confirmed' || term.ptBrStatus === 'game-shows-english'),
    ptBrResolved: name !== null,
  }
}
