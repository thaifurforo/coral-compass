import {
  PERSONAL_SCHEMA_VERSION,
  PERSONAL_SCHEMA_VERSION_1,
  PERSONAL_STORAGE_KEY,
} from '../config/app.ts'
import { DEFAULT_GIFT_SCOPE } from '../config/gift.ts'
import type { AppLanguage } from '../types/catalog.ts'
import type { GiftScope } from '../types/player-state.ts'
import {
  emptyMasteryLevels,
  MASTERY_IDS,
  type MasteryId,
  type MasteryLevels,
  type PersonalStateError,
  type PersonalStateRepository,
  type PersonalStorage,
  type PlayerState,
} from '../types/player-state.ts'

const QUOTA_MESSAGE =
  'Não foi possível gravar o estado pessoal porque o armazenamento do navegador está cheio. O catálogo continua disponível.'

const UNAVAILABLE_MESSAGE =
  'O armazenamento do navegador não está disponível. O catálogo continua disponível.'

const INVALID_MESSAGE =
  'O estado pessoal gravado está inválido. O catálogo continua disponível.'

const GIFT_NPC_ID_ALIASES = new Map([
  ['krakatoa', 'king-krakatoa'],
  ['miranjani', 'princess-miranjani'],
])

const ITEM_ID_ALIASES = new Map([
  ['lily-flower', 'lily'],
  ['brussel-sprout', 'brussel-sprouts'],
])
const MERGED_NPC_IDS = new Set([...GIFT_NPC_ID_ALIASES.keys(), ...GIFT_NPC_ID_ALIASES.values()])
const MERGED_ITEM_IDS = new Set([...ITEM_ID_ALIASES.keys(), ...ITEM_ID_ALIASES.values()])

function persistError(code: PersonalStateError['code'], message: string): PersonalStateError {
  return { code, message }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isAppLanguage(value: unknown): value is AppLanguage {
  return value === 'pt-BR' || value === 'en'
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || (typeof value === 'number' && Number.isFinite(value))
}

function isNullableString(value: unknown): value is string | null {
  return value === null || typeof value === 'string'
}

function readNumberRecord(value: unknown): Record<string, number> | null {
  if (!isRecord(value)) {
    return null
  }

  const result: Record<string, number> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== 'number' || !Number.isInteger(entry) || entry < 0) {
      return null
    }
    result[key] = entry
  }
  return result
}

function readBooleanRecord(value: unknown): Record<string, boolean> | null {
  if (!isRecord(value)) {
    return null
  }

  const result: Record<string, boolean> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (typeof entry !== 'boolean') {
      return null
    }
    result[key] = entry
  }
  return result
}

function readGiftScope(value: unknown): GiftScope {
  return value === 'save-known' ? 'save-known' : DEFAULT_GIFT_SCOPE
}

function readKnownGiftFacts(value: unknown): string[] {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
    return []
  }
  const knownFacts: string[] = []
  const mergedFacts = new Set<string>()
  for (const key of value as string[]) {
    const match = /^([a-z0-9]+(?:-[a-z0-9]+)*):([a-z0-9]+(?:-[a-z0-9]+)*):(love|like|dislike|hate)$/.exec(key)
    if (!match || (!MERGED_NPC_IDS.has(match[1]) && !MERGED_ITEM_IDS.has(match[2]))) {
      knownFacts.push(key)
      continue
    }
    const [, npcId, itemId, grade] = match
    const currentKey = `${GIFT_NPC_ID_ALIASES.get(npcId) ?? npcId}:${ITEM_ID_ALIASES.get(itemId) ?? itemId}:${grade}`
    if (!mergedFacts.has(currentKey)) {
      mergedFacts.add(currentKey)
      knownFacts.push(currentKey)
    }
  }
  return knownFacts
}

function readPreferenceRecord(value: unknown): Record<string, 'sell' | 'keep'> | null {
  if (!isRecord(value)) {
    return null
  }

  const result: Record<string, 'sell' | 'keep'> = {}
  for (const [key, entry] of Object.entries(value)) {
    if (entry !== 'sell' && entry !== 'keep') {
      return null
    }
    result[key] = entry
  }
  return result
}

function readStringList(value: unknown): string[] | null {
  if (!Array.isArray(value) || value.some((entry) => typeof entry !== 'string')) {
    return null
  }
  return [...value]
}

function isMasteryId(value: string): value is MasteryId {
  return (MASTERY_IDS as readonly string[]).includes(value)
}

function readMasteryLevels(value: unknown): MasteryLevels | null {
  if (!isRecord(value)) {
    return null
  }

  const levels = emptyMasteryLevels()
  for (const [key, entry] of Object.entries(value)) {
    if (!isMasteryId(key)) {
      return null
    }
    if (entry === null) {
      levels[key] = null
      continue
    }
    if (typeof entry !== 'number' || !Number.isInteger(entry) || entry < 0 || entry > 10) {
      return null
    }
    levels[key] = entry
  }
  return levels
}

function readSharedPlayerFields(parsed: Record<string, unknown>): Omit<
  PlayerState,
  'schemaVersion' | 'ownedMachines' | 'masteryLevels' | 'giftScope' | 'knownGiftFacts'
