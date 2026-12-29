export type SheetOrigin = {
  scrollY: number
  controlKey: string
}

export type SheetEntry =
  | { kind: 'item'; id: string; origin: SheetOrigin }
  | { kind: 'recipe'; id: string; openRow: number | null; origin: SheetOrigin }

export type SheetStack = readonly SheetEntry[]

export type SheetBackLabels = {
  recipe: string
  item: string
  root: string
}

export function sheetControlKey(...parts: Array<string | number>): string {
  return parts.join(':')
}

export function topSheet(stack: SheetStack): SheetEntry | null {
  return stack[stack.length - 1] ?? null
}

export function topOrigin(stack: SheetStack): SheetOrigin | null {
  return topSheet(stack)?.origin ?? null
}

export function pushItem(stack: SheetStack, itemId: string, origin: SheetOrigin): SheetStack {
  return [...stack, { kind: 'item', id: itemId, origin }]
}

export function pushRecipe(stack: SheetStack, recipeId: string, origin: SheetOrigin): SheetStack {
  return [...stack, { kind: 'recipe', id: recipeId, openRow: null, origin }]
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
