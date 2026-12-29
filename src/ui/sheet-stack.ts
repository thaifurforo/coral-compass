import { useState } from 'react'

export type SheetEntry =
  | { kind: 'item'; id: string }
  | { kind: 'recipe'; id: string; openRow: number | null }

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
  return [...stack, { kind: 'recipe', id: recipeId, openRow: null }]
}

export function popSheet(stack: SheetStack): SheetStack {
  return stack.slice(0, -1)
}

export function toggleGroupRow(stack: SheetStack, row: number): SheetStack {
  const top = topSheet(stack)
  if (!top || top.kind !== 'recipe') {
    return [...stack]
  }
  const openRow = top.openRow === row ? null : row
  return [...stack.slice(0, -1), { ...top, openRow }]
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
    toggleGroupRow: (row: number) => setStack((current) => toggleGroupRow(current, row)),
    clear: () => setStack([]),
  }
}
