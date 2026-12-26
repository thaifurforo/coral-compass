import type { CatalogDocument, ItemPreference } from '../types/catalog.ts'
import type { PlayerState } from '../types/player-state.ts'

export const UNKNOWN_ITEM_MESSAGE = 'O item não está no catálogo.'
export const UNKNOWN_OFFERING_MESSAGE = 'A oferta não está no catálogo.'
export const NOT_DONATABLE_MESSAGE = 'Este item não pode ser doado no museu.'
export const INVALID_MARK_MESSAGE = 'A marcação precisa ser verdadeira ou falsa.'
export const INVALID_PREFERENCE_MESSAGE = 'A preferência precisa ser vender, manter ou sem preferência.'

export type PersonalMarkError = {
  message: string
}

export type PersonalMarkResult =
  | { ok: true; state: PlayerState }
  | { ok: false; error: PersonalMarkError }

function itemById(catalog: CatalogDocument, itemId: string) {
  return catalog.items.find((item) => item.id === itemId)
}

export function applyMuseumDonated(
  catalog: CatalogDocument,
  playerState: PlayerState,
  itemId: string,
  donated: unknown,
): PersonalMarkResult {
  const item = itemById(catalog, itemId)
  if (!item) {
    return { ok: false, error: { message: UNKNOWN_ITEM_MESSAGE } }
  }
  if (!item.museumDonatable) {
    return { ok: false, error: { message: NOT_DONATABLE_MESSAGE } }
  }
  if (typeof donated !== 'boolean') {
    return { ok: false, error: { message: INVALID_MARK_MESSAGE } }
  }

  const museumMarks = { ...playerState.museumMarks }
  if (donated) {
    museumMarks[itemId] = true
  } else {
    delete museumMarks[itemId]
  }

  return {
    ok: true,
    state: {
      ...playerState,
      museumMarks,
    },
  }
}

export function applyOfferingCompleted(
  catalog: CatalogDocument,
  playerState: PlayerState,
  offeringId: string,
  completed: unknown,
): PersonalMarkResult {
  if (!catalog.templeOfferings.some((offering) => offering.id === offeringId)) {
    return { ok: false, error: { message: UNKNOWN_OFFERING_MESSAGE } }
  }
  if (typeof completed !== 'boolean') {
    return { ok: false, error: { message: INVALID_MARK_MESSAGE } }
  }

  const offeringMarks = { ...playerState.offeringMarks }
  if (completed) {
    offeringMarks[offeringId] = true
  } else {
    delete offeringMarks[offeringId]
  }

  return {
    ok: true,
    state: {
      ...playerState,
      offeringMarks,
    },
  }
}

export function applyPreference(
  catalog: CatalogDocument,
  playerState: PlayerState,
  itemId: string,
  preference: unknown,
): PersonalMarkResult {
  if (!itemById(catalog, itemId)) {
    return { ok: false, error: { message: UNKNOWN_ITEM_MESSAGE } }
  }
  if (preference !== null && preference !== 'sell' && preference !== 'keep') {
    return { ok: false, error: { message: INVALID_PREFERENCE_MESSAGE } }
  }

  const preferences = { ...playerState.preferences }
  if (preference === null) {
    delete preferences[itemId]
  } else {
    const nextPreference: ItemPreference = preference
    preferences[itemId] = nextPreference
  }

  return {
    ok: true,
    state: {
      ...playerState,
      preferences,
    },
  }
}
