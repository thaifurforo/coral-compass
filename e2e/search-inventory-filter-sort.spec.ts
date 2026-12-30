import { expect, test, type Page } from '@playwright/test'
import {
  filterInventoryByName,
  gotoTab,
  openApp,
  resetPlayerState,
  searchItem,
} from './support.ts'

async function setListControl(
  page: Page,
  screen: 'search' | 'inventory',
  control: 'type' | 'group' | 'sort',
  value: string,
) {
  const field =
    control === 'type' ? 'type-filter' : control === 'group' ? 'group-filter' : 'sort'
  await page.locator(`#${screen}-${field}`).selectOption(value)
}

async function searchStockIds(page: Page) {
  return page
    .locator('.search-hit-row input[id^="search-quantity-"]')
    .evaluateAll((elements) => elements.map((element) => element.id.replace('search-quantity-', '')))
}

async function inventoryStockIds(page: Page) {
  return page
    .locator('.inventory-list input[id^="quantity-"]')
    .evaluateAll((elements) => elements.map((element) => element.id.replace('quantity-', '')))
}

async function setSearchQuantityById(page: Page, itemId: string, value: string) {
  const input = page.locator(`#search-quantity-${itemId}`)
  await input.scrollIntoViewIfNeeded()
  await expect(input).toBeVisible()
  await input.fill(value)
  await input.blur()
  await expect(input).toHaveValue(value)
}

async function seedInventoryStock(page: Page) {
  await gotoTab(page, 'busca')
  await searchItem(page, '')
  await setListControl(page, 'search', 'type', 'all')
  await setListControl(page, 'search', 'group', 'all')
  await setListControl(page, 'search', 'sort', 'name-asc')
  await setSearchQuantityById(page, 'turnip', '2')
  await setSearchQuantityById(page, 'banana', '4')
  await setSearchQuantityById(page, 'shrimp', '5')
  await setSearchQuantityById(page, 'amber', '1')
}

