import type {
  AppLanguage,
  CatalogDocument,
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
import { normalizeSearchText, termMatchesSearch } from './search-text.ts'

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
  const query = normalizeSearchText(input.query)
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
    if (query.length > 0 && !termMatchesSearch(term, query)) {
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