import type { CatalogLoadError } from '../types/catalog.ts'
import type { PersonalStateError } from '../types/player-state.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'

export type WriteError = PersonalStateError | { message: string }

const personalKeys = {
  'quota-exceeded': 'personalQuotaExceeded',
  unavailable: 'personalUnavailable',
  'invalid-document': 'personalInvalidDocument',
  'invalid-file': 'invalidImport',
} as const satisfies Record<PersonalStateError['code'], keyof typeof copy.en>

const catalogKeys = {
  unreadable: 'catalogUnreadable',
  invalid: 'catalogInvalid',
  'version-mismatch': 'catalogVersionMismatch',
} as const satisfies Record<CatalogLoadError['code'], keyof typeof copy.en>

export function personalErrorText(error: WriteError, language: UiLanguage): string {
  return copy[language]['code' in error ? personalKeys[error.code] : 'personalWriteFailed']
}

export function catalogErrorText(error: CatalogLoadError, language: UiLanguage): string {
  return copy[language][catalogKeys[error.code]]
}
