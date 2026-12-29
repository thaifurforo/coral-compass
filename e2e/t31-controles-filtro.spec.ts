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
  const field = control === 'type' ? 'type-filter' : control === 'group' ? 'group-filter' : 'sort'
  await page.locator(`#${screen}-${field}`).selectOption(value)
}

async function searchIds(page: Page) {
  return page
    .locator('.search-hit-row input[id^="search-quantity-"]')
    .evaluateAll((elements) => elements.map((element) => element.id.replace('search-quantity-', '')))
}

async function inventoryIds(page: Page) {
  return page
    .locator('.inventory-list input[id^="quantity-"]')
    .evaluateAll((elements) => elements.map((element) => element.id.replace('quantity-', '')))
}

async function optionValues(page: Page, selector: string) {
  return page.locator(`${selector} option`).evaluateAll((elements) =>
    elements.map((element) => (element as HTMLOptionElement).value),
  )
}

async function optionLabels(page: Page, selector: string) {
  return page.locator(`${selector} option`).allTextContents()
}

async function seedStock(page: Page) {
  await gotoTab(page, 'busca')
  await searchItem(page, '')
  await setListControl(page, 'search', 'type', 'all')
  await setListControl(page, 'search', 'group', 'all')
  for (const [itemId, quantity] of [
    ['turnip', '2'],
    ['banana', '4'],
    ['shrimp', '5'],
    ['amber', '1'],
    ['apple-jam', '3'],
  ] as const) {
    const input = page.locator(`#search-quantity-${itemId}`)
    await searchItem(page, itemId === 'turnip' ? 'nabo' : itemId === 'apple-jam' ? 'geleia de maçã' : itemId)
    await expect(input).toBeVisible()
    await input.fill(quantity)
    await input.blur()
    await expect(input).toHaveValue(quantity)
  }
  await searchItem(page, '')
}

