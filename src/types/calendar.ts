import type { AppLanguage, DisplayName, ResolvedGameIcon } from './catalog.ts'

export type CalendarSeasonId = 'spring' | 'summer' | 'fall' | 'winter'

export type CalendarInput = {
  day: unknown
  season: unknown
  year: unknown
  townRank: unknown
  greenhouseUnlocked: unknown
  oceanFarmUnlocked: unknown
}

export type CalendarFields = {
  day: number
  season: CalendarSeasonId
  year: number
  townRank: string
  greenhouseUnlocked: boolean
  oceanFarmUnlocked: boolean
}

export type CalendarValidationError = {
  field: 'day' | 'season' | 'year' | 'townRank' | 'greenhouseUnlocked' | 'oceanFarmUnlocked'
  message: string
}

export type SellPriceFact = {
  quality: string
  amount: number | null
  amountStatus: string
}

export type PlantingHarvest = {
  season: CalendarSeasonId
  day: number
  years: number
}

export type PlantingRow = {
  itemId: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  cropKind: string
  cropKindLabel: string
  growthDays: number | null
  harvest: PlantingHarvest | null
  regrows: boolean | null
  regrowIntervalDays: number | null
  seasons: string[]
  seasonLabels: DisplayName[]
  townRankRequired: string | null
  townRankLabel: DisplayName | null
  seedLocked: boolean
  seedLockedLabel: string | null
  prices: SellPriceFact[]
  reason: string
  facts: string[]
}

export type PlantingList = {
  needsDate: boolean
  viable: PlantingRow[]
  unviable: PlantingRow[]
}

export type CalendarOption = {
  id: string
  displayName: DisplayName
}

export type CalendarFormView = {
  day: number | null
  season: string | null
  year: number | null
  townRank: string | null
  greenhouseUnlocked: boolean
  oceanFarmUnlocked: boolean
  seasons: CalendarOption[]
  townRanks: CalendarOption[]
  dateReady: boolean
  seasonSummary: string | null
}

export type CalendarLanguage = AppLanguage
