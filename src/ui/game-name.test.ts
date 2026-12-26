import { expect, test } from 'vitest'
import { copy } from './copy.ts'
import { gameNameView, type DisplayName } from './game-name.ts'

const confirmedPtBr: DisplayName = {
  text: 'Nabo-fixture',
  language: 'pt-BR',
  ptBrConfirmed: true,
}

const unconfirmedPtBr: DisplayName = {
  text: 'Turnip',
  language: 'pt-BR',
  ptBrConfirmed: false,
}

const englishName: DisplayName = {
  text: 'Turnip',
  language: 'en',
  ptBrConfirmed: false,
}

test('com pt-BR, o nome confirmado aparece com o texto do jogo e sem aviso', () => {
  const view = gameNameView(confirmedPtBr, 'pt-BR')

  expect(view.text).toBe('Nabo-fixture')
  expect(view.warning).toBeNull()
})

test('com inglês, o nome original aparece sem aviso', () => {
  const view = gameNameView(englishName, 'en')

  expect(view.text).toBe('Turnip')
  expect(view.warning).toBeNull()
})

test('nome não confirmado continua em inglês e o aviso só aparece quando o idioma pedido é pt-BR', () => {
  const inPortuguese = gameNameView(unconfirmedPtBr, 'pt-BR')
  const inEnglish = gameNameView(englishName, 'en')

  expect(inPortuguese.text).toBe('Turnip')
  expect(inPortuguese.warning).toBe(copy['pt-BR'].ptBrUnconfirmed)
  expect(inEnglish.text).toBe('Turnip')
  expect(inEnglish.warning).toBeNull()
})

test('o aviso de pt-BR não confirmado existe nos dois idiomas de tela', () => {
  expect(copy['pt-BR'].ptBrUnconfirmed).toBe(
    'Texto em pt-BR não confirmado. A tela mostra o nome em inglês.',
  )
  expect(copy.en.ptBrUnconfirmed.length).toBeGreaterThan(0)
})
