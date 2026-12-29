import { applyGiftScope, giftScopeOf } from '../service/gift-scope.ts'
import type { GiftScope } from '../types/player-state.ts'
import type { PersonalStateError } from '../types/player-state.ts'
import { changeStartedPersonalState, type StartedWriteOptions } from './personal-state.ts'
import type { StartedApp } from './start-app.ts'

export type GiftSettingsRuntimeOptions = StartedWriteOptions

export type GiftScopeWriteError = {
  message: string
}

export type GiftScopeWriteResult =
  | { ok: true; started: StartedApp; giftScope: GiftScope }
  | { ok: false; error: GiftScopeWriteError | PersonalStateError }

export function getGiftScope(started: StartedApp): GiftScope {
  return giftScopeOf(started.personalState)
}

export function setGiftScope(
  scope: unknown,
  options: GiftSettingsRuntimeOptions,
): GiftScopeWriteResult {
  const result = changeStartedPersonalState(options, (state) => applyGiftScope(state, scope))
  if (!result.ok) {
    return result
  }

  return { ...result, giftScope: result.started.personalState.giftScope }
}
