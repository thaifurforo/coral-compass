import { expect, test } from '@playwright/test'
import { gotoTab, openApp, PLAYER_STATE_STORAGE_KEY, resetPlayerState, setTurnipQuantityFromSearch } from './support.ts'

test('aplicar data após alterar estoque e preferência mantém o estado da sessão e o gravado', async ({ page }) => {
  await resetPlayerState(page)
  await openApp(page)
  await setTurnipQuantityFromSearch(page, '3')
  await page.getByRole('button', { name: 'Vender', exact: true }).click()
  const before = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), PLAYER_STATE_STORAGE_KEY)
  expect(before).toMatchObject({ inventory: { turnip: 3 }, preferences: { turnip: 'sell' } })

  await gotoTab(page, 'calendario')
  await page.getByLabel('Dia').fill('20')
  await page.getByLabel('Ano').fill('1')
  await page.getByRole('button', { name: 'Atualizar calendário' }).click()
  const after = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), PLAYER_STATE_STORAGE_KEY)
  expect(after).toEqual({ ...before, day: 20, season: 'spring', year: 1, townRank: 'F' })

  await gotoTab(page, 'inventario')
  await expect(page.locator('#quantity-turnip')).toHaveValue('3')
  await gotoTab(page, 'busca')
  await page.locator('#item-name').fill('Turnip')
  await page.locator('.search-result').filter({ has: page.locator('.search-result-name', { hasText: /^Nabo$/ }) }).click()
  await expect(page.getByRole('button', { name: 'Vender', exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('ingrediente repetido conserva o erro da segunda linha ao trocar o idioma e voltar', async ({ page }) => {
  await resetPlayerState(page)
  await page.route('**/catalog/catalog.json?*', async (route) => {
    const response = await route.fetch()
    const catalog = await response.json()
    const rice = catalog.recipeIngredients.find((entry: { recipeId: string; itemId: string | null }) =>
      entry.recipeId === 'recipe-sushi' && entry.itemId === 'rice')
    catalog.recipeIngredients.push({ ...rice, position: 3 })
    await route.fulfill({ response, json: catalog })
  })
  await openApp(page)
  await gotoTab(page, 'receitas')
  await page.locator('#recipe-name').fill('Sushi')
  await page.locator('.recipe-row').filter({ hasText: 'Sushi' }).click()
  const rice = page.getByRole('textbox', { name: 'Quantidade Arroz', exact: true })
  await expect(rice).toHaveCount(2)
  await rice.nth(1).fill('-1')
  await rice.nth(1).press('Enter')
  await expect(page.getByRole('alert')).toHaveText('A quantidade precisa ser um inteiro maior ou igual a zero.')

  await page.locator('#language-select').selectOption('en')
  await expect(page.getByRole('textbox', { name: 'Quantity Rice', exact: true })).toHaveCount(2)
  await expect(page.getByRole('alert')).toHaveText('Quantity must be an integer greater than or equal to zero.')
  await page.locator('#language-select').selectOption('pt-BR')
  await expect(rice).toHaveCount(2)
  await expect(page.getByRole('alert')).toHaveText('A quantidade precisa ser um inteiro maior ou igual a zero.')
})