> | null {
  if (!isAppLanguage(parsed.language)) {
    return null
  }
  if (!isNullableNumber(parsed.day) || !isNullableString(parsed.season)) {
    return null
  }
  if (!isNullableNumber(parsed.year) || !isNullableString(parsed.townRank)) {
    return null
  }
  if (typeof parsed.greenhouseUnlocked !== 'boolean' || typeof parsed.oceanFarmUnlocked !== 'boolean') {
    return null
  }

  const inventory = readNumberRecord(parsed.inventory)
  const ownedUtensils = readStringList(parsed.ownedUtensils)
  const museumMarks = readBooleanRecord(parsed.museumMarks)
  const offeringMarks = readBooleanRecord(parsed.offeringMarks)
  const preferences = readPreferenceRecord(parsed.preferences)

  if (!inventory || !ownedUtensils || !museumMarks || !offeringMarks || !preferences) {
    return null
  }

  for (const [oldId, currentId] of ITEM_ID_ALIASES) {
    if (Object.hasOwn(inventory, oldId)) {
      const quantity = (inventory[currentId] ?? 0) + inventory[oldId]
      if (!Number.isInteger(quantity)) {
        return null
      }
      inventory[currentId] = quantity
      delete inventory[oldId]
    }
    if (Object.hasOwn(museumMarks, oldId)) {
      museumMarks[currentId] = museumMarks[currentId] === true || museumMarks[oldId]
      delete museumMarks[oldId]
    }
    if (Object.hasOwn(preferences, oldId)) {
      preferences[currentId] ??= preferences[oldId]
      delete preferences[oldId]
    }
  }

  return {
    language: parsed.language,
    day: parsed.day,
    season: parsed.season,
    year: parsed.year,
    townRank: parsed.townRank,
    greenhouseUnlocked: parsed.greenhouseUnlocked,
    oceanFarmUnlocked: parsed.oceanFarmUnlocked,
    inventory,
    ownedUtensils,
    museumMarks,
    offeringMarks,
    preferences,
  }
}

export function parsePlayerStateDocument(raw: string): PlayerState | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }

  if (!isRecord(parsed)) {
    return null
  }

  const shared = readSharedPlayerFields(parsed)
  if (!shared) {
    return null
  }

  const giftScope = readGiftScope(parsed.giftScope)
  const knownGiftFacts = readKnownGiftFacts(parsed.knownGiftFacts)

  if (parsed.schemaVersion === PERSONAL_SCHEMA_VERSION_1) {
    return {
      schemaVersion: PERSONAL_SCHEMA_VERSION,
      ...shared,
      ownedMachines: [],
      masteryLevels: emptyMasteryLevels(),
      giftScope,
      knownGiftFacts,
    }
  }

  if (parsed.schemaVersion !== PERSONAL_SCHEMA_VERSION) {
    return null
  }

  const ownedMachines = readStringList(parsed.ownedMachines)
  const masteryLevels = readMasteryLevels(parsed.masteryLevels)
  if (!ownedMachines || !masteryLevels) {
    return null
  }

  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    ...shared,
    ownedMachines,
    masteryLevels,
    giftScope,
    knownGiftFacts,
  }
}

function isQuotaExceeded(error: unknown): boolean {
  if (typeof error !== 'object' || error === null) {
    return false
  }

  const name = 'name' in error ? String(error.name) : ''
  const code = 'code' in error ? error.code : undefined
  return name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' || code === 22
}

export function createBrowserPersonalStorage(): PersonalStorage {
  return {
    getItem(key: string) {
      try {
        return globalThis.localStorage?.getItem(key) ?? null
      } catch {
        throw persistError('unavailable', UNAVAILABLE_MESSAGE)
      }
    },
    setItem(key: string, value: string) {
      if (!globalThis.localStorage) {
        throw persistError('unavailable', UNAVAILABLE_MESSAGE)
      }
      globalThis.localStorage.setItem(key, value)
    },
  }
}

export function createPersonalStateRepository(storage: PersonalStorage): PersonalStateRepository {
  return {
    read() {
      let raw: string | null
      try {
        raw = storage.getItem(PERSONAL_STORAGE_KEY)
      } catch {
        return { ok: false, error: persistError('unavailable', UNAVAILABLE_MESSAGE) }
      }

      if (raw === null) {
        return { ok: true, document: null }
      }

      const document = parsePlayerStateDocument(raw)
      if (!document) {
        return { ok: false, error: persistError('invalid-document', INVALID_MESSAGE) }
      }

      return { ok: true, document }
    },
    write(state: PlayerState) {
      const document: PlayerState = {
        ...state,
        schemaVersion: PERSONAL_SCHEMA_VERSION,
        masteryLevels: { ...state.masteryLevels },
        ownedMachines: [...state.ownedMachines],
      }

      try {
        storage.setItem(PERSONAL_STORAGE_KEY, JSON.stringify(document))
        return { ok: true }
      } catch (error) {
        if (isQuotaExceeded(error)) {
          return { ok: false, error: persistError('quota-exceeded', QUOTA_MESSAGE) }
        }
        return { ok: false, error: persistError('unavailable', UNAVAILABLE_MESSAGE) }
      }
    },
  }
}

export function createBrowserPersonalStateRepository(): PersonalStateRepository {
  return createPersonalStateRepository(createBrowserPersonalStorage())
}
