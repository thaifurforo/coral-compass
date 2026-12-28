import type { AppLanguage } from '../types/catalog.ts'
import type { GiftScope } from '../types/player-state.ts'

export const GIFT_SCOPES = ['wiki', 'save-known'] as const satisfies readonly GiftScope[]

export const DEFAULT_GIFT_SCOPE: GiftScope = 'wiki'

/** Nesta release a leitura de save ainda não preenche conhecimento de presente. */
export const GIFT_KNOWLEDGE_FROM_SAVE_ENABLED = false

const SAVE_READING_NOTICE: Record<AppLanguage, string> = {
  'pt-BR':
    'Para ver só os presentes conhecidos, é preciso a leitura de save, que ainda não está nesta versão.',
  en: 'To see only known gifts, save reading is required, and it is not in this version yet.',
}

export function giftSaveReadingNotice(language: AppLanguage): string {
  return SAVE_READING_NOTICE[language]
}

export function giftFactKey(npcId: string, itemId: string, grade: string): string {
  return `${npcId}:${itemId}:${grade}`
}