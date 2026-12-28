import type {
  AppLanguage,
  CatalogDocument,
  CatalogItem,
  DisplayName,
  GameTerm,
  PlantingFact,
} from '../types/catalog.ts'
import type { CalendarSeasonId, PlantingList, PlantingRow, SellPriceFact } from '../types/calendar.ts'
import type { PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'
import {
  CALENDAR_SEASONS,
  hasValidCalendar,
  normalizeSeason,
  normalizeTownRank,
  resolveSeasonName,
  resolveTownRankName,
  townRankIndex,
} from './calendar.ts'

const LAST_SEASON_DAY = 28

const kindLabels = {
  'pt-BR': {
    land: 'Cultura de terra',
    'fruit-plant': 'Planta frutífera',
    'fruit-tree': 'Árvore frutífera',
    ocean: 'Cultura oceânica',
  },
  en: {
    land: 'Land crop',
    'fruit-plant': 'Fruit plant',
    'fruit-tree': 'Fruit tree',
    ocean: 'Ocean crop',
  },
} as const

const copy = {
  'pt-BR': {
    missingGrowth: 'Dias até a primeira colheita: não informado na fonte.',
    missingFact: 'não informado na fonte',
    locked: 'Semente ainda bloqueada pelo Town Rank.',
    viableHarvest: (day: number, growth: number, harvest: number) =>
      `Plantio no dia ${day} com ${growth} dias colhe no dia ${harvest}, dentro do dia 28.`,
    unviableHarvest: (day: number, growth: number, harvest: number) =>
      `Plantio no dia ${day} com ${growth} dias colhe no dia ${harvest}, passa do dia 28.`,
    wrongSeason: (seasons: string) => `Esta cultura só cresce em ${seasons}.`,
    greenhouse:
      'Com a estufa liberada, a cultura de terra não é tratada como morta na virada da estação.',
    twoSeason: 'Cultura de duas estações continua viável na segunda estação.',
    fruitPlantWindow: 'A planta frutífera morre quando a janela das duas estações acaba, salvo na estufa.',
    fruitTree:
      'Árvore frutífera leva 28 dias para amadurecer, não morre fora de estação e só frutifica na estação dela.',
    fruitTreeOffSeason: 'Fora da estação dela, a árvore não frutifica.',
    ocean: 'Cultura oceânica não depende da estação e só pode ser plantada na fazenda submarina.',
    noRegrow: 'Não rebrota.',
    regrow: (interval: number | null) =>
      interval == null ? 'Rebrota.' : `Rebrota a cada ${interval} dias.`,
    growth: (days: number) => `${days} dias até a primeira colheita.`,
    seasons: (labels: string) => `Estações: ${labels}.`,
    price: (quality: string, amount: number | null) =>
      amount == null ? `${quality}: não informado na fonte.` : `${quality}: ${amount}.`,
  },
  en: {
    missingGrowth: 'Days until first harvest: not informed in the source.',
    missingFact: 'not informed in the source',
    locked: 'Seed still locked by Town Rank.',
    viableHarvest: (day: number, growth: number, harvest: number) =>
      `Planting on day ${day} with ${growth} days harvests on day ${harvest}, within day 28.`,
    unviableHarvest: (day: number, growth: number, harvest: number) =>
      `Planting on day ${day} with ${growth} days harvests on day ${harvest}, past day 28.`,
    wrongSeason: (seasons: string) => `This crop only grows in ${seasons}.`,
    greenhouse: 'With the greenhouse unlocked, a land crop is not treated as dead at the season turn.',
    twoSeason: 'A two-season crop stays viable in the second season.',
    fruitPlantWindow: 'A fruit plant dies when its two-season window ends, except in the greenhouse.',
    fruitTree:
      'A fruit tree takes 28 days to mature, does not die off-season and only fruits in its season.',
    fruitTreeOffSeason: 'Outside its season, the tree does not fruit.',
    ocean: 'An ocean crop does not depend on the season and can only be planted on the ocean farm.',
    noRegrow: 'Does not regrow.',
    regrow: (interval: number | null) => (interval == null ? 'Regrows.' : `Regrows every ${interval} days.`),
    growth: (days: number) => `${days} days until first harvest.`,
    seasons: (labels: string) => `Seasons: ${labels}.`,
    price: (quality: string, amount: number | null) =>
      amount == null ? `${quality}: not informed in the source.` : `${quality}: ${amount}.`,
  },
} as const

function parseSeasons(value: string | null): CalendarSeasonId[] {
  if (!value) {
    return []
  }
  return value
    .split(',')
    .map((entry) => normalizeSeason(entry))
    .filter((entry): entry is CalendarSeasonId => entry != null)
}

function seasonOrder(season: string): number {
  return CALENDAR_SEASONS.findIndex((entry) => entry === season)
}

function orderedSeasons(seasons: string[]): string[] {
  return [...seasons].sort((left, right) => seasonOrder(left) - seasonOrder(right))
}

function findItem(catalog: CatalogDocument, itemId: string): CatalogItem | undefined {
  return catalog.items.find((item) => item.id === itemId)
}

function findTerm(catalog: CatalogDocument, termId: string): GameTerm | undefined {
  return catalog.terms.find((term) => term.id === termId)
}

function fallbackName(text: string, language: AppLanguage): DisplayName {
  return { text, language, ptBrConfirmed: false, ptBrResolved: false }
}

function pricesFor(catalog: CatalogDocument, item: CatalogItem | undefined): SellPriceFact[] {
  if (!item) {
    return []
  }
  const qualities = item.hasQuality ? ['basic', 'bronze', 'silver', 'gold', 'osmium'] : ['single']
  return qualities.map((quality) => {
    const price = catalog.itemPrices.find((entry) => entry.itemId === item.id && entry.quality === quality)
    if (!price) {
      return { quality, amount: null, amountStatus: 'missing' }
    }
    return { quality, amount: price.amount, amountStatus: price.amountStatus }
  })
}

function qualityLabel(catalog: CatalogDocument, quality: string, language: AppLanguage): string {
  const term = catalog.terms.find((entry) => entry.kind === 'quality' && entry.id === `quality-${quality}`)
  if (term) {
    return resolveDisplayName(term, language).text
  }
  if (quality === 'basic') {
    return 'Basic'
  }
  return quality
}

function seedLocked(playerRank: string | null, required: string | null): boolean {
  if (!required) {
    return false
  }
  const needed = normalizeTownRank(required)
  const current = normalizeTownRank(playerRank)
  if (!needed) {
    return false
  }
  if (!current) {
    return true
  }
  const neededIndex = townRankIndex(needed)
  const currentIndex = townRankIndex(current)
  if (neededIndex === -1 || currentIndex === -1) {
    return current !== needed
  }
  return currentIndex < neededIndex
}

type Verdict = { viable: boolean; reason: string }

function evaluatePlanting(
  fact: PlantingFact,
  state: PlayerState,
  seasons: string[],
  language: AppLanguage,
  seasonText: string,
): Verdict {
  const text = copy[language]
  const day = state.day ?? 0
  const cropKind = String(fact.cropKind)

  if (cropKind === 'ocean') {
    return { viable: true, reason: text.ocean }
  }

  if (cropKind === 'fruit-tree') {
    const current = normalizeSeason(state.season)
    const fruitsNow = current != null && seasons.includes(current)
    const growth = fact.growthDays ?? 28
    const harvest = day + growth
    const extra = fruitsNow ? '' : ` ${text.fruitTreeOffSeason}`
    return {
      viable: true,
      reason: `${text.fruitTree} ${text.viableHarvest(day, growth, harvest)}${extra}`,
    }
  }

  const growth = fact.growthDays
  if (growth == null) {
    return { viable: false, reason: text.missingGrowth }
  }

  const harvest = day + growth
  const current = normalizeSeason(state.season)
  const inSeason = current != null && seasons.includes(current)
  const ordered = orderedSeasons(seasons)
  const lastSeason = ordered[ordered.length - 1]
  const twoSeason = ordered.length >= 2

  if (state.greenhouseUnlocked && (cropKind === 'land' || cropKind === 'fruit-plant')) {
    return {
      viable: true,
      reason: `${text.greenhouse} ${text.viableHarvest(day, growth, harvest)}`,
    }
  }

  if (!inSeason) {
    return { viable: false, reason: text.wrongSeason(seasonText) }
  }

  if (twoSeason && current !== lastSeason) {
    const extra = cropKind === 'fruit-plant' ? ` ${text.fruitPlantWindow}` : ''
    return {
      viable: true,
      reason: `${text.twoSeason} ${text.viableHarvest(day, growth, harvest)}${extra}`,
    }
  }

  if (harvest <= LAST_SEASON_DAY) {
    const extra = cropKind === 'fruit-plant' ? ` ${text.fruitPlantWindow}` : ''
    return { viable: true, reason: `${text.viableHarvest(day, growth, harvest)}${extra}` }
  }

  return { viable: false, reason: text.unviableHarvest(day, growth, harvest) }
}

function factsFor(row: PlantingRow, language: AppLanguage, catalog: CatalogDocument): string[] {
  const text = copy[language]
  const facts = [
    row.cropKindLabel,
    row.growthDays == null ? text.missingGrowth : text.growth(row.growthDays),
    row.regrows ? text.regrow(row.regrowIntervalDays) : text.noRegrow,
    text.seasons(row.seasonLabels.map((label) => label.text).join(', ') || text.missingFact),
    ...row.prices.map((price) => text.price(qualityLabel(catalog, price.quality, language), price.amount)),
  ]
  if (row.seedLockedLabel) {
    facts.push(row.seedLockedLabel)
  }
  return facts
}

function toRow(
  catalog: CatalogDocument,
  fact: PlantingFact,
  state: PlayerState,
  language: AppLanguage,
): { row: PlantingRow; viable: boolean } {
  const item = findItem(catalog, fact.itemId)
  const term = item ? findTerm(catalog, item.termId) : findTerm(catalog, fact.itemId)
  const displayName = term ? resolveDisplayName(term, language) : fallbackName(fact.itemId, language)
  const seasons = parseSeasons(fact.seasons)
  const seasonLabels = seasons.map((season) => resolveSeasonName(catalog, season, language))
  const seasonText = seasonLabels.map((label) => label.text).join(', ')
  const cropKind = String(fact.cropKind)
  const cropKindLabel =
    cropKind in kindLabels[language]
      ? kindLabels[language][cropKind as keyof (typeof kindLabels)['pt-BR']]
      : cropKind
  const verdict = evaluatePlanting(fact, state, seasons, language, seasonText)
  const locked = seedLocked(state.townRank, fact.townRankRequired)
  const rankRequired = normalizeTownRank(fact.townRankRequired)
  const row: PlantingRow = {
    itemId: fact.itemId,
    displayName,
    icon: resolveGameIcon(term?.id ?? fact.itemId, catalog.icons),
    cropKind,
    cropKindLabel,
    growthDays: fact.growthDays,
    harvestDay: fact.growthDays == null || state.day == null ? null : state.day + fact.growthDays,
    regrows: fact.regrows,
    regrowIntervalDays: fact.regrowIntervalDays,
    seasons,
    seasonLabels,
    townRankRequired: rankRequired,
    townRankLabel: rankRequired ? resolveTownRankName(catalog, rankRequired, language) : null,
    seedLocked: locked,
    seedLockedLabel: locked ? copy[language].locked : null,
    prices: pricesFor(catalog, item),
    reason: verdict.reason,
    facts: [],
  }
  row.facts = factsFor(row, language, catalog)
  return { row, viable: verdict.viable }
}

export function listPlantings(
  catalog: CatalogDocument,
  state: PlayerState,
  language: AppLanguage,
): PlantingList {
  if (!hasValidCalendar(state, catalog)) {
    return { needsDate: true, viable: [], unviable: [] }
  }

  const viable: PlantingRow[] = []
  const unviable: PlantingRow[] = []

  for (const fact of catalog.plantingFacts) {
    if (fact.cropKind === 'ocean' && !state.oceanFarmUnlocked) {
      continue
    }
    const listed = toRow(catalog, fact, state, language)
    if (listed.viable) {
      viable.push(listed.row)
    } else {
      unviable.push(listed.row)
    }
  }

  return { needsDate: false, viable, unviable }
}
