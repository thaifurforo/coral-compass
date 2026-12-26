import type { AppLanguage } from './catalog.ts'

export type PlayerState = {
  schemaVersion: number
  language: AppLanguage
  day: number | null
  season: string | null
  year: number | null
  townRank: string | null
  greenhouseUnlocked: boolean
  oceanFarmUnlocked: boolean
  inventory: Record<string, number>
  ownedUtensils: string[]
  museumMarks: Record<string, boolean>
  offeringMarks: Record<string, boolean>
  preferences: Record<string, 'sell' | 'keep'>
}
