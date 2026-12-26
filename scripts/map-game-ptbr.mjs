const PREFERRED_NAMESPACES = {
  item: ['DT_InventoryItems'],
  recipe: ['DT_InventoryItems'],
  utensil: ['DT_InventoryItems'],
  machine: ['DT_InventoryItems'],
  quality: ['SculptureQuality'],
}

export const GAME_TEXT_SOURCE_ID = 'game-text-coral-island'

function fold(value) {
  return value.trim().replace(/[’']/g, "'").toLocaleLowerCase('en')
}

function normalizePt(value) {
  return value.trim().replace(/[’']/g, "'")
}

function uniqueNormalized(values) {
  const map = new Map()
  for (const value of values) {
    const key = normalizePt(value).toLocaleLowerCase('pt-BR')
    if (!map.has(key)) {
      map.set(key, normalizePt(value))
    }
  }
  return [...map.values()]
}

function hitsForName(entries, nameEn) {
  const exact = entries.filter((entry) => entry.en === nameEn)
  if (exact.length > 0) {
    return exact
  }
  const folded = fold(nameEn)
  return entries.filter((entry) => fold(entry.en) === folded)
}

function preferredHits(term, hits) {
  const namespaces = PREFERRED_NAMESPACES[term.kind]
  if (!namespaces) {
    return hits
  }
  const preferred = hits.filter((entry) => namespaces.includes(entry.ns))
  return preferred.length > 0 ? preferred : hits
}

function displayedValues(hits) {
  return hits.map((entry) => (typeof entry.pt === 'string' && entry.pt.trim() !== '' ? entry.pt : entry.en))
}

function resolveHits(term, hits) {
  if (hits.length === 0) {
    return null
  }

  const scoped = preferredHits(term, hits)
  const translated = scoped.filter((entry) => typeof entry.pt === 'string' && entry.pt.trim() !== '')
  const pool = translated.length > 0 ? translated : scoped
  const values = uniqueNormalized(displayedValues(pool))
  if (values.length !== 1) {
    return null
  }

  const namePtBr = values[0]
  const english = fold(pool[0].en)
  if (translated.length === 0 || fold(namePtBr) === english) {
    return {
      namePtBr,
      ptBrStatus: 'game-shows-english',
    }
  }

  return {
    namePtBr,
    ptBrStatus: 'confirmed',
  }
}

export function mapTermFromGameText(term, entries) {
  let hits = hitsForName(entries, term.nameEn)
  if (hits.length === 0 && term.kind === 'altar' && !/altar$/i.test(term.nameEn.trim())) {
    hits = hitsForName(entries, `${term.nameEn.trim()} Altar`)
  }
  return resolveHits(term, hits)
}

export function applyGamePtBr(catalog, entries, capturedAt) {
  const sources = catalog.sources.filter((source) => source.id !== GAME_TEXT_SOURCE_ID)
  sources.push({
    id: GAME_TEXT_SOURCE_ID,
    name: 'Coral Island Game.locres',
    kind: 'game-text',
    capturedAt,
  })

  const traces = (catalog.fieldTraces ?? []).filter(
    (trace) => !(trace.entityKind === 'term' && trace.fieldName === 'namePtBr'),
  )

  const terms = catalog.terms.map((term) => {
    const mapped = mapTermFromGameText(term, entries)
    if (!mapped) {
      return {
        ...term,
        namePtBr: null,
        ptBrStatus: 'unconfirmed',
      }
    }

    traces.push({
      entityKind: 'term',
      entityId: term.id,
      fieldName: 'namePtBr',
      sourceId: GAME_TEXT_SOURCE_ID,
    })

    return {
      ...term,
      namePtBr: mapped.namePtBr,
      ptBrStatus: mapped.ptBrStatus,
      sourceId: GAME_TEXT_SOURCE_ID,
    }
  })

  return {
    ...catalog,
    sources,
    terms,
    fieldTraces: traces,
  }
}

export function summarizePtBr(terms) {
  return {
    confirmed: terms.filter((term) => term.ptBrStatus === 'confirmed').length,
    gameShowsEnglish: terms.filter((term) => term.ptBrStatus === 'game-shows-english').length,
    unconfirmed: terms.filter((term) => term.ptBrStatus === 'unconfirmed').length,
  }
}
