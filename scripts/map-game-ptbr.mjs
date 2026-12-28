import { hasNpcTitle, ptBrIssue } from './validate-seed.mjs'

// Contextos em ordem de preferência. Texto de outro contexto não nomeia o termo.
const CONTEXTS = {
  item: [isInventoryName],
  utensil: [isInventoryName, inNamespace('CookingUtensils')],
  machine: [isInventoryName, inNamespace('CookingUtensils')],
  recipe: [isRecipeName, isInventoryName],
  quality: [inNamespace('SculptureQuality')],
  'item-type': [inNamespace('ItemCategory')],
  npc: [inNamespace('NPCName')],
  'gift-grade': [inNamespace('DT_GiftReaction')],
  season: [inNamespace('ST_Time')],
  'town-rank': [inNamespace('TownRank')],
  'ingredient-group': [isGroupName],
  altar: [isAltarName],
  offering: [inNamespace('Offering')],
}

// Nomes de item revisados cujo texto o jogo não traz em DT_InventoryItems.
const REVIEWED_OUTSIDE_INVENTORY = { murex: 'Múrex' }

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

function inNamespace(ns) {
  return (entry) => entry.ns === ns
}

function hasNameKey({ key, en }) {
  const compact = (value) => fold(value).replace(/[^a-z0-9]/g, '')
  return /_name$/i.test(key) || compact(key) === compact(en)
}

function isInventoryName(entry) {
  return entry.ns === 'DT_InventoryItems' && hasNameKey(entry)
}

function isRecipeName(entry) {
  return entry.ns === 'DT_CookingRecipes' && hasNameKey(entry)
}

function isGroupName({ ns, en, pt }) {
  return ns === '' && /^any\s/i.test(en.trim()) && (!hasText(pt) || /^(?:qualquer|quaisquer|any)\s/i.test(pt.trim()))
}

function isAltarName({ ns, en }) {
  return ns === '' && /\saltar$/i.test(en.trim())
}

