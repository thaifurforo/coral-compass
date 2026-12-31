import { expect, test } from 'vitest'
import { copy } from './copy.ts'

test('o subtítulo acompanha o idioma da interface', () => {
  expect(copy['pt-BR'].subtitle).toBe('Consulta de Coral Island')
  expect(copy.en.subtitle).toBe('Coral Island lookup')
})

test('os textos fixos pt-BR não usam Town Rank nem submarina', () => {
  for (const text of Object.values(copy['pt-BR'])) {
    expect(text).not.toMatch(/town rank|submarina/i)
  }
})

test('arquivo inválido usa a mensagem de estado mantido', () => {
  expect(copy['pt-BR'].invalidImport).toBe('Arquivo inválido. O estado atual foi mantido.')
  expect(copy['pt-BR'].downloadCopy).toBe('Baixar cópia')
  expect(copy['pt-BR'].clearState).toBe('Limpar estado')
})

test('os estados da busca acompanham o idioma da interface', () => {
  expect(copy['pt-BR'].searchHint).toContain('primeira letra')
  expect(copy.en.searchHint).toContain('first letter')
  expect(copy['pt-BR'].searchNoResult).toBe('Nenhum item com esse nome. Tente outro trecho.')
  expect(copy.en.searchNoResult).toBe('No item with that name. Try another snippet.')
})

test('o inventário vazio acompanha o idioma da interface', () => {
  expect(copy['pt-BR'].inventoryEmpty).toBe('Nenhum item no inventário. Informe a quantidade na Busca.')
  expect(copy.en.inventoryEmpty).toBe('No item in the inventory. Enter the quantity in Search.')
  expect(copy['pt-BR'].inventoryHint).toContain('estoque')
})

test('a busca do inventário acompanha o idioma da interface', () => {
  expect(copy['pt-BR'].inventorySearch).toBe('Nome do item')
  expect(copy['pt-BR'].inventorySearchNoResult).toBe('Nenhum item com esse nome. Tente outro trecho.')
  expect(copy.en.inventorySearchNoResult).toBe('No item with that name. Try another snippet.')
})

test('os estados de receita acompanham o idioma da interface', () => {
  expect(copy['pt-BR'].recipesNoneReady).toBe('Nenhuma receita pronta com o inventário atual.')
  expect(copy['pt-BR'].recipesNoResult).toBe('Nenhuma receita desse tipo com esse filtro.')
  expect(copy.en.recipesNoneReady).toBe('No recipe is ready with the current inventory.')
  expect(copy.en.recipesNoResult).toBe('No recipe of that type with this filter.')
})

test('os textos de filtro e ordenação acompanham o idioma da interface', () => {
  expect(copy['pt-BR'].filterType).toBe('Tipo')
  expect(copy['pt-BR'].filterIngredientGroup).toBe('Grupo de ingrediente')
  expect(copy['pt-BR'].filterAll).toBe('Todos')
  expect(copy['pt-BR'].filterNoType).toBe('Sem tipo')
  expect(copy['pt-BR'].filterNoGroup).toBe('Sem grupo')
  expect(copy['pt-BR'].sortLabel).toBe('Ordenar')
  expect(copy['pt-BR'].sortNameAsc).toBe('A a Z')
  expect(copy.en.filterIngredientGroup).toBe('Ingredient group')
  expect(copy.en.filterNoGroup).toBe('No group')
  expect(copy.en.sortSellValueDesc).toBe('Sell value, high to low')
  expect(copy['pt-BR'].filterNoMatch).toBe('Nenhum item corresponde aos filtros atuais.')
  expect(copy.en.filterNoMatch).toBe('No item matches the current filters.')
})

test('os textos de museu, templo e preferência acompanham o idioma da interface', () => {
  expect(copy['pt-BR'].museumCannotDonate).toBe('Este item não pode ser doado no museu.')
  expect(copy['pt-BR'].markOffering).toBe('Marcar oferta')
  expect(copy['pt-BR'].preferenceNone).toBe('Sem preferência')
  expect(copy.en.museumCanDonate).toBe('This item can be donated to the museum.')
  expect(copy.en.templeNone).toBe('This item is not used in a temple offering.')
})

test('texto igual nos dois idiomas é intencional', () => {
  const intentional = ['portuguese', 'english', 'giftNpcLabel']
  const keys = Object.keys(copy.en) as Array<keyof typeof copy.en>

  expect(Object.keys(copy['pt-BR']).sort()).toEqual([...keys].sort())
  expect(keys.filter((key) => copy.en[key] === copy['pt-BR'][key]).sort()).toEqual(
    intentional.sort(),
  )
})
