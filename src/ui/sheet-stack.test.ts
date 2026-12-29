import { expect, test } from 'vitest'
import {
  popSheet,
  pushItem,
  pushRecipe,
  sheetBackLabel,
  toggleGroupRow,
  topSheet,
  type SheetStack,
} from './sheet-stack.ts'

const labels = { recipe: 'Voltar à receita', item: 'Voltar à ficha', root: 'Voltar à busca' }

test('abrir uma ficha põe a nova no topo e mantém as de baixo', () => {
  const stack = pushItem(pushRecipe([], 'recipe-sushi'), 'cod')

  expect(stack).toEqual([
    { kind: 'recipe', id: 'recipe-sushi', openRow: null },
    { kind: 'item', id: 'cod' },
  ])
  expect(topSheet(stack)).toEqual({ kind: 'item', id: 'cod' })
})

test('voltar tira só a ficha do topo', () => {
  const stack: SheetStack = [
    { kind: 'item', id: 'rice' },
    { kind: 'recipe', id: 'recipe-sushi', openRow: 2 },
    { kind: 'item', id: 'cod' },
  ]

  expect(popSheet(stack)).toEqual([
    { kind: 'item', id: 'rice' },
    { kind: 'recipe', id: 'recipe-sushi', openRow: 2 },
  ])
  expect(popSheet([])).toEqual([])
  expect(topSheet([])).toBeNull()
})

test('reabrir a mesma receita por outro caminho começa com a lista fechada e não mexe na anterior', () => {
  const first = toggleGroupRow(pushRecipe([], 'recipe-sushi'), 2)
  const second = pushRecipe(pushItem(first, 'cod'), 'recipe-sushi')

  expect(second[0]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: 2 })
  expect(second[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: null })
})

test('alternar a linha mexe só na receita do topo e abre ou fecha a mesma linha', () => {
  const stack: SheetStack = [
    { kind: 'recipe', id: 'recipe-sushi', openRow: 2 },
    { kind: 'item', id: 'cod' },
    { kind: 'recipe', id: 'recipe-sushi', openRow: null },
  ]

  const opened = toggleGroupRow(stack, 3)
  expect(opened[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: 3 })
  expect(opened[0]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: 2 })

  const closed = toggleGroupRow(opened, 3)
  expect(closed[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: null })
  expect(closed[0]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openRow: 2 })
})

test('duas linhas do mesmo grupo na mesma receita são listas independentes', () => {
  const tart: SheetStack = [{ kind: 'recipe', id: 'recipe-fruit-tart', openRow: null }]

  const firstOpen = toggleGroupRow(tart, 2)
  expect(firstOpen).toEqual([{ kind: 'recipe', id: 'recipe-fruit-tart', openRow: 2 }])

  expect(toggleGroupRow(firstOpen, 3)).toEqual([{ kind: 'recipe', id: 'recipe-fruit-tart', openRow: 3 }])
})

test('alternar linha com ficha de item no topo ou pilha vazia não muda nada', () => {
  const onItem: SheetStack = [{ kind: 'item', id: 'cod' }]

  expect(toggleGroupRow(onItem, 2)).toEqual(onItem)
  expect(toggleGroupRow([], 2)).toEqual([])
})

test('o rótulo de voltar segue a ficha de baixo na pilha', () => {
  const onRecipeAboveRecipe: SheetStack = [
    { kind: 'recipe', id: 'recipe-sushi', openRow: null },
    { kind: 'item', id: 'cod' },
  ]
  expect(sheetBackLabel(onRecipeAboveRecipe, labels)).toBe('Voltar à receita')

  const recipeAboveItem: SheetStack = [
    { kind: 'item', id: 'rice' },
    { kind: 'recipe', id: 'recipe-sushi', openRow: null },
  ]
  expect(sheetBackLabel(recipeAboveItem, labels)).toBe('Voltar à ficha')

  const rootItem: SheetStack = [{ kind: 'item', id: 'rice' }]
  expect(sheetBackLabel(rootItem, labels)).toBe('Voltar à busca')
})

test('a ficha da raiz usa o rótulo atual da tela', () => {
  const rootRecipe: SheetStack = [{ kind: 'recipe', id: 'recipe-sushi', openRow: null }]
  expect(sheetBackLabel(rootRecipe, { ...labels, root: 'Voltar às receitas' })).toBe('Voltar às receitas')
})