test.describe('filtro e ordenação na busca e no inventário', () => {
  test.describe.configure({ timeout: 120_000 })

  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
    await expect(page.locator('#search-type-filter')).toHaveValue('all')
    await expect(page.locator('#search-group-filter')).toHaveValue('all')
    await expect(page.locator('#search-sort')).toHaveValue('name-asc')
  })

  test('controles visíveis, filtros, ordenações, combinação, dois grupos e reabertura', async ({
    page,
  }) => {
    await expect(page.getByLabel('Tipo', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Grupo de ingrediente', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Ordenar', { exact: true })).toBeVisible()
    await expect(
      page.getByText('Texto em pt-BR não confirmado. A tela mostra o nome em inglês.'),
    ).toHaveCount(69)

    await gotoTab(page, 'inventario')
    await expect(page.locator('#inventory-type-filter')).toHaveValue('all')
    await expect(page.getByLabel('Tipo', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Grupo de ingrediente', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Ordenar', { exact: true })).toBeVisible()
    await expect(
      page.getByText('Texto em pt-BR não confirmado. A tela mostra o nome em inglês.'),
    ).toHaveCount(0)

    await seedInventoryStock(page)

    await gotoTab(page, 'busca')
    await searchItem(page, '')
    await setListControl(page, 'search', 'type', 'vegetable')
    await setListControl(page, 'search', 'group', 'any-fish')
    await expect(page.getByText('Nenhum item corresponde aos filtros atuais.')).toBeVisible()
    await expect(page.getByText('Nenhum item com esse nome. Tente outro trecho.')).toHaveCount(0)

    await setListControl(page, 'search', 'group', 'all')
    await setListControl(page, 'search', 'type', 'vegetable')
    let ids = await searchStockIds(page)
    expect(ids).toContain('turnip')
    expect(ids).not.toContain('shrimp')

    await setListControl(page, 'search', 'type', 'fish')
    ids = await searchStockIds(page)
    expect(ids).toContain('shrimp')
    expect(ids).not.toContain('turnip')

    await setListControl(page, 'search', 'type', 'no-type')
    ids = await searchStockIds(page)
    expect(ids).toContain('amber')
    expect(ids).not.toContain('turnip')

    await setListControl(page, 'search', 'type', 'all')
    await setListControl(page, 'search', 'group', 'any-fish')
    ids = await searchStockIds(page)
    expect(ids).toContain('shrimp')
    expect(ids).not.toContain('turnip')

    await setListControl(page, 'search', 'group', 'any-organic')
    ids = await searchStockIds(page)
    expect(ids).toContain('banana')
    expect(ids).toContain('turnip')
    expect(ids).toContain('shrimp')

    await setListControl(page, 'search', 'group', 'any-fruit')
    ids = await searchStockIds(page)
    expect(ids).toContain('banana')
    expect(ids).not.toContain('turnip')

    await setListControl(page, 'search', 'group', 'no-group')
    await expect(page.locator('#search-quantity-turnip')).toHaveCount(0)
    await expect(page.locator('#search-quantity-apple-jam')).toBeVisible()

    await setListControl(page, 'search', 'group', 'all')
    await searchItem(page, 'nabo')
    await setListControl(page, 'search', 'type', 'vegetable')
    ids = await searchStockIds(page)
    expect(ids).toEqual(expect.arrayContaining(['turnip']))
    expect(ids).not.toContain('shrimp')

    await setListControl(page, 'search', 'type', 'fish')
    await expect(page.getByText('Nenhum item corresponde aos filtros atuais.')).toBeVisible()
    await expect(page.getByText('Nenhum item com esse nome. Tente outro trecho.')).toHaveCount(0)

    await setListControl(page, 'search', 'type', 'all')
    await setListControl(page, 'search', 'group', 'any-fish')
    await expect(page.getByText('Nenhum item corresponde aos filtros atuais.')).toBeVisible()
    await expect(page.getByText('Nenhum item com esse nome. Tente outro trecho.')).toHaveCount(0)
    await setListControl(page, 'search', 'group', 'all')

    await gotoTab(page, 'inventario')
    await setListControl(page, 'inventory', 'type', 'all')
    await setListControl(page, 'inventory', 'group', 'all')
    await setListControl(page, 'inventory', 'sort', 'name-asc')
    const namesAsc = await page
      .locator('.inventory-list .inventory-open span')
      .allTextContents()
    await setListControl(page, 'inventory', 'sort', 'name-desc')
    const namesDesc = await page
      .locator('.inventory-list .inventory-open span')
      .allTextContents()
    expect(namesDesc).toEqual([...namesAsc].reverse())

    await setListControl(page, 'inventory', 'sort', 'quantity-asc')
    expect(await inventoryStockIds(page)).toEqual(['amber', 'turnip', 'banana', 'shrimp'])

    await setListControl(page, 'inventory', 'sort', 'quantity-desc')
    expect(await inventoryStockIds(page)).toEqual(['shrimp', 'banana', 'turnip', 'amber'])

    await setListControl(page, 'inventory', 'sort', 'sell-value-asc')
    const sellAsc = await inventoryStockIds(page)
    expect(sellAsc.indexOf('shrimp')).toBeLessThan(sellAsc.indexOf('turnip'))

    await setListControl(page, 'inventory', 'sort', 'sell-value-desc')
    const sellDesc = await inventoryStockIds(page)
    expect(sellDesc.indexOf('turnip')).toBeLessThan(sellDesc.indexOf('shrimp'))

    await setListControl(page, 'inventory', 'type', 'vegetable')
    await setListControl(page, 'inventory', 'group', 'any-fish')
    await expect(page.getByText('Nenhum item corresponde aos filtros atuais.')).toBeVisible()
    await expect(page.getByText('Nenhum item no inventário. Informe a quantidade na Busca.')).toHaveCount(0)

    await setListControl(page, 'inventory', 'group', 'all')
    await setListControl(page, 'inventory', 'type', 'all')
    await filterInventoryByName(page, 'nabo')
    await setListControl(page, 'inventory', 'type', 'fish')
    await expect(page.getByText('Nenhum item corresponde aos filtros atuais.')).toBeVisible()
    await expect(page.getByText('Nenhum item com esse nome. Tente outro trecho.')).toHaveCount(0)

    await filterInventoryByName(page, '')
    await setListControl(page, 'inventory', 'type', 'all')
    await setListControl(page, 'inventory', 'type', 'fruit')
    expect(await inventoryStockIds(page)).toEqual(['banana'])
    await expect(page.getByRole('heading', { name: 'Utensílios', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Máquinas', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Domínio', level: 2 })).toBeVisible()

    await gotoTab(page, 'busca')
    await setListControl(page, 'search', 'type', 'no-type')
    await setListControl(page, 'search', 'group', 'no-group')
    await setListControl(page, 'search', 'sort', 'quantity-desc')
    await page.reload()
    await openApp(page)
    await expect(page.locator('#search-type-filter')).toHaveValue('all')
    await expect(page.locator('#search-group-filter')).toHaveValue('all')
    await expect(page.locator('#search-sort')).toHaveValue('name-asc')
    await gotoTab(page, 'inventario')
    await expect(page.locator('#inventory-type-filter')).toHaveValue('all')
    await expect(page.locator('#inventory-group-filter')).toHaveValue('all')
    await expect(page.locator('#inventory-sort')).toHaveValue('name-asc')

    await gotoTab(page, 'busca')
    await page.locator('#language-select').selectOption('en')
    await expect(page.getByRole('heading', { name: 'Search item', level: 1 })).toBeVisible()
    await expect(page.getByLabel('Type', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Ingredient group', { exact: true })).toBeVisible()
    await setListControl(page, 'search', 'type', 'vegetable')
    await setListControl(page, 'search', 'group', 'any-fish')
    await expect(page.getByText('No item matches the current filters.')).toBeVisible()

    await gotoTab(page, 'inventario', 'en')
    await expect(page.getByLabel('Type', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Ingredient group', { exact: true })).toBeVisible()
    await setListControl(page, 'inventory', 'type', 'vegetable')
    await setListControl(page, 'inventory', 'group', 'any-fish')
    await expect(page.getByText('No item matches the current filters.')).toBeVisible()
  })
})
