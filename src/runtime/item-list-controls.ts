import { DEFAULT_ITEM_LIST_CONTROLS } from '../service/item-list.ts'
import type { ItemListControls } from '../types/catalog.ts'

let currentControls: ItemListControls = { ...DEFAULT_ITEM_LIST_CONTROLS }

export function getItemListControls(): ItemListControls {
  return { ...currentControls }
}

export function setItemListControls(partial: Partial<ItemListControls>): ItemListControls {
  currentControls = {
    ...currentControls,
    ...partial,
  }
  return getItemListControls()
}

export function resetItemListControls(): void {
  currentControls = { ...DEFAULT_ITEM_LIST_CONTROLS }
}