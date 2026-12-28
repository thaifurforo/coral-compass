import type { AppLanguage } from './catalog.ts'

export type GiftScope = 'wiki' | 'save-known'

export const MASTERY_IDS = [
  'farming',
  'ranching',
  'foraging',
  'mining',
  'diving',
  'catching',
  'fishing',
  'combat',
] as const

export type MasteryId = (typeof MASTERY_IDS)[number]

export type MasteryLevel = number | null

export type MasteryLevels = Record<MasteryId, MasteryLevel>

export function emptyMasteryLevels(): MasteryLevels {
  return {
    farming: null,
    ranching: null,
    foraging: null,
    mining: null,
    diving: null,
    catching: null,
    fishing: null,
    combat: null,
  }
}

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
  ownedMachines: string[]
  masteryLevels: MasteryLevels
  museumMarks: Record<string, boolean>
  offeringMarks: Record<string, boolean>
  preferences: Record<string, 'sell' | 'keep'>
  /** wiki: todos os presentes publicados; save-known: só fatos já conhecidos do save. */
  giftScope: GiftScope
  /** Chaves `npcId:itemId:grade` conhecidas do save; nesta release permanece vazio sem leitura. */
  knownGiftFacts: string[]
}

export type PersonalStorage = {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
}

export type PersonalExportFile = {
  fileName: string
  mimeType: 'application/json'
  contents: string
}

export type PersonalStateErrorCode =
  | 'quota-exceeded'
  | 'unavailable'
  | 'invalid-document'
  | 'invalid-file'

export type PersonalStateError = {
  code: PersonalStateErrorCode
  message: string
}

export type PersonalStateReadResult =
  | { ok: true; document: PlayerState | null }
  | { ok: false; error: PersonalStateError }

export type PersonalStateWriteResult =
  | { ok: true }
  | { ok: false; error: PersonalStateError }

export type PersonalStateRepository = {
  read: () => PersonalStateReadResult
  write: (state: PlayerState) => PersonalStateWriteResult
}