function hasText(value) {
  return typeof value === 'string' && value.trim() !== ''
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

function referenceOf(entry) {
  return JSON.stringify([entry.ns, entry.key])
}

function indexEntries(entries) {
  const byReference = new Map()
  const byName = new Map()
  for (const { ns, key, en, pt } of entries) {
    if (typeof ns !== 'string' || !hasText(key) || !hasText(en)) {
      continue
    }
    const entry = { ns, key, en, pt: hasText(pt) ? pt : null }
    const reference = referenceOf(entry)
    const versions = byReference.get(reference) ?? []
    if (versions.some((version) => version.en === entry.en && version.pt === entry.pt)) {
      continue
    }
    versions.push(entry)
    byReference.set(reference, versions)
    const name = fold(en)
    const sameName = byName.get(name) ?? []
    sameName.push(entry)
    byName.set(name, sameName)
  }
  return { byReference, byName }
}

function versionsOf(index, entry) {
  return index.byReference.get(referenceOf(entry))
}

function hitsForTerm(term, index) {
  const name = fold(term.nameEn)
  const names = term.kind === 'altar' && !name.endsWith('altar') ? [name, `${name} altar`] : [name]
  const sameName = names.flatMap((entry) => index.byName.get(entry) ?? [])
  for (const matches of CONTEXTS[term.kind] ?? []) {
    const hits = sameName.filter(matches)
    if (hits.length > 0) {
      return { hits, sameName }
    }
  }
  const reviewed = term.kind === 'item' ? REVIEWED_OUTSIDE_INVENTORY[name] : undefined
  return { hits: reviewed ? sameName.filter((entry) => entry.pt?.trim() === reviewed) : [], sameName }
}

function resolveTerm(term, index) {
  const { hits, sameName } = hitsForTerm(term, index)
  const occurrences = hits.length > 0 ? hits : sameName
  if (term.kind === 'npc' && hasNpcTitle(term.nameEn)) {
    return { reason: 'titulo', occurrences }
  }
  if (hits.length === 0) {
    return { reason: sameName.length > 0 ? 'outro-contexto' : 'sem-ocorrencia', occurrences }
  }
  if (hits.some((entry) => versionsOf(index, entry).length > 1)) {
    return {
      reason: 'conflito-de-captura',
      occurrences: [...new Set(hits.flatMap((entry) => versionsOf(index, entry)))],
    }
  }
  const values = uniqueNormalized(hits.filter((entry) => entry.pt).map((entry) => entry.pt))
  if (values.length === 0) {
    return { reason: 'campo-vazio', occurrences }
  }
  if (values.length > 1) {
    return { reason: 'ambiguo', occurrences }
  }
  return {
    mapped: {
      namePtBr: values[0],
      ptBrStatus: values[0] === term.nameEn ? 'game-shows-english' : 'confirmed',
    },
    occurrences,
  }
}

// O retorno descreve o texto do arquivo de localização, que não prova exibição no jogo.
export function mapTermFromGameText(term, entries) {
  return resolveTerm(term, indexEntries(entries)).mapped ?? null
}

// A assinatura atende às ingestões. A captura não promove termo pendente: as sugestões
// saem em collectGamePtBrReview. Só volta a pendente o estado que descumpre o contrato.
export function applyGamePtBr(catalog, entries, capturedAt) {
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const reverted = new Set()
  const terms = catalog.terms.map((term) => {
    if (!ptBrIssue(term, sources)) {
      return term
    }
    reverted.add(term.id)
    const pending = { ...term, namePtBr: null, ptBrStatus: 'unconfirmed' }
    delete pending.ptBrSourceId
    delete pending.ptBrReference
    return pending
  })
  return {
    ...catalog,
    terms,
    fieldTraces: (catalog.fieldTraces ?? []).filter(
      (trace) => !(trace.entityKind === 'term' && trace.fieldName === 'namePtBr' && reverted.has(trace.entityId)),
    ),
  }
}

export function collectGamePtBrReview(catalog, entries) {
  const index = indexEntries(entries)
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const titledNames = new Set(
    catalog.terms
      .filter((term) => term.kind === 'npc' && hasNpcTitle(term.nameEn))
      .map((term) => fold(term.nameEn.trim().replace(/^\S+\s*/, ''))),
  )
  const candidates = []
  const review = []

  for (const term of catalog.terms) {
    const invalid = ptBrIssue(term, sources)
    if (term.ptBrStatus !== 'unconfirmed' && !invalid) {
      continue
    }
    const { mapped, reason, occurrences } = resolveTerm(term, index)
    const row = { termId: term.id, kind: term.kind, nameEn: term.nameEn, occurrences }
    if (REVIEWED_PTBR[term.id]) {
      row.reviewedPtBr = REVIEWED_PTBR[term.id]
    }
    if (invalid) {
      const { namePtBr, ptBrStatus, ptBrSourceId, ptBrReference } = term
      review.push({ ...row, reason: 'evidencia-insuficiente', published: { namePtBr, ptBrStatus, ptBrSourceId, ptBrReference } })
    } else if (term.kind === 'npc' && titledNames.has(fold(term.nameEn))) {
      review.push({ ...row, reason: 'apelido' })
    } else if (term.kind === 'npc' && (reason === 'campo-vazio' || mapped?.ptBrStatus === 'game-shows-english')) {
      candidates.push({ ...row, suggestion: { namePtBr: term.nameEn, ptBrStatus: 'preserved-name' } })
    } else if (mapped) {
      candidates.push({ ...row, suggestion: mapped })
    } else {
      review.push({ ...row, reason })
    }
  }

  const captureConflicts = [...index.byReference.values()]
    .filter((versions) => versions.length > 1)
    .map((versions) => ({
      ns: versions[0].ns,
      key: versions[0].key,
      versions: versions.map(({ en, pt }) => ({ en, pt })),
    }))
  return { candidates, review, captureConflicts }
}

// Ingestões que recriam termos usam esta função para manter a decisão de idioma já publicada.
export function restorePublishedPtBr(catalog, published) {
  const previous = new Map(published.terms.map((term) => [term.id, term]))
  const restored = new Set()
  const terms = catalog.terms.map((term) => {
    const before = previous.get(term.id)
    if (!before || before === term || before.kind !== term.kind || before.nameEn !== term.nameEn) {
      return term
    }
    restored.add(term.id)
    return before
  })
  const isNameTrace = (trace) => trace.entityKind === 'term' && trace.fieldName === 'namePtBr' && restored.has(trace.entityId)
  return {
    ...catalog,
    terms,
    fieldTraces: [
      ...catalog.fieldTraces.filter((trace) => !isNameTrace(trace)),
      ...(published.fieldTraces ?? []).filter(isNameTrace),
    ],
  }
}

export function summarizePtBr(terms) {
  const count = (status) => terms.filter((term) => term.ptBrStatus === status).length
  return {
    confirmed: count('confirmed'),
    gameShowsEnglish: count('game-shows-english'),
    editorialApproved: count('editorial-approved'),
    preservedName: count('preserved-name'),
    unconfirmed: count('unconfirmed'),
  }
}
