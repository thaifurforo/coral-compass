import { expect, test } from 'vitest'
import type { ItemListFilterOption } from '../runtime/item-list-options.ts'
import type { ItemListControls } from '../types/catalog.ts'
import {
  filterSelectsNeedPtBrWarning,
  inventoryEmptyListMessage,
  inventoryHasStock,
  listFiltersActive,
  searchEmptyListMessage,
} from './item-list-ui.ts'

const defaultControls: ItemListControls = {
  typeFilter: 'all',
  groupFilter: 'all',
  sort: 'name-asc',
}

const confirmedOption: ItemListFilterOption = {
  id: 'vegetable',
  displayName: { text: 'Legume', language: 'pt-BR', ptBrConfirmed: true, ptBrResolved: true },
}

const unconfirmedOption: ItemListFilterOption = {
  id: 'fruit',
  displayName: { text: 'Fruit', language: 'pt-BR', ptBrConfirmed: false, ptBrResolved: false },
}

test('filtros ativos quando tipo ou grupo não é Todos', () => {
  expect(listFiltersActive(defaultControls)).toBe(false)
  expect(
    listFiltersActive({ ...defaultControls, typeFilter: 'vegetable' }),
  ).toBe(true)
  expect(
    listFiltersActive({ ...defaultControls, groupFilter: 'any-fish' }),
  ).toBe(true)
})

test('aviso de pt-BR não confirmado nos seletores só em pt-BR com opção pendente', () => {
  expect(filterSelectsNeedPtBrWarning('en', [unconfirmedOption], [])).toBe(false)
  expect(filterSelectsNeedPtBrWarning('pt-BR', [confirmedOption], [])).toBe(false)
  expect(filterSelectsNeedPtBrWarning('pt-BR', [unconfirmedOption], [])).toBe(true)
  expect(filterSelectsNeedPtBrWarning('pt-BR', [], [unconfirmedOption])).toBe(true)
})

test('inventário tem estoque quando alguma quantidade é positiva', () => {
  expect(inventoryHasStock({})).toBe(false)
  expect(inventoryHasStock({ turnip: 0 })).toBe(false)
  expect(inventoryHasStock({ turnip: 2 })).toBe(true)
})

const searchEmptyCopy = {
  filterNoMatch: 'filtros',
  searchNoResult: 'nome',
}

const inventoryEmptyCopy = {
  filterNoMatch: 'filtros',
  inventorySearchNoResult: 'nome',
  inventoryEmpty: 'vazio',
}

test('mensagem vazia na busca prioriza filtros ativos sobre busca por nome', () => {
  expect(searchEmptyListMessage(false, searchEmptyCopy)).toBe('nome')
  expect(searchEmptyListMessage(true, searchEmptyCopy)).toBe('filtros')
})

test('mensagem vazia no inventário prioriza filtros, depois nome e por último inventário vazio', () => {
  expect(inventoryEmptyListMessage(true, true, inventoryEmptyCopy)).toBe('filtros')
  expect(inventoryEmptyListMessage(true, false, inventoryEmptyCopy)).toBe('filtros')
  expect(inventoryEmptyListMessage(false, true, inventoryEmptyCopy)).toBe('nome')
  expect(inventoryEmptyListMessage(false, false, inventoryEmptyCopy)).toBe('vazio')
})
