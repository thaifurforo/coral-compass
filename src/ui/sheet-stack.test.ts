import { expect, test } from 'vitest'
import {
  popSheet,
  initialSheetNavigation,
  pushItem,
  pushRecipe,
  reduceSheetNavigation,
  sheetBackLabel,
  sheetControlKey,
  toggleGroupRow,
  topOrigin,
  topSheet,
  type SheetOrigin,
  type SheetStack,
} from './sheet-stack.ts'

const labels = { recipe: 'Voltar à receita', item: 'Voltar à ficha', root: 'Voltar à busca' }
const fromRoot: SheetOrigin = { scrollY: 1240, controlKey: 'search:cod' }
const fromRecipe: SheetOrigin = { scrollY: 980, controlKey: 'member:2:bacalhau' }

test('só a primeira abertura da mesma ficha renderizada entra na pilha e guarda sua origem', () => {
  const seen = initialSheetNavigation.transition
  const opened = reduceSheetNavigation(initialSheetNavigation, {
    kind: 'open', sheet: 'recipe', id: 'recipe-sushi', origin: fromRoot, seen,
  })
  const repeated = reduceSheetNavigation(opened, {
    kind: 'open', sheet: 'recipe', id: 'recipe-sushi', origin: fromRecipe, seen,
  })

  expect(repeated).toBe(opened)
  expect(topOrigin(opened.stack)).toBe(fromRoot)
  expect(opened.transition.kind).toBe('open')
})

test('voltar agrupado retira uma só ficha e mantém sua origem para restaurar o foco', () => {
  const recipe = reduceSheetNavigation(initialSheetNavigation, {
    kind: 'open', sheet: 'recipe', id: 'recipe-sushi', origin: fromRoot,
    seen: initialSheetNavigation.transition,
  })
  const item = reduceSheetNavigation(recipe, {
    kind: 'open', sheet: 'item', id: 'cod', origin: fromRecipe, seen: recipe.transition,
  })
  const back = { kind: 'back', seen: item.transition } as const
  const returned = reduceSheetNavigation(item, back)

  expect(reduceSheetNavigation(returned, back)).toBe(returned)
  expect(returned.stack).toEqual(recipe.stack)
  expect(returned.transition).toEqual({ kind: 'back', origin: fromRecipe })
})

test('abrir grupo mantém a transição e limpar a pilha descarta a origem pendente', () => {
  const recipe = reduceSheetNavigation(initialSheetNavigation, {
    kind: 'open', sheet: 'recipe', id: 'recipe-sushi', origin: fromRoot,
    seen: initialSheetNavigation.transition,
  })
  const group = reduceSheetNavigation(recipe, { kind: 'toggleGroupRow', row: 2 })
  expect(group.transition).toBe(recipe.transition)
  expect(topSheet(group.stack)).toMatchObject({ openRow: 2 })

  const returned = reduceSheetNavigation(group, { kind: 'back', seen: group.transition })
  const cleared = reduceSheetNavigation(returned, { kind: 'clear' })
  expect(cleared).toEqual({ stack: [], transition: { kind: 'idle' } })
  expect(reduceSheetNavigation(cleared, {
    kind: 'open', sheet: 'item', id: 'cod', origin: fromRecipe, seen: group.transition,
  })).toBe(cleared)
})

test('a chave do controle junta as partes, de modo que o mesmo item em posições diferentes tem chaves diferentes', () => {
  expect(sheetControlKey('ingredient', 2, 'member', 'cod')).toBe('ingredient:2:member:cod')
  expect(sheetControlKey('ingredient', 2, 'member', 'cod')).not.toBe(sheetControlKey('ingredient', 3, 'member', 'cod'))
  expect(sheetControlKey('ingredient', 2, 'cod')).not.toBe(sheetControlKey('use', 2, 'cod'))
})

test('abrir uma ficha põe a nova no topo e guarda a origem dela', () => {
  const stack = pushItem(pushRecipe([], 'recipe-sushi', fromRoot), 'cod', fromRecipe)

  expect(stack).toEqual([
    { kind: 'recipe', id: 'recipe-sushi', openRow: null, origin: fromRoot },
    { kind: 'item', id: 'cod', origin: fromRecipe },
  ])
  expect(topSheet(stack)).toEqual({ kind: 'item', id: 'cod', origin: fromRecipe })
})

