import type {
  AppLanguage,
  CatalogDocument,
  CatalogItem,
  DisplayName,
  GameTerm,
  PlantingFact,
} from '../types/catalog.ts'
import type {
  CalendarSeasonId,
  PlantingHarvest,
  PlantingList,
  PlantingRow,
  SellPriceFact,
} from '../types/calendar.ts'
import type { PlayerState } from '../types/player-state.ts'
import { resolveDisplayName } from './display-name.ts'
import { resolveGameIcon } from './game-icon.ts'
import {
  CALENDAR_SEASONS,
  DAYS_PER_SEASON,
  DAYS_PER_YEAR,
  hasValidCalendar,
  normalizeSeason,
  normalizeTownRank,
  resolveSeasonName,
  resolveTownRankName,
  townRankIndex,
} from './calendar.ts'

type SeasonRef = {
  season: CalendarSeasonId
  name: string
}

type HarvestText = {
  verb: string
  sow: SeasonRef
  sowDay: number
  growth: number
  harvest: SeasonRef
  harvestDay: number
  years: number
}

const ptSeasonPreposition: Record<CalendarSeasonId, string> = {
  spring: 'na',
  summer: 'no',
  fall: 'no',
  winter: 'no',
}

function ptSeason(ref: SeasonRef): string {
  return `${ptSeasonPreposition[ref.season]} ${ref.name}`
}

function countPt(days: number): string {
  return days === 1 ? '1 dia' : `${days} dias`
}

function countEn(days: number): string {
  return days === 1 ? '1 day' : `${days} days`
}

