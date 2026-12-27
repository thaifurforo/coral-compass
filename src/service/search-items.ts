import type {
  AppLanguage,
  CatalogDocument,
  GameTerm,
  ItemListControls,
  ItemPreference,
  ItemSearchHit,
  ItemSearchResult,
} from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'
import {
  applyDisplayNameCollisions,
  buildItemListIndexes,
  matchesIngredientGroupFilter,
  matchesItemTypeFilter,
  resolveListControls,
  sortItemListRows,
} from './item-list.ts'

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
  listControls?: ItemListControls
}): ItemSearchResult {
  const query = normalize(input.query)
  const controls = resolveListControls(input.listControls)
  const indexes = buildItemListIndexes(input.catalog)

  const termsById = new Map(input.catalog.terms.map((term) => [term.id, term]))
  const hits: ItemSearchHit[] = []
  const nameEns: string[] = []

  for (const item of input.catalog.items) {
    const term = termsById.get(item.termId)
    if (!term) {
      continue
    }
    if (query.length > 0 && !matchesQuery(term, query)) {
      continue
    }
    if (!matchesItemTypeFilter(item.id, controls.typeFilter, indexes)) {
      continue
    }
    if (!matchesIngredientGroupFilter(item.id, controls.groupFilter, indexes)) {
      continue
    }

    hits.push({
      id: item.id,
      displayName: resolveDisplayName(term, input.language),
      icon: resolveGameIcon(term.id, input.catalog.icons),
      quantity: input.personalState.inventory[item.id] ?? 0,
      preference: preferenceOf(input.personalState, item.id),
      museum: item.museumDonatable
        ? { donated: input.personalState.museumMarks[item.id] === true }
        : null,
    })
    nameEns.push(term.nameEn)
  }

  applyDisplayNameCollisions(hits, nameEns)

  const sorted = sortItemListRows(
    hits.map((hit) => ({
      itemId: hit.id,
      displayName: hit.displayName,
      quantity: hit.quantity,
      hit,
    })),
    controls.sort,
    input.catalog,
  )

  const orderedHits = sorted.map((row) => row.hit)

  if (orderedHits.length === 0) {
    return { status: 'no-result', hits: [] }
  }

  return { status: 'results', hits: orderedHits }
}