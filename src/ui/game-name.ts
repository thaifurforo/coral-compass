import {
  displayNameWarningVisible,
  type DisplayName,
} from '../runtime/language.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'

export type GameNameView = {
  text: string
  warning: string | null
}

export function gameNameView(name: DisplayName, language: UiLanguage): GameNameView {
  return {
    text: name.text,
    warning: displayNameWarningVisible(name) ? copy[language].ptBrUnconfirmed : null,
  }
}

export type { DisplayName }
