import type { UiLanguage } from './date-summary.ts'

export const TAB_ORDER = [
  { id: 'busca' },
  { id: 'presentes' },
  { id: 'receitas' },
  { id: 'inventario' },
  { id: 'calendario' },
] as const

export type TabId = (typeof TAB_ORDER)[number]['id']

const labels: Record<UiLanguage, Record<TabId, string>> = {
  'pt-BR': {
    busca: 'Busca',
    presentes: 'Presentes',
    receitas: 'Receitas',
    inventario: 'Inventário',
    calendario: 'Calendário',
  },
  en: {
    busca: 'Search',
    presentes: 'Gifts',
    receitas: 'Recipes',
    inventario: 'Inventory',
    calendario: 'Calendar',
  },
}

export function isTabId(value: string): value is TabId {
  return TAB_ORDER.some((tab) => tab.id === value)
}

export function tabLabel(id: TabId, language: UiLanguage): string {
  return labels[language][id]
}
