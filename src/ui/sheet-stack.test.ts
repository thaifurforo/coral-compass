import { expect, test } from 'vitest'
import {
  popSheet,
  pushItem,
  pushRecipe,
  sheetBackLabel,
  toggleGroup,
  topSheet,
  type SheetStack,
} from './sheet-stack.ts'

const labels = { recipe: 'Voltar à receita', item: 'Voltar à ficha', root: 'Voltar à busca' }

test('abrir uma ficha põe a nova no topo e mantém as de baixo', () => {
  const stack = pushItem(pushRecipe([], 'recipe-sushi'), 'cod')

  expect(stack).toEqual([
    { kind: 'recipe', id: 'recipe-sushi', openGroupId: null },
    { kind: 'item', id: 'cod' },
  ])
  expect(topSheet(stack)).toEqual({ kind: 'item', id: 'cod' })
})

test('voltar tira só a ficha do topo', () => {
  const stack: SheetStack = [
    { kind: 'item', id: 'rice' },
    { kind: 'recipe', id: 'recipe-sushi', openGroupId: 'any-fish' },
    { kind: 'item', id: 'cod' },
  ]

  expect(popSheet(stack)).toEqual([
    { kind: 'item', id: 'rice' },
    { kind: 'recipe', id: 'recipe-sushi', openGroupId: 'any-fish' },
  ])
  expect(popSheet([])).toEqual([])
  expect(topSheet([])).toBeNull()
})

test('reabrir a mesma receita por outro caminho começa com o grupo fechado e não mexe na anterior', () => {
  const first = toggleGroup(pushRecipe([], 'recipe-sushi'), 'any-fish')
  const second = pushRecipe(pushItem(first, 'cod'), 'recipe-sushi')

  expect(second[0]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openGroupId: 'any-fish' })
  expect(second[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openGroupId: null })
})

test('alternar grupo mexe só na receita do topo e abre ou fecha o mesmo grupo', () => {
  const stack: SheetStack = [
    { kind: 'recipe', id: 'recipe-sushi', openGroupId: 'any-fish' },
    { kind: 'item', id: 'cod' },
    { kind: 'recipe', id: 'recipe-sushi', openGroupId: null },
  ]

  const opened = toggleGroup(stack, 'any-fish')
  expect(opened[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openGroupId: 'any-fish' })
  expect(opened[0]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openGroupId: 'any-fish' })

  const closed = toggleGroup(opened, 'any-fish')
  expect(closed[2]).toEqual({ kind: 'recipe', id: 'recipe-sushi', openGroupId: null })
})

test('trocar para outro grupo da mesma receita substitui o aberto', () => {
  const stack: SheetStack = [{ kind: 'recipe', id: 'recipe-x', openGroupId: 'any-fish' }]

  expect(toggleGroup(stack, 'any-vegetable')).toEqual([
    { kind: 'recipe', id: 'recipe-x', openGroupId: 'any-vegetable' },
  ])
})

test('alternar grupo com ficha de item no topo ou pilha vazia não muda nada', () => {
  const onItem: SheetStack = [{ kind: 'item', id: 'cod' }]

  expect(toggleGroup(onItem, 'any-fish')).toEqual(onItem)
  expect(toggleGroup([], 'any-fish')).toEqual([])
})

test('o rótulo de voltar segue a ficha de baixo na pilha', () => {
  const onRecipeAboveRecipe: SheetStack = [
    { kind: 'recipe', id: 'recipe-sushi', openGroupId: null },
    { kind: 'item', id: 'cod' },
  ]
  expect(sheetBackLabel(onRecipeAboveRecipe, labels)).toBe('Voltar à receita')

  const recipeAboveItem: SheetStack = [
    { kind: 'item', id: 'rice' },
    { kind: 'recipe', id: 'recipe-sushi', openGroupId: null },
  ]
  expect(sheetBackLabel(recipeAboveItem, labels)).toBe('Voltar à ficha')

  const rootItem: SheetStack = [{ kind: 'item', id: 'rice' }]
  expect(sheetBackLabel(rootItem, labels)).toBe('Voltar à busca')
})

test('a ficha da raiz usa o rótulo atual da tela', () => {
  const rootRecipe: SheetStack = [{ kind: 'recipe', id: 'recipe-sushi', openGroupId: null }]
  expect(sheetBackLabel(rootRecipe, { ...labels, root: 'Voltar às receitas' })).toBe('Voltar às receitas')
})
