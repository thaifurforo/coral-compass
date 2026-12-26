import { expect, test } from 'vitest'
import {
  CATALOG_PUBLIC_BASE,
  PAGES_BASE_PATH,
  PERSONAL_EXPORT_FILE_NAME,
  PERSONAL_STORAGE_KEY,
  PREVIEW_PAGES_BASE_PATH,
  PUBLIC_BASE_URL,
  personalStorageKey,
} from './app.ts'

test('o caminho público do catálogo segue a base do aplicativo', () => {
  expect(PUBLIC_BASE_URL.endsWith('/')).toBe(true)
  expect(CATALOG_PUBLIC_BASE).toBe(`${PUBLIC_BASE_URL}catalog`)
})

test('a publicação no GitHub Pages usa o caminho do repositório', () => {
  expect(PAGES_BASE_PATH).toBe('/coral-compass/')
  expect(PREVIEW_PAGES_BASE_PATH).toBe('/coral-compass/preview/')
})

test('o ambiente local e o de produção usam a chave pessoal de produção', () => {
  expect(PERSONAL_STORAGE_KEY).toBe('coral-compass.player-state')
  expect(personalStorageKey('/')).toBe('coral-compass.player-state')
  expect(personalStorageKey(PAGES_BASE_PATH)).toBe('coral-compass.player-state')
})

test('o preview no mesmo Pages usa outra chave pessoal', () => {
  expect(personalStorageKey(PREVIEW_PAGES_BASE_PATH)).toBe('coral-compass.preview.player-state')
})

test('o arquivo de exportação pessoal tem nome fixo e não entra no repositório', () => {
  expect(PERSONAL_EXPORT_FILE_NAME).toBe('coral-compass-export.json')
})