test.describe('T-31 controles de filtro e ordenação', () => {
  test.describe.configure({ timeout: 120_000 })

  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('as duas telas mostram Tipo, Grupo de ingrediente e Ordenar com Todos, Sem tipo e Sem grupo', async ({
    page,
  }) => {
    await expect(page.getByLabel('Tipo', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Grupo de ingrediente', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Ordenar', { exact: true })).toBeVisible()
    await expect(page.locator('#search-type-filter')).not.toHaveAttribute('multiple', '')
    await expect(page.locator('#search-group-filter')).not.toHaveAttribute('multiple', '')

    const searchTypes = await optionValues(page, '#search-type-filter')
    expect(searchTypes[0]).toBe('all')
    expect(searchTypes).toContain('vegetable')
    expect(searchTypes.at(-1)).toBe('no-type')
    expect(await optionLabels(page, '#search-type-filter')).toEqual(
      expect.arrayContaining(['Todos', 'Sem tipo', 'Vegetal']),
    )

    const searchGroups = await optionValues(page, '#search-group-filter')
    expect(searchGroups[0]).toBe('all')
    expect(searchGroups).toContain('any-vegetable')
    expect(searchGroups.at(-1)).toBe('no-group')
    expect(await optionLabels(page, '#search-group-filter')).toEqual(
      expect.arrayContaining(['Todos', 'Sem grupo', 'Qualquer Vegetal', 'Qualquer gema']),
    )

    expect(await optionLabels(page, '#search-sort')).toEqual([
      'A a Z',
      'Z a A',
      'Quantidade crescente',
      'Quantidade decrescente',
      'Valor de venda crescente',
      'Valor de venda decrescente',
    ])

    await gotoTab(page, 'inventario')
    await expect(page.getByLabel('Tipo', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Grupo de ingrediente', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Ordenar', { exact: true })).toBeVisible()
    await expect(page.locator('#inventory-type-filter')).toHaveValue('all')
    await expect(page.locator('#inventory-group-filter')).toHaveValue('all')
    await expect(page.locator('#inventory-sort')).toHaveValue('name-asc')
    expect(await optionValues(page, '#inventory-type-filter')).toContain('no-type')
    expect(await optionValues(page, '#inventory-group-filter')).toContain('no-group')
  })

  test('aviso de pt-BR não aparece nos filtros confirmados e aparece no NPC pendente', async ({ page }) => {
    await page.route('**/catalog.json*', async (route) => {
      const response = await route.fetch()
      const catalog = await response.json()
      const ben = catalog.terms.find((term: { id: string }) => term.id === 'ben')
      ben.nameEn = 'Example NPC'
      ben.namePtBr = null
      ben.ptBrStatus = 'unconfirmed'
      delete ben.ptBrSourceId
      delete ben.ptBrReference
      await route.fulfill({ response, json: catalog })
    })
    await page.reload()
    await expect(
      page.getByText('Texto em pt-BR não confirmado. A tela mostra o nome em inglês.'),
    ).toHaveCount(0)
    await gotoTab(page, 'inventario')
    await expect(
      page.getByText('Texto em pt-BR não confirmado. A tela mostra o nome em inglês.'),
    ).toHaveCount(0)

    await gotoTab(page, 'presentes')
    await page.locator('#gift-npc').selectOption({ label: 'Example NPC' })
    await expect(
      page.getByText('Texto em pt-BR não confirmado. A tela mostra o nome em inglês.').first(),
    ).toBeVisible()

    await page.locator('#language-select').selectOption('en')
    await gotoTab(page, 'busca', 'en')
    await expect(page.getByLabel('Type', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Ingredient group', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Sort', { exact: true })).toBeVisible()
    expect(await optionLabels(page, '#search-type-filter')).toEqual(
      expect.arrayContaining(['All', 'No type']),
    )
    expect(await optionLabels(page, '#search-group-filter')).toEqual(
      expect.arrayContaining(['All', 'No group']),
    )
  })

  test('Todos, um tipo, Sem tipo, um grupo e Sem grupo restringem a Busca', async ({ page }) => {
    await searchItem(page, '')
    await setListControl(page, 'search', 'type', 'vegetable')
    let ids = await searchIds(page)
    expect(ids).toContain('turnip')
    expect(ids).not.toContain('shrimp')
    expect(ids).not.toContain('amber')

    await setListControl(page, 'search', 'type', 'fish')
    ids = await searchIds(page)
    expect(ids).toContain('shrimp')
    expect(ids).not.toContain('turnip')

    await setListControl(page, 'search', 'type', 'no-type')
    ids = await searchIds(page)
    expect(ids).toContain('amber')
    expect(ids).not.toContain('turnip')

    await setListControl(page, 'search', 'type', 'all')
    await setListControl(page, 'search', 'group', 'any-fish')
    ids = await searchIds(page)
    expect(ids).toContain('shrimp')
    expect(ids).not.toContain('turnip')

    await setListControl(page, 'search', 'group', 'no-group')
    await expect(page.locator('#search-quantity-turnip')).toHaveCount(0)
    await expect(page.locator('#search-quantity-apple-jam')).toBeVisible()

    await setListControl(page, 'search', 'group', 'all')
    ids = await searchIds(page)
    expect(ids).toEqual(expect.arrayContaining(['turnip', 'banana', 'shrimp', 'amber']))
  })

  test('nabo aparece em Any vegetable e em Any Organic; banana não tem dois tipos no catálogo publicado', async ({
    page,
  }) => {
    await searchItem(page, 'nabo')
    await setListControl(page, 'search', 'group', 'any-vegetable')
    expect(await searchIds(page)).toContain('turnip')

    await setListControl(page, 'search', 'group', 'any-organic')
    expect(await searchIds(page)).toContain('turnip')

    await searchItem(page, 'banana')
    await setListControl(page, 'search', 'group', 'all')
    await setListControl(page, 'search', 'type', 'fruit')
    expect(await searchIds(page)).toContain('banana')
    await setListControl(page, 'search', 'type', 'vegetable')
    expect(await searchIds(page)).not.toContain('banana')
  })

  test('busca, tipo, grupo e ordenação combinam; lista vazia por filtro não culpa o nome', async ({
    page,
  }) => {
    await searchItem(page, 'nabo')
    await setListControl(page, 'search', 'type', 'vegetable')
    await setListControl(page, 'search', 'group', 'any-vegetable')
    await setListControl(page, 'search', 'sort', 'name-desc')
    expect(await searchIds(page)).toContain('turnip')

    await setListControl(page, 'search', 'type', 'fish')
    await expect(page.getByText('Nenhum item corresponde aos filtros atuais.')).toBeVisible()
    await expect(page.getByText('Nenhum item com esse nome. Tente outro trecho.')).toHaveCount(0)

    await setListControl(page, 'search', 'type', 'all')
    await setListControl(page, 'search', 'group', 'any-fish')
    await expect(page.getByText('Nenhum item corresponde aos filtros atuais.')).toBeVisible()
    await expect(page.getByText('Nenhum item com esse nome. Tente outro trecho.')).toHaveCount(0)
  })

  test('Inventário combina filtro, ordena nos seis modos e mantém utensílios, máquinas e Domínio', async ({
    page,
  }) => {
    await seedStock(page)
    await gotoTab(page, 'inventario')
    await setListControl(page, 'inventory', 'type', 'all')
    await setListControl(page, 'inventory', 'group', 'all')

    await setListControl(page, 'inventory', 'sort', 'name-asc')
    const namesAsc = await page.locator('.inventory-list .inventory-open span').allTextContents()
    await setListControl(page, 'inventory', 'sort', 'name-desc')
    const namesDesc = await page.locator('.inventory-list .inventory-open span').allTextContents()
    expect(namesDesc).toEqual([...namesAsc].reverse())

    await setListControl(page, 'inventory', 'sort', 'quantity-asc')
    expect(await inventoryIds(page)).toEqual(['amber', 'turnip', 'apple-jam', 'banana', 'shrimp'])

    await setListControl(page, 'inventory', 'sort', 'quantity-desc')
    expect(await inventoryIds(page)).toEqual(['shrimp', 'banana', 'apple-jam', 'turnip', 'amber'])

    await setListControl(page, 'inventory', 'sort', 'sell-value-asc')
    const sellAsc = await inventoryIds(page)
    expect(sellAsc.indexOf('shrimp')).toBeLessThan(sellAsc.indexOf('turnip'))
    expect(sellAsc.at(-1)).toBe('apple-jam')

    await setListControl(page, 'inventory', 'sort', 'sell-value-desc')
    const sellDesc = await inventoryIds(page)
    expect(sellDesc.indexOf('amber')).toBeLessThan(sellDesc.indexOf('shrimp'))
    expect(sellDesc.at(-1)).toBe('apple-jam')

    await setListControl(page, 'inventory', 'sort', 'name-asc')
    await setListControl(page, 'inventory', 'type', 'fruit')
    expect(await inventoryIds(page)).toEqual(['banana'])
    await expect(page.getByRole('heading', { name: 'Utensílios', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Máquinas', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Domínio', level: 2 })).toBeVisible()

    await filterInventoryByName(page, 'nabo')
    await setListControl(page, 'inventory', 'type', 'fish')
    await expect(page.getByText('Nenhum item corresponde aos filtros atuais.')).toBeVisible()
    await expect(page.getByText('Nenhum item com esse nome. Tente outro trecho.')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Utensílios', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Máquinas', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Domínio', level: 2 })).toBeVisible()
  })

  test('reabrir o aplicativo devolve Todos, Todos e A a Z nas duas telas', async ({ page }) => {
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
  })
})
