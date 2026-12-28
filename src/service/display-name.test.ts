import { expect, test } from 'vitest'
import type { GameTerm } from '../types/catalog.ts'
import { resolveDisplayName } from './display-name.ts'

const confirmedTurnip: GameTerm = {
  id: 'turnip',
  kind: 'item',
  nameEn: 'Turnip',
  namePtBr: 'Nabo-fixture',
  ptBrStatus: 'confirmed',
  sourceId: 'game-text-fixture',
}

const unconfirmedTurnip: GameTerm = {
  id: 'turnip',
  kind: 'item',
  nameEn: 'Turnip',
  namePtBr: null,
  ptBrStatus: 'unconfirmed',
  sourceId: 'wiki-turnip',
}

const gameShowsEnglish: GameTerm = {
  id: 'banana',
  kind: 'item',
  nameEn: 'Banana',
  namePtBr: 'Banana',
  ptBrStatus: 'game-shows-english',
  sourceId: 'game-text-fixture',
}

const gameShowsEnglishWithoutPtBr: GameTerm = {
  id: 'pot',
  kind: 'utensil',
  nameEn: 'Pot',
  namePtBr: null,
  ptBrStatus: 'game-shows-english',
  sourceId: 'game-text-fixture',
}

const editorialApproved: GameTerm = {
  id: 'editorial-fixture', kind: 'item', nameEn: 'Fixture', namePtBr: 'Nome editorial',
  ptBrStatus: 'editorial-approved', sourceId: 'wiki-fixture', ptBrSourceId: 'editorial-fixture', ptBrReference: 'Referência fixture',
}

const preservedName: GameTerm = {
  id: 'npc-fixture', kind: 'npc', nameEn: 'Ben', namePtBr: 'Ben',
  ptBrStatus: 'preserved-name', sourceId: 'wiki-fixture', ptBrSourceId: 'preserved-fixture', ptBrReference: 'Referência fixture',
}

test('em pt-BR, nome confirmado devolve o texto do jogo', () => {
  const resolved = resolveDisplayName(confirmedTurnip, 'pt-BR')

  expect(resolved.text).toBe('Nabo-fixture')
  expect(resolved.language).toBe('pt-BR')
  expect(resolved.ptBrConfirmed).toBe(true)
  expect(resolved.ptBrResolved).toBe(true)
})

test('em pt-BR, nome sem confirmação devolve o inglês e o aviso', () => {
  const resolved = resolveDisplayName(unconfirmedTurnip, 'pt-BR')

  expect(resolved.text).toBe('Turnip')
  expect(resolved.language).toBe('pt-BR')
  expect(resolved.ptBrConfirmed).toBe(false)
  expect(resolved.ptBrResolved).toBe(false)
})

test('em pt-BR, game-shows-english devolve o nome do jogo e não pede aviso', () => {
  const resolved = resolveDisplayName(gameShowsEnglish, 'pt-BR')

  expect(resolved.text).toBe('Banana')
  expect(resolved.language).toBe('pt-BR')
  expect(resolved.ptBrConfirmed).toBe(true)
  expect(resolved.ptBrResolved).toBe(true)
})

test('em pt-BR, game-shows-english sem namePtBr não confirma a resolução nem suprime aviso', () => {
  const resolved = resolveDisplayName(gameShowsEnglishWithoutPtBr, 'pt-BR')

  expect(resolved.text).toBe('Pot')
  expect(resolved.ptBrConfirmed).toBe(false)
  expect(resolved.ptBrResolved).toBe(false)
})

test('resolve nomes editoriais aprovados e nomes preservados em pt-BR', () => {
  expect(resolveDisplayName(editorialApproved, 'pt-BR')).toMatchObject({ text: 'Nome editorial', ptBrConfirmed: false, ptBrResolved: true })
  expect(resolveDisplayName(preservedName, 'pt-BR')).toMatchObject({ text: 'Ben', ptBrConfirmed: false, ptBrResolved: true })
})

test('em inglês, o nome exibido é o nome original', () => {
  const resolved = resolveDisplayName(confirmedTurnip, 'en')

  expect(resolved.text).toBe('Turnip')
  expect(resolved.language).toBe('en')
  expect(resolved.ptBrConfirmed).toBe(true)
  expect(resolved.ptBrResolved).toBe(true)
})

test('em inglês, nome sem confirmação continua no nome original e sem exigir o texto em pt-BR', () => {
  const resolved = resolveDisplayName(unconfirmedTurnip, 'en')

  expect(resolved.text).toBe('Turnip')
  expect(resolved.language).toBe('en')
  expect(resolved.ptBrConfirmed).toBe(false)
  expect(resolved.ptBrResolved).toBe(false)
})

test('em inglês, nomes editoriais e preservados resolvem a presença de pt-BR sem alterar o nome exibido', () => {
  expect(resolveDisplayName(editorialApproved, 'en')).toMatchObject({ text: 'Fixture', ptBrConfirmed: false, ptBrResolved: true })
  expect(resolveDisplayName(preservedName, 'en')).toMatchObject({ text: 'Ben', ptBrConfirmed: false, ptBrResolved: true })
})
