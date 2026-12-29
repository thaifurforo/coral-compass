import type { CatalogDocument, DisplayName, ItemListControls, ItemListSort } from '../types/catalog.ts'

export const DEFAULT_ITEM_LIST_CONTROLS: ItemListControls = {
  typeFilter: 'all',
  groupFilter: 'all',
  sort: 'name-asc',
}

export type ItemListIndexes = {
  typesByItem: Map<string, Set<string>>
  groupsByItem: Map<string, Set<string>>
  itemsWithoutType: Set<string>
  itemsWithoutGroup: Set<string>
}

export function buildItemListIndexes(catalog: CatalogDocument): ItemListIndexes {
  const typesByItem = new Map<string, Set<string>>()
  for (const member of catalog.itemTypeMembers) {
    let types = typesByItem.get(member.itemId)
    if (!types) {
      types = new Set()
      typesByItem.set(member.itemId, types)
    }
    types.add(member.typeId)
  }

  const groupsByItem = new Map<string, Set<string>>()
  for (const member of catalog.ingredientGroupMembers) {
    let groups = groupsByItem.get(member.itemId)
    if (!groups) {
      groups = new Set()
      groupsByItem.set(member.itemId, groups)
    }
    groups.add(member.groupId)
  }

  const itemsWithoutType = new Set(
    catalog.items.filter((item) => !typesByItem.has(item.id)).map((item) => item.id),
  )
  const itemsWithoutGroup = new Set(
    catalog.items.filter((item) => !groupsByItem.has(item.id)).map((item) => item.id),
  )

  return { typesByItem, groupsByItem, itemsWithoutType, itemsWithoutGroup }
}

export function matchesItemTypeFilter(
  itemId: string,
  typeFilter: ItemListControls['typeFilter'],
  indexes: ItemListIndexes,
): boolean {
  if (typeFilter === 'all') {
    return true
  }
  if (typeFilter === 'no-type') {
    return indexes.itemsWithoutType.has(itemId)
  }
  return indexes.typesByItem.get(itemId)?.has(typeFilter) ?? false
}

export function matchesIngredientGroupFilter(
  itemId: string,
  groupFilter: ItemListControls['groupFilter'],
  indexes: ItemListIndexes,
): boolean {
  if (groupFilter === 'all') {
    return true
  }
  if (groupFilter === 'no-group') {
    return indexes.itemsWithoutGroup.has(itemId)
  }
  return indexes.groupsByItem.get(itemId)?.has(groupFilter) ?? false
}

export function sellValueForListSort(catalog: CatalogDocument, itemId: string): number | null {
  const item = catalog.items.find((entry) => entry.id === itemId)
  if (!item || !item.sellable) {
    return null
  }

  const quality = item.hasQuality ? 'basic' : 'single'
  const price = catalog.itemPrices.find(
    (entry) => entry.itemId === itemId && entry.quality === quality,
  )
  if (!price || price.amountStatus === 'missing' || price.amountStatus === 'not-sellable') {
    return null
  }
  return typeof price.amount === 'number' ? price.amount : null
}

export function compareAlphabeticOrder(
  left: { itemId: string; displayName: DisplayName },
  right: { itemId: string; displayName: DisplayName },
): number {
  const leftText = left.displayName.text
  const rightText = right.displayName.text
  const byBase = leftText.localeCompare(rightText, undefined, { sensitivity: 'base' })
  if (byBase !== 0) {
    return byBase
  }
  const byDisplayedName = leftText.localeCompare(rightText)
  if (byDisplayedName !== 0) {
    return byDisplayedName
  }
  return left.itemId.localeCompare(right.itemId)
}

export type ItemListSortableRow = {
  itemId: string
  displayName: DisplayName
  quantity: number
}

export function sortItemListRows<T extends ItemListSortableRow>(
  rows: T[],
  sort: ItemListSort,
  catalog: CatalogDocument,
): T[] {
  const sorted = [...rows]
  const sellValues = sort === 'sell-value-asc' || sort === 'sell-value-desc'
    ? new Map(Array.from(new Set(rows.map(({ itemId }) => itemId)),
      (itemId) => [itemId, sellValueForListSort(catalog, itemId)]))
    : undefined
  sorted.sort((left, right) => {
    switch (sort) {
      case 'name-asc':
        return compareAlphabeticOrder(left, right)
      case 'name-desc':
        return compareAlphabeticOrder(right, left)
      case 'quantity-asc': {
        if (left.quantity !== right.quantity) {
          return left.quantity - right.quantity
        }
        return compareAlphabeticOrder(left, right)
      }
      case 'quantity-desc': {
        if (left.quantity !== right.quantity) {
          return right.quantity - left.quantity
        }
        return compareAlphabeticOrder(left, right)
      }
      case 'sell-value-asc':
      case 'sell-value-desc': {
        const leftValue = sellValues?.get(left.itemId) ?? null
        const rightValue = sellValues?.get(right.itemId) ?? null
        const leftMissing = leftValue === null
        const rightMissing = rightValue === null
        if (leftMissing && rightMissing) {
          return compareAlphabeticOrder(left, right)
        }
        if (leftMissing) {
          return 1
        }
        if (rightMissing) {
          return -1
        }
        if (sort === 'sell-value-asc') {
          if (leftValue !== rightValue) {
            return leftValue - rightValue
          }
        } else if (leftValue !== rightValue) {
          return rightValue - leftValue
        }
        return compareAlphabeticOrder(left, right)
      }
      default:
        return compareAlphabeticOrder(left, right)
    }
  })
  return sorted
}

type CollisionRow = {
  displayName: DisplayName
}

export function applyDisplayNameCollisions<T extends CollisionRow>(
  rows: T[],
  nameEns: string[],
): void {
  const nameCounts = new Map<string, number>()
  for (const row of rows) {
    nameCounts.set(row.displayName.text, (nameCounts.get(row.displayName.text) ?? 0) + 1)
  }

  for (let index = 0; index < rows.length; index += 1) {
    const row = rows[index]
    const nameEn = nameEns[index]
    if (!row || !nameEn) {
      continue
    }
    if ((nameCounts.get(row.displayName.text) ?? 0) > 1 && row.displayName.text !== nameEn) {
      rows[index] = {
        ...row,
        displayName: {
          ...row.displayName,
          text: `${row.displayName.text} (${nameEn})`,
        },
      }
    }
  }
}

export function resolveListControls(controls?: ItemListControls): ItemListControls {
  return controls ?? DEFAULT_ITEM_LIST_CONTROLS
}
