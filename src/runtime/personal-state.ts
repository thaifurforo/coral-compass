import { DEFAULT_LANGUAGE, PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { createBrowserPersonalStateRepository, createPersonalStateRepository } from '../repository/player-state-store.ts'
import type {
  PersonalStateRepository,
  PersonalStateWriteResult,
  PersonalStorage,
  PlayerState,
} from '../types/player-state.ts'

export type PersonalStateRuntimeOptions = {
  personalStateRepository?: PersonalStateRepository
  personalStorage?: PersonalStorage
}

export function emptyPersonalState(): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: DEFAULT_LANGUAGE,
    day: null,
    season: null,
    year: null,
    townRank: null,
    greenhouseUnlocked: false,
    oceanFarmUnlocked: false,
    inventory: {},
    ownedUtensils: [],
    museumMarks: {},
    offeringMarks: {},
    preferences: {},
  }
}

export function resolvePersonalStateRepository(
  options: PersonalStateRuntimeOptions = {},
): PersonalStateRepository {
  if (options.personalStateRepository) {
    return options.personalStateRepository
  }
  if (options.personalStorage) {
    return createPersonalStateRepository(options.personalStorage)
  }
  return createBrowserPersonalStateRepository()
}

export function persistPersonalState(
  state: PlayerState,
  options: PersonalStateRuntimeOptions = {},
): PersonalStateWriteResult {
  return resolvePersonalStateRepository(options).write(state)
}
