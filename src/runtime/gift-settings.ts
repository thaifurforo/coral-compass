import { applyGiftScope, giftScopeOf } from '../service/gift-scope.ts'
import type { GiftScope } from '../types/player-state.ts'
import type { PersonalStateError } from '../types/player-state.ts'
import { rememberAppSession } from './app-session.ts'
import { persistPersonalState, type PersonalStateRuntimeOptions } from './personal-state.ts'
import type { StartedApp } from './start-app.ts'

export type GiftSettingsRuntimeOptions = PersonalStateRuntimeOptions & {
  started: StartedApp
}

export type GiftScopeWriteError = {
  message: string
}

export type GiftScopeWriteResult =
  | { ok: true; started: StartedApp; giftScope: GiftScope }
  | { ok: false; error: GiftScopeWriteError | PersonalStateError }

export function getGiftScope(started: StartedApp): GiftScope {
  return giftScopeOf(started.personalState)
}

function persistStartedState(
  started: StartedApp,
  nextState: StartedApp['personalState'],
  options: PersonalStateRuntimeOptions,
): GiftScopeWriteResult {
  const written = persistPersonalState(nextState, options)
  if (!written.ok) {
    return written
  }

  rememberAppSession({
    catalog: started.catalog,
    language: started.language,
    personalState: nextState,
  })

  return {
    ok: true,
    started: {
      ...started,
      personalState: nextState,
      persistenceError: null,
    },
    giftScope: nextState.giftScope,
  }
}

export function setGiftScope(
  scope: unknown,
  options: GiftSettingsRuntimeOptions,
): GiftScopeWriteResult {
  const applied = applyGiftScope(options.started.personalState, scope)
  if (!applied.ok) {
    return applied
  }

  return persistStartedState(options.started, applied.state, options)
}
