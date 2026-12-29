import { useState } from 'react'

export type SheetEntry =
  | { kind: 'item'; id: string }
  | { kind: 'recipe'; id: string; openGroupId: string | null }

export type SheetStack = readonly SheetEntry[]

export type SheetBackLabels = {
  recipe: string
  item: string
  root: string
}

export function topSheet(stack: SheetStack): SheetEntry | null {
  return stack[stack.length - 1] ?? null
}

export function pushItem(stack: SheetStack, itemId: string): SheetStack {
  return [...stack, { kind: 'item', id: itemId }]
}

export function pushRecipe(stack: SheetStack, recipeId: string): SheetStack {
  return [...stack, { kind: 'recipe', id: recipeId, openGroupId: null }]
}

export function popSheet(stack: SheetStack): SheetStack {
  return stack.slice(0, -1)
}

export function toggleGroup(stack: SheetStack, groupId: string): SheetStack {
  const top = topSheet(stack)
  if (!top || top.kind !== 'recipe') {
    return [...stack]
  }
  const openGroupId = top.openGroupId === groupId ? null : groupId
  return [...stack.slice(0, -1), { ...top, openGroupId }]
}

export function sheetBackLabel(stack: SheetStack, labels: SheetBackLabels): string {
  const below = stack[stack.length - 2]
  if (below?.kind === 'recipe') {
    return labels.recipe
  }
  if (below?.kind === 'item') {
    return labels.item
  }
  return labels.root
}

export function useSheetStack() {
  const [stack, setStack] = useState<SheetStack>([])

  return {
    stack,
    top: topSheet(stack),
    openItem: (itemId: string) => setStack((current) => pushItem(current, itemId)),
    openRecipe: (recipeId: string) => setStack((current) => pushRecipe(current, recipeId)),
    back: () => setStack((current) => popSheet(current)),
    toggleGroup: (groupId: string) => setStack((current) => toggleGroup(current, groupId)),
    clear: () => setStack([]),
  }
}
