import {
  applyMuseumDonated,
  applyOfferingCompleted,
  applyPreference,
} from '../service/personal-marks.ts'
import type { PersonalStateError } from '../types/player-state.ts'
import { changeStartedPersonalState, type StartedWriteOptions } from './personal-state.ts'
import type { StartedApp } from './start-app.ts'

export type PersonalMarkRuntimeOptions = StartedWriteOptions

export type PersonalMarkWriteError = {
  message: string
}

export type PersonalMarkWriteResult =
  | { ok: true; started: StartedApp }
  | { ok: false; error: PersonalMarkWriteError | PersonalStateError }

export function setMuseumDonated(
  input: { itemId: string; donated: unknown },
  options: PersonalMarkRuntimeOptions,
): PersonalMarkWriteResult {
  return changeStartedPersonalState(options, (state, catalog) => applyMuseumDonated(
    catalog,
    state,
    input.itemId,
    input.donated,
  ))
}

export function setOfferingCompleted(
  input: { offeringId: string; completed: unknown },
  options: PersonalMarkRuntimeOptions,
): PersonalMarkWriteResult {
  return changeStartedPersonalState(options, (state, catalog) => applyOfferingCompleted(
    catalog,
    state,
    input.offeringId,
    input.completed,
  ))
}

export function setPreference(
  input: { itemId: string; preference: unknown },
  options: PersonalMarkRuntimeOptions,
): PersonalMarkWriteResult {
  return changeStartedPersonalState(options, (state, catalog) => applyPreference(
    catalog,
    state,
    input.itemId,
    input.preference,
  ))
}