function joinList(items: string[], conjunction: string): string {
  if (items.length <= 1) {
    return items.join('')
  }
  return `${items.slice(0, -1).join(', ')} ${conjunction} ${items[items.length - 1]}`
}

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
    missingRegrow: 'Rebrota: não informado na fonte.',
    locked: 'Semente ainda bloqueada pela Classificação da Cidade.',
    harvestVerb: 'colhe',
    matureVerb: 'amadurece',
    harvest: ({ verb, sow, sowDay, growth, harvest, harvestDay, years }: HarvestText) =>
      `Plantio ${ptSeason(sow)}, dia ${sowDay}, com ${countPt(growth)}: ${verb} ${ptSeason(harvest)}, dia ${harvestDay}${years > 0 ? ', no ano seguinte' : ''}.`,
    dieBeforeHarvest: 'A planta morre antes da colheita.',
    wrongSeason: (seasons: SeasonRef[]) => `Esta cultura só cresce ${joinList(seasons.map(ptSeason), 'e')}.`,
    greenhouse:
      'Com a estufa liberada, a cultura de terra não é tratada como morta na virada da estação.',
    twoSeason: 'Cultura de duas estações: a colheita cabe nas duas estações.',
    fruitPlantWindow: 'A planta frutífera morre quando a janela das duas estações acaba, salvo na estufa.',
    fruitTree: (growth: number) =>
      `Árvore frutífera leva ${countPt(growth)} para amadurecer, não morre fora de estação e só frutifica na estação dela.`,
    fruitTreeOffSeason: 'Fora da estação dela, a árvore não frutifica.',
    ocean: 'Cultura oceânica não depende da estação e só pode ser plantada na fazenda subaquática.',
    noRegrow: 'Não rebrota.',
    regrow: (interval: number | null) =>
      interval == null ? 'Rebrota.' : interval === 1 ? 'Rebrota a cada dia.' : `Rebrota a cada ${interval} dias.`,
    growth: (days: number) => `${countPt(days)} até a primeira colheita.`,
    seasons: (labels: string) => `Estações: ${labels}.`,
    price: (quality: string, amount: number | null) =>
      amount == null ? `${quality}: não informado na fonte.` : `${quality}: ${amount}.`,
  },
  en: {
    missingGrowth: 'Days until first harvest: not informed in the source.',
    missingFact: 'not informed in the source',
    missingRegrow: 'Regrowth: not informed in the source.',
    locked: 'Seed still locked by Town Rank.',
    harvestVerb: 'harvests',
    matureVerb: 'matures',
    harvest: ({ verb, sow, sowDay, growth, harvest, harvestDay, years }: HarvestText) =>
      `Planting in ${sow.name}, day ${sowDay}, with ${countEn(growth)}: ${verb} in ${harvest.name}, day ${harvestDay}${years > 0 ? ', in the following year' : ''}.`,
    dieBeforeHarvest: 'The plant dies before harvest.',
    wrongSeason: (seasons: SeasonRef[]) => `This crop only grows in ${joinList(seasons.map((ref) => ref.name), 'and')}.`,
    greenhouse: 'With the greenhouse unlocked, a land crop is not treated as dead at the season turn.',
    twoSeason: 'Two-season crop: the harvest fits within both seasons.',
    fruitPlantWindow: 'A fruit plant dies when its two-season window ends, except in the greenhouse.',
    fruitTree: (growth: number) =>
      `A fruit tree takes ${countEn(growth)} to mature, does not die off-season and only fruits in its season.`,
    fruitTreeOffSeason: 'Outside its season, the tree does not fruit.',
    ocean: 'An ocean crop does not depend on the season and can only be planted on the ocean farm.',
    noRegrow: 'Does not regrow.',
    regrow: (interval: number | null) =>
      interval == null ? 'Regrows.' : interval === 1 ? 'Regrows every day.' : `Regrows every ${interval} days.`,
    growth: (days: number) => `${countEn(days)} until first harvest.`,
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

function seasonIndex(season: CalendarSeasonId): number {
  return CALENDAR_SEASONS.indexOf(season)
}

function previousSeasonIndex(index: number): number {
  return (index + CALENDAR_SEASONS.length - 1) % CALENDAR_SEASONS.length
}

function windowOffset(season: CalendarSeasonId, day: number, seasons: CalendarSeasonId[]): number {
  const indexes = seasons.map(seasonIndex)
  const start = indexes.find((index) => !indexes.includes(previousSeasonIndex(index))) ?? 0
  const fromStart = (seasonIndex(season) - start + CALENDAR_SEASONS.length) % CALENDAR_SEASONS.length
  return DAYS_PER_SEASON * fromStart + day
}

function harvestOf(season: CalendarSeasonId, day: number, growthDays: number): PlantingHarvest {
  const offset = DAYS_PER_SEASON * seasonIndex(season) + day + growthDays - 1
  return {
    season: CALENDAR_SEASONS[Math.floor(offset / DAYS_PER_SEASON) % CALENDAR_SEASONS.length],
    day: (offset % DAYS_PER_SEASON) + 1,
    years: Math.floor(offset / DAYS_PER_YEAR),
  }
}

function plantingHarvest(
  state: PlayerState,
  cropKind: string,
  seasons: CalendarSeasonId[],
  growthDays: number | null,
): PlantingHarvest | null {
  const season = normalizeSeason(state.season)
  if (season == null || state.day == null || growthDays == null) {
    return null
  }
  const landOrPlant = cropKind === 'land' || cropKind === 'fruit-plant'
  if (landOrPlant && !state.greenhouseUnlocked && !seasons.includes(season)) {
    return null
  }
  return harvestOf(season, state.day, growthDays)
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
  seasons: CalendarSeasonId[],
  language: AppLanguage,
  seasonName: (season: CalendarSeasonId) => string,
): Verdict {
  const text = copy[language]
  const day = state.day ?? 0
  const cropKind = String(fact.cropKind)

  const growth = fact.growthDays
  if (growth == null) {
    if (cropKind === 'ocean') {
      return { viable: true, reason: `${text.ocean} ${text.missingGrowth}` }
    }
    return { viable: false, reason: text.missingGrowth }
  }

  const seasonRefs = [...seasons]
    .sort((left, right) => seasonIndex(left) - seasonIndex(right))
    .map((season) => ({ season, name: seasonName(season) }))
  const current = normalizeSeason(state.season)
  if (current == null) {
    return { viable: false, reason: text.wrongSeason(seasonRefs) }
  }

  const harvest = harvestOf(current, day, growth)
  const harvestLine = text.harvest({
    verb: cropKind === 'fruit-tree' ? text.matureVerb : text.harvestVerb,
    sow: { season: current, name: seasonName(current) },
    sowDay: day,
    growth,
    harvest: { season: harvest.season, name: seasonName(harvest.season) },
    harvestDay: harvest.day,
    years: harvest.years,
  })
  const inSeason = seasons.includes(current)

  if (cropKind === 'ocean') {
    return { viable: true, reason: `${text.ocean} ${harvestLine}` }
  }

  if (cropKind === 'fruit-tree') {
    const extra = seasons.includes(harvest.season) ? '' : ` ${text.fruitTreeOffSeason}`
    return { viable: true, reason: `${text.fruitTree(growth)} ${harvestLine}${extra}` }
  }

  if (state.greenhouseUnlocked && (cropKind === 'land' || cropKind === 'fruit-plant')) {
    return { viable: true, reason: `${text.greenhouse} ${harvestLine}` }
  }

  if (!inSeason) {
    return { viable: false, reason: text.wrongSeason(seasonRefs) }
  }

  const offset = windowOffset(current, day, seasons)
  if (offset + growth > DAYS_PER_SEASON * seasons.length) {
    return { viable: false, reason: `${harvestLine} ${text.dieBeforeHarvest}` }
  }

  const prefix = seasons.length >= 2 && offset <= DAYS_PER_SEASON ? `${text.twoSeason} ` : ''
  const extra = cropKind === 'fruit-plant' ? ` ${text.fruitPlantWindow}` : ''
  return { viable: true, reason: `${prefix}${harvestLine}${extra}` }
}

function factsFor(row: PlantingRow, language: AppLanguage, catalog: CatalogDocument): string[] {
  const text = copy[language]
  const facts = [
    row.cropKindLabel,
    row.growthDays == null ? text.missingGrowth : text.growth(row.growthDays),
    row.regrows == null ? text.missingRegrow : row.regrows ? text.regrow(row.regrowIntervalDays) : text.noRegrow,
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
  const seasonName = (season: CalendarSeasonId) => resolveSeasonName(catalog, season, language).text
  const cropKind = String(fact.cropKind)
  const cropKindLabel =
    cropKind in kindLabels[language]
      ? kindLabels[language][cropKind as keyof (typeof kindLabels)['pt-BR']]
      : cropKind
  const verdict = evaluatePlanting(fact, state, seasons, language, seasonName)
  const locked = seedLocked(state.townRank, fact.townRankRequired)
  const rankRequired = normalizeTownRank(fact.townRankRequired)
  const row: PlantingRow = {
    itemId: fact.itemId,
    displayName,
    icon: resolveGameIcon(term?.id ?? fact.itemId, catalog.icons),
    cropKind,
    cropKindLabel,
    growthDays: fact.growthDays,
    harvest: plantingHarvest(state, cropKind, seasons, fact.growthDays),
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
