const PREFERRED_NAMESPACES = {
  item: ['DT_InventoryItems'],
  recipe: ['DT_InventoryItems'],
  utensil: ['DT_InventoryItems'],
  machine: ['DT_InventoryItems'],
  quality: ['SculptureQuality'],
  'item-type': ['DT_InventoryItems', 'DT_ItemCategories'],
  npc: ['DT_NPCCharacters', 'DT_CharacterNames'],
  'gift-grade': ['DT_GiftReaction', 'DT_UI'],
}

export const GAME_TEXT_SOURCE_ID = 'game-text-coral-island'

export const REVIEWED_PTBR = {
  'any-egg': 'Qualquer Ovo',
  'any-edible-ingredient': 'Qualquer Ingrediente Comestível',
  'rainbow-fish': 'Arco-íris Boesemani',
  snakehead: 'Cabeça-de-cobra',
  monkfish: 'Peixe pescador',
  yellowtail: 'Olhete',
  damselfish: 'Castanheta',
  mandarin: 'Peixe-mandarim',
  'yellowfin-tuna': 'Albacora',
  'giant-sea-bass': 'Robalo-gigante',
  'great-white-shark': 'Grande Tubarão Branco',
  'raja-ampat-shark': 'Tubarão epaulette',
  'little-wood-satyr-butterfly': 'Borboleta satirinho-do-bosque',
  'crowned-hairstreak-butterfly': 'Borboleta crowned hairstreak',
  'assam-silk-moth': 'Mariposa-da-seda-de-assam',
  'janetta-forester-butterfly': 'Borboleta janetta forester',
  tarantula: 'Caranguejeira',
  'spicebush-swallowtail-butterfly': 'Borboleta rabo-de-andorinha spicebush',
  'birdwing-butterfly': 'Borboleta-asa-de-pássaro',
  'magnolia-green-jumper': 'Papa-Moscas Verde',
  'banded-wollybear': 'Lagarta da Traça-tigre Isabella',
  'eastern-black-swallowtail': 'Lagarta de borboleta rabo-de-andorinha preto',
  saddleback: 'Costas-de-sela',
  'striped-garden-caterpillar': 'Lagarta de mariposa listrada de jardim',
  'olivewing-butterfly': 'Obrina-de-asa-oliva',
  'bloodbelly-comb-jellyfish': 'Água-viva-de-pente bloodbelly',
  'unfinished-clay-statue': 'Estátua de barro incompleta',
  'stingray-jewel-plate': 'Prato de arraia com joias',
  'cassete-player': 'Toca-fitas',
  'ci-jo': 'Comando em Função',
  seaweed: 'Alga marinha',
  donut: 'Rosquinha',
  'sauteed-chard': 'Acelga salteada',
  'brussel-sprouts-kimchi': 'Kimchi de couve-de-bruxelas',
  'pickled-brussel-sprouts': 'Couve-de-bruxelas em conserva',
  larkspur: 'Esporinha dobrada',
  'lily-flower': 'Lírio',
  'large-goat-milk': 'Leite grande de cabra',
  'large-llama-wool': 'Lã grande de lhama',
  'poplar-tree': 'Álamo',
  'mahogany-tree': 'Mogno',
  'gold-kelp-essence': 'Essência de alga dourada',
  'silver-kelp-essence': 'Essência de alga prateada',
  'large-ostrich-mayonnaise': 'Maionese grande de avestruz',
  'green-lip-mussel': 'Mexilhão de lábios verdes',
  'recipe-donut': 'Rosquinha',
  'recipe-sauteed-chard': 'Acelga Refogada',
  'ocean-scavengables': 'Espólios do Oceano',
  'fresh-water-fish': 'Peixes de Água Doce',
  'salt-water-fish': 'Peixes de Água Salgada',
  'monster-drop': 'Espólios de Monstro',
  'master-slime-offering': 'Oferenda ao Mestre das Gosmas',
  'pandazen-offering': 'Oferenda de Pandazen',
}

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

function preferredHits(term, hits, entries) {
  const namespaces = PREFERRED_NAMESPACES[term.kind]
  if (!namespaces) {
    return hits
  }
  const preferred = hits.filter((entry) => namespaces.includes(entry.ns))
  if (preferred.length > 0) {
    return preferred
  }

  // O inglês do catálogo pode casar só com outro namespace quando a capitalização
  // da wiki difere do inventário. Nesse caso, o texto de DT_InventoryItems prevalece.
  const folded = fold(term.nameEn)
  const foldedPreferred = entries.filter(
    (entry) => namespaces.includes(entry.ns) && fold(entry.en) === folded,
  )
  return foldedPreferred.length > 0 ? foldedPreferred : hits
}

function displayedValues(hits) {
  return hits.map((entry) => (typeof entry.pt === 'string' && entry.pt.trim() !== '' ? entry.pt : entry.en))
}

function resolveHits(term, hits, entries) {
  if (hits.length === 0) {
    return null
  }

  const scoped = preferredHits(term, hits, entries)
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
  return resolveHits(term, hits, entries)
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
    const reviewed = REVIEWED_PTBR[term.id]
    const mapped = reviewed
      ? { namePtBr: reviewed, ptBrStatus: 'confirmed' }
      : mapTermFromGameText(term, entries)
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
