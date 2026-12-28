import { DEFAULT_GIFT_SCOPE, GIFT_SCOPES } from '../config/gift.ts'
import type { GiftScope, PlayerState } from '../types/player-state.ts'
import { defaultGiftPersonalFields } from './gift-consult.ts'

export type GiftScopeWriteError = {
  message: string
}

export type ApplyGiftScopeResult =
  | { ok: true; state: PlayerState }
  | { ok: false; error: GiftScopeWriteError }

function isGiftScope(value: unknown): value is GiftScope {
  return typeof value === 'string' && (GIFT_SCOPES as readonly string[]).includes(value)
}

export function applyGiftScope(state: PlayerState, scope: unknown): ApplyGiftScopeResult {
  if (!isGiftScope(scope)) {
    return {
      ok: false,
      error: { message: 'A escolha de presentes é inválida.' },
    }
  }

  return {
    ok: true,
    state: {
      ...state,
      giftScope: scope,
    },
  }
}

export function giftScopeOf(state: PlayerState): GiftScope {
  return state.giftScope ?? DEFAULT_GIFT_SCOPE
}

export function withDefaultGiftFields(state: Omit<PlayerState, 'giftScope' | 'knownGiftFacts'> & Partial<Pick<PlayerState, 'giftScope' | 'knownGiftFacts'>>): PlayerState {
  const defaults = defaultGiftPersonalFields()
  return {
    ...state,
    giftScope: state.giftScope ?? defaults.giftScope,
    knownGiftFacts: state.knownGiftFacts ?? defaults.knownGiftFacts,
  }
}