test('voltar tira só a ficha do topo e devolve a origem dela', () => {
  const stack: SheetStack = [
    { kind: 'item', id: 'rice', origin: fromRoot },
    { kind: 'recipe', id: 'recipe-sushi', openRow: 2, origin: fromRecipe },
    { kind: 'item', id: 'cod', origin: fromRecipe },
  ]

  expect(topOrigin(stack)).toEqual(fromRecipe)
  expect(popSheet(stack)).toEqual([
    { kind: 'item', id: 'rice', origin: fromRoot },
    { kind: 'recipe', id: 'recipe-sushi', openRow: 2, origin: fromRecipe },
  ])
  expect(popSheet([])).toEqual([])
  expect(topSheet([])).toBeNull()
  expect(topOrigin([])).toBeNull()
})

test('reabrir a mesma receita por outro caminho começa com a lista fechada e não mexe na anterior', () => {
  const first = toggleGroupRow(pushRecipe([], 'recipe-sushi', fromRoot), 2)
  const second = pushRecipe(pushItem(first, 'cod', fromRecipe), 'recipe-sushi', fromRecipe)

  expect(second[0]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: 2, origin: fromRoot })
  expect(second[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: null, origin: fromRecipe })
})

test('alternar a linha mexe só na receita do topo, abre ou fecha a mesma linha e mantém a origem', () => {
  const stack: SheetStack = [
    { kind: 'recipe', id: 'recipe-sushi', openRow: 2, origin: fromRoot },
    { kind: 'item', id: 'cod', origin: fromRecipe },
    { kind: 'recipe', id: 'recipe-sushi', openRow: null, origin: fromRecipe },
  ]

  const opened = toggleGroupRow(stack, 3)
  expect(opened[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: 3, origin: fromRecipe })
  expect(opened[0]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: 2, origin: fromRoot })

  const closed = toggleGroupRow(opened, 3)
  expect(closed[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: null, origin: fromRecipe })
  expect(closed[0]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: 2, origin: fromRoot })
})

test('duas linhas do mesmo grupo na mesma receita são listas independentes', () => {
  const tart: SheetStack = [{ kind: 'recipe', id: 'recipe-fruit-tart', openRow: null, origin: fromRoot }]

  const firstOpen = toggleGroupRow(tart, 2)
  expect(firstOpen).toEqual([{ kind: 'recipe', id: 'recipe-fruit-tart', openRow: 2, origin: fromRoot }])

  expect(toggleGroupRow(firstOpen, 3)).toEqual([
    { kind: 'recipe', id: 'recipe-fruit-tart', openRow: 3, origin: fromRoot },
  ])
})

test('alternar linha com ficha de item no topo ou pilha vazia não muda nada', () => {
  const onItem: SheetStack = [{ kind: 'item', id: 'cod', origin: fromRoot }]

  expect(toggleGroupRow(onItem, 2)).toEqual(onItem)
  expect(toggleGroupRow([], 2)).toEqual([])
})

test('o rótulo de voltar segue a ficha de baixo na pilha', () => {
  const onRecipeAboveRecipe: SheetStack = [
    { kind: 'recipe', id: 'recipe-sushi', openRow: null, origin: fromRoot },
    { kind: 'item', id: 'cod', origin: fromRecipe },
  ]
  expect(sheetBackLabel(onRecipeAboveRecipe, labels)).toBe('Voltar à receita')

  const recipeAboveItem: SheetStack = [
    { kind: 'item', id: 'rice', origin: fromRoot },
    { kind: 'recipe', id: 'recipe-sushi', openRow: null, origin: fromRecipe },
  ]
  expect(sheetBackLabel(recipeAboveItem, labels)).toBe('Voltar à ficha')

  const rootItem: SheetStack = [{ kind: 'item', id: 'rice', origin: fromRoot }]
  expect(sheetBackLabel(rootItem, labels)).toBe('Voltar à busca')
})

test('a ficha da raiz usa o rótulo atual da tela', () => {
  const rootRecipe: SheetStack = [{ kind: 'recipe', id: 'recipe-sushi', openRow: null, origin: fromRoot }]
  expect(sheetBackLabel(rootRecipe, { ...labels, root: 'Voltar às receitas' })).toBe('Voltar às receitas')
})
