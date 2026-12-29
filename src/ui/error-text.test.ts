import { expect, test } from 'vitest'
import type { PersonalStateErrorCode } from '../types/player-state.ts'
import { copy } from './copy.ts'
import { catalogErrorText, personalErrorText } from './error-text.ts'

const LANGUAGES = ['pt-BR', 'en'] as const

test('erro do estado pessoal segue o idioma pelo código, não pela mensagem recebida', () => {
  const keys = {
    'quota-exceeded': 'personalQuotaExceeded',
    unavailable: 'personalUnavailable',
    'invalid-document': 'personalInvalidDocument',
    'invalid-file': 'invalidImport',
  } as const
  for (const [code, key] of Object.entries(keys)) {
    for (const language of LANGUAGES) {
      const error = { code: code as PersonalStateErrorCode, message: 'mensagem interna' }
      expect(personalErrorText(error, language)).toBe(copy[language][key])
    }
    expect(copy.en[key]).not.toBe(copy['pt-BR'][key])
  }
})

test('recusa de domínio sem código usa a mensagem geral do idioma', () => {
  for (const language of LANGUAGES) {
    expect(personalErrorText({ message: 'O utensílio não está no catálogo.' }, language)).toBe(copy[language].personalWriteFailed)
  }
})

test('falha do catálogo segue o idioma e distingue leitura, conteúdo e versão', () => {
  for (const language of LANGUAGES) {
    const texts = (['unreadable', 'invalid', 'version-mismatch'] as const).map((code) =>
      catalogErrorText({ code, message: 'mensagem interna', items: [] }, language),
    )
    expect(texts).toEqual([
      copy[language].catalogUnreadable,
      copy[language].catalogInvalid,
      copy[language].catalogVersionMismatch,
    ])
    expect(new Set(texts).size).toBe(3)
  }
})
