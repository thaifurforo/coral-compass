import { expect, test } from '@playwright/test'
import {
  filterInventoryByName,
  gotoTab,
  openApp,
  resetPlayerState,
  searchItem,
  setItemQuantityInSearch,
} from './support.ts'

test.describe('busca e inventário com estoque', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('inventário novo sem catálogo, busca vazia, uma letra, camarão e zerar no inventário', async ({
    page,
  }) => {
    await gotoTab(page, 'inventario')
    await expect(page.getByText('Nenhum item no inventário. Informe a quantidade na Busca.')).toBeVisible()
    await expect(page.locator('#quantity-turnip')).toHaveCount(0)
    await expect(page.getByRole('heading', { name: 'Utensílios', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Máquinas', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Domínio', level: 2 })).toBeVisible()

    await gotoTab(page, 'busca')
    await expect(page.locator('#search-quantity-turnip')).toHaveValue('0')
    await expect(page.locator('.search-results .search-hit-row').first()).toBeVisible()

    await searchItem(page, 'n')
    await expect(page.getByRole('button', { name: /Nabo/i }).first()).toBeVisible()
    await expect(page.locator('#search-quantity-shrimp')).toHaveCount(0)

    await searchItem(page, 'Camarão')
    await expect(page.locator('#search-quantity-shrimp')).toBeVisible()
    await setItemQuantityInSearch(page, /^Camarão$/, '3')

    await gotoTab(page, 'inventario')
    await filterInventoryByName(page, 'camarão')
    const shrimpQuantity = page.locator('#quantity-shrimp')
    await expect(shrimpQuantity).toHaveValue('3')

    await shrimpQuantity.fill('0')
    await shrimpQuantity.blur()
    await expect(page.locator('#quantity-shrimp')).toHaveCount(0)
    await page.locator('#inventory-item-name').fill('')
    await expect(page.getByText('Nenhum item no inventário. Informe a quantidade na Busca.')).toBeVisible()
  })
})