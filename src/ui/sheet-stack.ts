export type SheetOrigin = {
  scrollY: number
  controlKey: string
}

export type SheetEntry =
  | { kind: 'item'; id: string; origin: SheetOrigin }
  | { kind: 'recipe'; id: string; openRow: number | null; origin: SheetOrigin }

export type SheetStack = readonly SheetEntry[]

type SheetTransition = { kind: 'idle' } | { kind: 'open' } | { kind: 'back'; origin: SheetOrigin }

type SheetNavigation = {
  stack: SheetStack
  transition: SheetTransition
}

type SheetAction =
  | { kind: 'open'; sheet: SheetEntry['kind']; id: string; origin: SheetOrigin; seen: SheetTransition }
  | { kind: 'back'; seen: SheetTransition }
  | { kind: 'toggleGroupRow'; row: number }
  | { kind: 'clear' }

export const initialSheetNavigation: SheetNavigation = { stack: [], transition: { kind: 'idle' } }

export function reduceSheetNavigation(state: SheetNavigation, action: SheetAction): SheetNavigation {
  if (action.kind === 'clear') {
    return { stack: [], transition: { kind: 'idle' } }
  }
  if (action.kind === 'toggleGroupRow') {
    return { ...state, stack: toggleGroupRow(state.stack, action.row) }
  }
  // Só a primeira navegação disparada pela mesma tela renderizada vale.
  if (action.seen !== state.transition) {
    return state
  }
  if (action.kind === 'open') {
    const push = action.sheet === 'item' ? pushItem : pushRecipe
    return { stack: push(state.stack, action.id, action.origin), transition: { kind: 'open' } }
  }

  const origin = topOrigin(state.stack)
  return origin
    ? { stack: popSheet(state.stack), transition: { kind: 'back', origin } }
    : state
}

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
