import { expect, test } from 'vitest'
import { dateSummaryText } from './date-summary.ts'

test('sem data, o resumo diz que a data ainda não foi informada', () => {
  expect(dateSummaryText({ day: null, season: null, year: null }, 'pt-BR')).toBe(
    'A data ainda não foi informada.',
  )
})

test('data incompleta também informa que a data ainda não foi informada', () => {
  expect(dateSummaryText({ day: 20, season: null, year: 1 }, 'pt-BR')).toBe(
    'A data ainda não foi informada.',
  )
})

test('com data gravada, o resumo mostra dia, estação já gravada e ano', () => {
  expect(dateSummaryText({ day: 20, season: 'Spring', year: 1 }, 'pt-BR')).toBe(
    'Dia 20 · Spring · Ano 1',
  )
})

test('em inglês, a data ausente também é informada sem inventar plantio', () => {
  expect(dateSummaryText({ day: null, season: null, year: null }, 'en')).toBe(
    'The date has not been entered yet.',
  )
})
