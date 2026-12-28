import { expect, test } from 'vitest'
import type { GameTerm } from '../types/catalog.ts'
import { normalizeSearchText, termMatchesSearch } from './search-text.ts'

function term(overrides: Partial<GameTerm> = {}): GameTerm {
  return {
    id: 'pumpkin',
    kind: 'item',
    nameEn: 'Pumpkin',
    namePtBr: 'Abóbora',
    ptBrStatus: 'confirmed',
    sourceId: 'game-text-fixture',
    ...overrides,
  }
}

test('a normalização tira espaços das pontas, maiúsculas e acentos', () => {
  expect(normalizeSearchText('  ABÓBORA ')).toBe('abobora')
  expect(normalizeSearchText('Ç')).toBe('c')
})

test('texto já decomposto (NFD) é normalizado do mesmo jeito', () => {
  expect(normalizeSearchText('abo\u0301bora')).toBe('abobora')
  expect(normalizeSearchText('ABO\u0301BORA')).toBe('abobora')
})

test('consulta só com espaços ou só com marcas de acento vira texto vazio', () => {
  expect(normalizeSearchText('   ')).toBe('')
  expect(normalizeSearchText('\u0301')).toBe('')
  expect(normalizeSearchText(' \u0301 ')).toBe('')
})

test('o nome pt-BR confirmado casa sem acento', () => {
  expect(termMatchesSearch(term(), 'abo')).toBe(true)
  expect(termMatchesSearch(term(), 'abobora')).toBe(true)
  expect(termMatchesSearch(term(), 'ABÓBORA')).toBe(true)
})

test('o nome em inglês continua pesquisável', () => {
  expect(termMatchesSearch(term(), 'pump')).toBe(true)
})

test('o nome pt-BR sem resolução não entra na busca em pt-BR', () => {
  const unresolved = term({ namePtBr: 'Abóbora inventada', ptBrStatus: 'unconfirmed' })

  expect(termMatchesSearch(unresolved, 'abobora inventada')).toBe(false)
  expect(termMatchesSearch(unresolved, 'pump')).toBe(true)
})

test('o nome editorial aprovado com fonte entra na busca', () => {
  const editorial = term({
    namePtBr: 'Abóbora editorial',
    ptBrStatus: 'editorial-approved',
    ptBrSourceId: 'editorial-fixture',
    ptBrReference: 'Referência fixture',
  })

  expect(termMatchesSearch(editorial, 'abobora editorial')).toBe(true)
})
