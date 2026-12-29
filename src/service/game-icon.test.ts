import { readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import type { CatalogDocument, GameIcon } from '../types/catalog.ts'
import { resolveGameIcon } from './game-icon.ts'

const informedTurnip: GameIcon = {
  termId: 'turnip',
  assetPath: 'icons/turnip.png',
  iconStatus: 'informed',
  sourceId: 'wiki-turnip',
}

const missingIcon: GameIcon = {
  termId: 'unknown-item',
  iconStatus: 'missing',
}

test('ícone informado devolve o caminho publicado com o catálogo', () => {
  const resolved = resolveGameIcon('turnip', [informedTurnip])

  expect(resolved.status).toBe('informed')
  if (resolved.status !== 'informed') {
    return
  }
  expect(resolved.path).toBe('/catalog/icons/turnip.png')
})

test('ícone ausente devolve missing e sem caminho', () => {
  const resolved = resolveGameIcon('unknown-item', [missingIcon])

  expect(resolved).toEqual({ status: 'missing' })
})

test('termo sem ícone no catálogo devolve missing', () => {
  const resolved = resolveGameIcon('turnip', [])

  expect(resolved).toEqual({ status: 'missing' })
})

test('catálogo publicado: item, receita e grupo usam a imagem publicada', () => {
  const { icons, terms } = JSON.parse(readFileSync('catalog/catalog.json', 'utf8')) as CatalogDocument

  expect(resolveGameIcon('glue-trap', icons)).toEqual({ status: 'informed', path: '/catalog/icons/glue-trap.png' })
  expect(resolveGameIcon('recipe-glue-trap', icons)).toEqual(resolveGameIcon('glue-trap', icons))
  expect(resolveGameIcon('any-flower', icons)).toEqual({ status: 'informed', path: '/catalog/icons/any-flower.png' })
  expect(resolveGameIcon('any-gem', icons)).toEqual({ status: 'informed', path: '/catalog/icons/any-gem.png' })
  const awaitingIcons = terms.filter((term) => term.sourceId?.startsWith('wiki-presente-')).map(({ id }) => id)
  expect(icons.filter((icon) => icon.iconStatus === 'missing').map(({ termId }) => termId)).toEqual(awaitingIcons)
  expect(resolveGameIcon('feather', icons)).toEqual({ status: 'missing' })
})
