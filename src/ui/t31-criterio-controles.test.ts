import { expect, test } from 'vitest'
import type { ItemListFilterOption } from '../runtime/item-list-options.ts'
import type { ItemListControls } from '../types/catalog.ts'
import { copy } from './copy.ts'
import {
  filterSelectsNeedPtBrWarning,
  inventoryEmptyListMessage,
  listFiltersActive,
  searchEmptyListMessage,
} from './item-list-ui.ts'

const defaultControls: ItemListControls = {
  typeFilter: 'all',
  groupFilter: 'all',
  sort: 'name-asc',
}

const confirmedType: ItemListFilterOption = {
  id: 'vegetable',
  displayName: { text: 'Vegetable', language: 'pt-BR', ptBrConfirmed: true, ptBrResolved: true },
}

const unconfirmedType: ItemListFilterOption = {
  id: 'fruit',
  displayName: { text: 'Fruit', language: 'pt-BR', ptBrConfirmed: false, ptBrResolved: false },
}

const unconfirmedGroup: ItemListFilterOption = {
  id: 'any-gem',
  displayName: { text: 'Any gem', language: 'pt-BR', ptBrConfirmed: false, ptBrResolved: false },
}

const searchCopy = {
  filterNoMatch: copy['pt-BR'].filterNoMatch,
  searchNoResult: copy['pt-BR'].searchNoResult,
}

const inventoryCopy = {
  filterNoMatch: copy['pt-BR'].filterNoMatch,
  inventorySearchNoResult: copy['pt-BR'].inventorySearchNoResult,
  inventoryEmpty: copy['pt-BR'].inventoryEmpty,
}

test('CA-PM-01.3 e CA-PM-01.18: rótulos dos controles seguem o idioma aprovado', () => {
  expect(copy['pt-BR'].filterType).toBe('Tipo')
  expect(copy['pt-BR'].filterIngredientGroup).toBe('Grupo de ingrediente')
  expect(copy['pt-BR'].filterAll).toBe('Todos')
  expect(copy['pt-BR'].filterNoType).toBe('Sem tipo')
  expect(copy['pt-BR'].filterNoGroup).toBe('Sem grupo')
  expect(copy['pt-BR'].sortLabel).toBe('Ordenar')

  expect(copy.en.filterType).toBe('Type')
  expect(copy.en.filterIngredientGroup).toBe('Ingredient group')
  expect(copy.en.filterAll).toBe('All')
  expect(copy.en.filterNoType).toBe('No type')
  expect(copy.en.filterNoGroup).toBe('No group')
  expect(copy.en.sortLabel).toBe('Sort')
})

test('CA-PM-01.3 falha: Todos do grupo reutiliza o mesmo texto do tipo, sem rótulo paralelo', () => {
  expect(copy['pt-BR'].filterAll).toBe(copy['pt-BR'].filterAll)
  expect(copy.en.filterAll).toBe('All')
  expect(copy['pt-BR'].filterIngredientGroup).not.toBe(copy['pt-BR'].filterType)
  expect(copy.en.filterIngredientGroup).not.toBe(copy.en.filterType)
})

test('CA-PM-01.9: as seis ordenações têm texto em pt-BR e em inglês', () => {
  expect(copy['pt-BR'].sortNameAsc).toBe('A a Z')
  expect(copy['pt-BR'].sortNameDesc).toBe('Z a A')
  expect(copy['pt-BR'].sortQuantityAsc).toBe('Quantidade crescente')
  expect(copy['pt-BR'].sortQuantityDesc).toBe('Quantidade decrescente')
  expect(copy['pt-BR'].sortSellValueAsc).toBe('Valor de venda crescente')
  expect(copy['pt-BR'].sortSellValueDesc).toBe('Valor de venda decrescente')

  expect(copy.en.sortNameAsc).toBe('A to Z')
  expect(copy.en.sortNameDesc).toBe('Z to A')
  expect(copy.en.sortQuantityAsc).toBe('Quantity, low to high')
  expect(copy.en.sortQuantityDesc).toBe('Quantity, high to low')
  expect(copy.en.sortSellValueAsc).toBe('Sell value, low to high')
  expect(copy.en.sortSellValueDesc).toBe('Sell value, high to low')
})

test('CA-PM-01.2 e CA-PM-01.17: aviso de pt-BR aparece só com opção não confirmada', () => {
  expect(filterSelectsNeedPtBrWarning('pt-BR', [unconfirmedType], [])).toBe(true)
  expect(filterSelectsNeedPtBrWarning('pt-BR', [], [unconfirmedGroup])).toBe(true)
  expect(copy['pt-BR'].ptBrUnconfirmed).toBe(
    'Texto em pt-BR não confirmado. A tela mostra o nome em inglês.',
  )
})

test('CA-PM-01.2 falha: inglês e opção confirmada não pedem o aviso dos filtros', () => {
  expect(filterSelectsNeedPtBrWarning('en', [unconfirmedType], [unconfirmedGroup])).toBe(false)
  expect(filterSelectsNeedPtBrWarning('pt-BR', [confirmedType], [])).toBe(false)
})

test('CA-PM-01.2 limite: lista vazia de opções em pt-BR não inventa aviso', () => {
  expect(filterSelectsNeedPtBrWarning('pt-BR', [], [])).toBe(false)
})

test('lista vazia por filtro usa a mensagem de filtro, inclusive com nome preenchido', () => {
  expect(listFiltersActive({ ...defaultControls, typeFilter: 'fish' })).toBe(true)
  expect(searchEmptyListMessage(true, searchCopy)).toBe(copy['pt-BR'].filterNoMatch)
  expect(inventoryEmptyListMessage(true, true, inventoryCopy)).toBe(copy['pt-BR'].filterNoMatch)
  expect(searchEmptyListMessage(true, searchCopy)).not.toBe(copy['pt-BR'].searchNoResult)
  expect(inventoryEmptyListMessage(true, true, inventoryCopy)).not.toBe(
    copy['pt-BR'].inventorySearchNoResult,
  )
})

test('lista vazia falha: sem filtro ativo, a busca e o inventário culpam o nome inexistente', () => {
  expect(listFiltersActive(defaultControls)).toBe(false)
  expect(searchEmptyListMessage(false, searchCopy)).toBe(copy['pt-BR'].searchNoResult)
  expect(inventoryEmptyListMessage(false, true, inventoryCopy)).toBe(
    copy['pt-BR'].inventorySearchNoResult,
  )
})

test('lista vazia limite: Sem tipo e Sem grupo contam como filtro ativo; só ordenar não conta', () => {
  expect(listFiltersActive({ ...defaultControls, typeFilter: 'no-type' })).toBe(true)
  expect(listFiltersActive({ ...defaultControls, groupFilter: 'no-group' })).toBe(true)
  expect(listFiltersActive({ ...defaultControls, sort: 'sell-value-desc' })).toBe(false)
  expect(inventoryEmptyListMessage(false, false, inventoryCopy)).toBe(copy['pt-BR'].inventoryEmpty)
  expect(inventoryEmptyListMessage(true, false, inventoryCopy)).toBe(copy['pt-BR'].filterNoMatch)
})
