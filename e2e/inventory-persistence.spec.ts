import { expect, test } from '@playwright/test'
import {
  filterInventoryByName,
  gotoTab,
  openApp,
  PLAYER_STATE_STORAGE_KEY,
  resetPlayerState,
  setTurnipQuantityFromSearch,
  turnipQuantityInput,
} from './support.ts'

test.describe('inventário', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
    await gotoTab(page, 'inventario')
  })

  test('quantidade persiste após recarregar a página', async ({ page }) => {
    await setTurnipQuantityFromSearch(page, '7')
    await gotoTab(page, 'inventario')
    await filterInventoryByName(page, 'nabo')
    const quantity = turnipQuantityInput(page)
    await expect(quantity).toHaveValue('7')
    await expect
      .poll(async () =>
        page.evaluate((key) => localStorage.getItem(key), PLAYER_STATE_STORAGE_KEY),
      )
      .toContain('"turnip":7')

    await page.reload()
    await expect(page.getByText('O catálogo está carregando. Os itens ainda não aparecem.')).toBeHidden({
      timeout: 45_000,
    })
    await gotoTab(page, 'inventario')
    await filterInventoryByName(page, 'nabo')
    await expect(turnipQuantityInput(page)).toHaveValue('7')

    const stored = await page.evaluate((key) => localStorage.getItem(key), PLAYER_STATE_STORAGE_KEY)
    expect(stored).toContain('"turnip":7')
  })
})