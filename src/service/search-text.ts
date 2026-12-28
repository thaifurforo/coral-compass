import type { GameTerm } from '../types/catalog.ts'
import { resolvedPtBrName } from './display-name.ts'

export function normalizeSearchText(value: string): string {
  return value
    .toLocaleLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .trim()
}

export function termMatchesSearch(term: GameTerm, query: string): boolean {
  const normalizedQuery = normalizeSearchText(query)
  if (normalizeSearchText(term.nameEn).includes(normalizedQuery)) {
    return true
  }

  const ptBrName = resolvedPtBrName(term)
  return ptBrName !== null && normalizeSearchText(ptBrName).includes(normalizedQuery)
}
