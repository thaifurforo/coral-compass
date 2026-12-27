import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { DEFAULT_ITEM_LIST_CONTROLS } from '../service/item-list.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import {
  getItemListControls,
  resetItemListControls,
  setItemListControls,
} from './item-list-controls.ts'
import { searchItems } from './search-items.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

test('ao repor os controles volta Todos, Todos e A a Z', () => {
  setItemListControls({
    typeFilter: 'vegetable',
    groupFilter: 'any-organic',
    sort: 'sell-value-desc',
  })
  expect(getItemListControls()).not.toEqual(DEFAULT_ITEM_LIST_CONTROLS)

  resetItemListControls()
  expect(getItemListControls()).toEqual(DEFAULT_ITEM_LIST_CONTROLS)
})

test('startApp repõe os controles e a busca vem ordenada de A a Z', async () => {
  setItemListControls({
    typeFilter: 'no-type',
    groupFilter: 'no-group',
    sort: 'quantity-desc',
  })

  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  expect(started.ok).toBe(true)
  if (!started.ok) {
    return
  }

  expect(getItemListControls()).toEqual(DEFAULT_ITEM_LIST_CONTROLS)

  const search = searchItems({ query: '', language: 'en' })
  expect(search.status).toBe('results')
  expect(search.hits.length).toBeGreaterThan(0)

  const names = search.hits.map((hit) => hit.displayName.text)
  const sorted = [...names].sort((left, right) =>
    left.localeCompare(right, undefined, { sensitivity: 'base' }),
  )
  expect(names).toEqual(sorted)
})