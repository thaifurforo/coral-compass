import type { ItemListFilterOption } from '../runtime/item-list-options.ts'
import type { ItemListControls } from '../types/catalog.ts'
import type { UiLanguage } from './date-summary.ts'

export function listFiltersActive(controls: ItemListControls): boolean {
  return controls.typeFilter !== 'all' || controls.groupFilter !== 'all'
}

export function filterSelectsNeedPtBrWarning(
  language: UiLanguage,
  typeOptions: ItemListFilterOption[],
  groupOptions: ItemListFilterOption[],
): boolean {
  if (language !== 'pt-BR') {
    return false
  }
  return (
    typeOptions.some((option) => !option.displayName.ptBrConfirmed) ||
    groupOptions.some((option) => !option.displayName.ptBrConfirmed)
  )
}

export function inventoryHasStock(inventory: Record<string, number>): boolean {
  return Object.values(inventory).some((quantity) => quantity > 0)
}