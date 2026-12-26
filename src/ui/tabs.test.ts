import { expect, test } from 'vitest'
import { isTabId, TAB_ORDER, tabLabel } from './tabs.ts'

test('as quatro abas seguem a ordem Busca, Receitas, Inventário e Calendário', () => {
  expect(TAB_ORDER.map((tab) => tab.id)).toEqual([
    'busca',
    'receitas',
    'inventario',
    'calendario',
  ])
  expect(TAB_ORDER.map((tab) => tabLabel(tab.id, 'pt-BR'))).toEqual([
    'Busca',
    'Receitas',
    'Inventário',
    'Calendário',
  ])
})

test('somente os ids das quatro abas são reconhecidos', () => {
  expect(isTabId('busca')).toBe(true)
  expect(isTabId('ficha')).toBe(false)
})
