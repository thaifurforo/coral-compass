import { PERSONAL_SCHEMA_VERSION } from '../config/app.ts'
import { parsePlayerStateDocument } from '../repository/player-state-store.ts'
import type { PlayerState } from '../types/player-state.ts'

export const INVALID_IMPORT_MESSAGE = 'Arquivo inválido. O estado atual foi mantido.'

export type ImportedPlayerStateResult =
  | { ok: true; document: PlayerState }
  | { ok: false; message: string }

function exportDocument(state: PlayerState): PlayerState {
  return {
    schemaVersion: PERSONAL_SCHEMA_VERSION,
    language: state.language,
    day: state.day,
    season: state.season,
    year: state.year,
    townRank: state.townRank,
    greenhouseUnlocked: state.greenhouseUnlocked,
    oceanFarmUnlocked: state.oceanFarmUnlocked,
    inventory: { ...state.inventory },
    ownedUtensils: [...state.ownedUtensils],
    ownedMachines: [...state.ownedMachines],
    masteryLevels: { ...state.masteryLevels },
    museumMarks: { ...state.museumMarks },
    offeringMarks: { ...state.offeringMarks },
    preferences: { ...state.preferences },
    giftScope: state.giftScope,
    knownGiftFacts: [...state.knownGiftFacts],
  }
}

export function serializePlayerStateExport(state: PlayerState): string {
  return `${JSON.stringify(exportDocument(state), null, 2)}\n`
}

export function parseImportedPlayerState(raw: string): ImportedPlayerStateResult {
  const document = parsePlayerStateDocument(raw)
  if (!document) {
    return { ok: false, message: INVALID_IMPORT_MESSAGE }
  }
  return { ok: true, document }
}
