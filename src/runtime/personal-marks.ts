import {
  applyMuseumDonated,
  applyOfferingCompleted,
  applyPreference,
} from '../service/personal-marks.ts'
import type { PersonalStateError } from '../types/player-state.ts'
import { rememberAppSession } from './app-session.ts'
import { persistPersonalState, type PersonalStateRuntimeOptions } from './personal-state.ts'
import type { StartedApp } from './start-app.ts'

export type PersonalMarkRuntimeOptions = PersonalStateRuntimeOptions & {
  started: StartedApp
}

export type PersonalMarkWriteError = {
  message: string
}

export type PersonalMarkWriteResult =
  | { ok: true; started: StartedApp }
  | { ok: false; error: PersonalMarkWriteError | PersonalStateError }

function persistStartedState(
  started: StartedApp,
  nextState: StartedApp['personalState'],
  options: PersonalStateRuntimeOptions,
): PersonalMarkWriteResult {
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
  }
}

export function setMuseumDonated(
  input: { itemId: string; donated: unknown },
  options: PersonalMarkRuntimeOptions,
): PersonalMarkWriteResult {
  const applied = applyMuseumDonated(
    options.started.catalog,
    options.started.personalState,
    input.itemId,
    input.donated,
  )
  if (!applied.ok) {
    return applied
  }

  return persistStartedState(options.started, applied.state, options)
}

export function setOfferingCompleted(
  input: { offeringId: string; completed: unknown },
  options: PersonalMarkRuntimeOptions,
): PersonalMarkWriteResult {
  const applied = applyOfferingCompleted(
    options.started.catalog,
    options.started.personalState,
    input.offeringId,
    input.completed,
  )
  if (!applied.ok) {
    return applied
  }

  return persistStartedState(options.started, applied.state, options)
}

export function setPreference(
  input: { itemId: string; preference: unknown },
  options: PersonalMarkRuntimeOptions,
): PersonalMarkWriteResult {
  const applied = applyPreference(
    options.started.catalog,
    options.started.personalState,
    input.itemId,
    input.preference,
  )
  if (!applied.ok) {
    return applied
  }

  return persistStartedState(options.started, applied.state, options)
}
