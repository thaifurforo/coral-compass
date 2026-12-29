import { expect, test } from 'vitest'
import type { CatalogDocument, CatalogRecipe, GameTerm } from '../types/catalog.ts'
import { resolveUnlockName } from './unlock-name.ts'

const term = (fields: Partial<GameTerm>): GameTerm => ({
  id: 'unlock-lab',
  kind: 'unlock',
  nameEn: 'Lings Lab',
  namePtBr: null,
  ptBrStatus: 'unconfirmed',
  sourceId: 'wiki-crafting',
  ...fields,
})

const recipe = (fields: Partial<CatalogRecipe> = {}): CatalogRecipe => ({
  id: 'recipe-auto-seed',
  termId: 'recipe-auto-seed',
  kind: 'crafting',
  utensilId: null,
  outputItemId: 'auto-seed',
  outputQuantity: 1,
  unlockKind: 'lab',
  unlockText: 'Lings Lab',
  unlockTermId: 'unlock-lab',
  ...fields,
})

function catalogWith(terms: GameTerm[]): CatalogDocument {
  return { terms, masteries: [{ id: 'catching', termId: 'catching' }] } as unknown as CatalogDocument
}

test('termo confirmado aparece em pt-BR e o original aparece em inglês', () => {
  const catalog = catalogWith([term({ namePtBr: 'Texto de teste', ptBrStatus: 'confirmed' })])

  expect(resolveUnlockName(catalog, recipe(), 'pt-BR')).toEqual({
    text: 'Texto de teste',
    language: 'pt-BR',
    ptBrConfirmed: true,
    ptBrResolved: true,
  })
  expect(resolveUnlockName(catalog, recipe(), 'en')?.text).toBe('Lings Lab')
})

test('termo pendente mostra o original sem confirmar pt-BR', () => {
  expect(resolveUnlockName(catalogWith([term({})]), recipe(), 'pt-BR')).toEqual({
    text: 'Lings Lab',
    language: 'pt-BR',
    ptBrConfirmed: false,
    ptBrResolved: false,
  })
})

test('sem termo, vale o texto original e, na falta dele, o tipo do desbloqueio', () => {
  const catalog = catalogWith([])
  const pending = { language: 'pt-BR', ptBrConfirmed: false, ptBrResolved: false }

  expect(resolveUnlockName(catalog, recipe({ unlockTermId: undefined }), 'pt-BR')).toEqual({ text: 'Lings Lab', ...pending })
  expect(resolveUnlockName(catalog, recipe(), 'pt-BR')).toEqual({ text: 'Lings Lab', ...pending })
  expect(resolveUnlockName(catalog, recipe({ unlockTermId: undefined, unlockText: null }), 'pt-BR')).toEqual({ text: 'lab', ...pending })
})

test('Domínio continua composto com o nível, mesmo com termo de desbloqueio', () => {
  const catalog = catalogWith([
    term({}),
    term({ id: 'catching', kind: 'mastery', nameEn: 'Catching', namePtBr: 'Captura', ptBrStatus: 'confirmed' }),
  ])
  const mastery = recipe({ unlockKind: 'mastery', unlockMasteryId: 'catching', unlockLevel: 3 })

  expect(resolveUnlockName(catalog, mastery, 'pt-BR')?.text).toBe('Captura 3')
  expect(resolveUnlockName(catalog, mastery, 'pt-BR')?.ptBrResolved).toBe(true)
  expect(resolveUnlockName(catalog, mastery, 'en')?.text).toBe('Catching 3')
})

test('receita de cozinha e de processamento não têm desbloqueio', () => {
  for (const kind of ['cooking', 'processing']) {
    expect(resolveUnlockName(catalogWith([term({})]), recipe({ kind }), 'pt-BR')).toBeNull()
  }
})
