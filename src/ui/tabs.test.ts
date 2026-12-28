import { expect, test } from 'vitest'
import { isTabId, TAB_ORDER, tabLabel } from './tabs.ts'

test('as cinco abas seguem a ordem Busca, Presentes, Receitas, Inventário e Calendário', () => {
  expect(TAB_ORDER.map((tab) => tab.id)).toEqual([
    'busca',
    'presentes',
    'receitas',
    'inventario',
    'calendario',
  ])
  expect(TAB_ORDER.map((tab) => tabLabel(tab.id, 'pt-BR'))).toEqual([
    'Busca',
    'Presentes',
    'Receitas',
    'Inventário',
    'Calendário',
  ])
  expect(tabLabel('presentes', 'en')).toBe('Gifts')
})

test('somente os ids das cinco abas são reconhecidos', () => {
  expect(isTabId('busca')).toBe(true)
  expect(isTabId('presentes')).toBe(true)
  expect(isTabId('ficha')).toBe(false)
})
