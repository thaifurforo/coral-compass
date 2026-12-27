import type {
  AppLanguage,
  CatalogDocument,
  GameTerm,
  ItemPreference,
  ItemSearchHit,
  ItemSearchResult,
} from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'

const MIN_SEARCH_LENGTH = 2

function normalize(value: string): string {
  return value.trim().toLocaleLowerCase()
}

function confirmedPtBrName(term: GameTerm): string | null {
  if (term.ptBrStatus !== 'confirmed') {
    return null
  }
  if (typeof term.namePtBr !== 'string' || term.namePtBr.trim() === '') {
    return null
  }
  return term.namePtBr
}

function matchesQuery(term: GameTerm, query: string): boolean {
  if (normalize(term.nameEn).includes(query)) {
    return true
  }

  const ptBrName = confirmedPtBrName(term)
  return ptBrName !== null && normalize(ptBrName).includes(query)
}

function preferenceOf(personalState: PlayerState, itemId: string): ItemPreference | null {
  const preference = personalState.preferences[itemId]
  return preference === 'sell' || preference === 'keep' ? preference : null
}

export function searchItems(input: {
  catalog: CatalogDocument
  query: string
  language: AppLanguage
  personalState: PlayerState
}): ItemSearchResult {
  const query = normalize(input.query)
  if (query.length < MIN_SEARCH_LENGTH) {
    return { status: 'idle', hits: [] }
  }

  const termsById = new Map(input.catalog.terms.map((term) => [term.id, term]))
  const hits: ItemSearchHit[] = []
  const nameEns: string[] = []

  for (const item of input.catalog.items) {
    const term = termsById.get(item.termId)
    if (!term || !matchesQuery(term, query)) {
      continue
    }

    hits.push({
      id: item.id,
      displayName: resolveDisplayName(term, input.language),
      icon: resolveGameIcon(term.id, input.catalog.icons),
      preference: preferenceOf(input.personalState, item.id),
      museum: item.museumDonatable
        ? { donated: input.personalState.museumMarks[item.id] === true }
        : null,
    })
    nameEns.push(term.nameEn)
  }

  const nameCounts = new Map<string, number>()
  for (const hit of hits) {
    nameCounts.set(hit.displayName.text, (nameCounts.get(hit.displayName.text) ?? 0) + 1)
  }
  for (let index = 0; index < hits.length; index += 1) {
    const hit = hits[index]
    const nameEn = nameEns[index]
    if (!hit || !nameEn) {
      continue
    }
    if ((nameCounts.get(hit.displayName.text) ?? 0) > 1 && hit.displayName.text !== nameEn) {
      hits[index] = {
        ...hit,
        displayName: {
          ...hit.displayName,
          text: `${hit.displayName.text} (${nameEn})`,
        },
      }
    }
  }

  if (hits.length === 0) {
    return { status: 'no-result', hits: [] }
  }

  return { status: 'results', hits }
}
