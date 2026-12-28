import { expect, test } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState } from './support.ts'

test.describe('primeira abertura e navegação', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
  })

  test('carrega o catálogo e troca entre as cinco abas', async ({ page }) => {
    await openApp(page)

    await expect(page.getByText('A data ainda não foi informada.')).toBeVisible()

    await gotoTab(page, 'presentes')
    await expect(page.getByRole('heading', { name: 'Presentes', level: 1 })).toBeVisible()

    await gotoTab(page, 'receitas')
    await expect(page.getByRole('heading', { name: 'Receitas', level: 1 })).toBeVisible()

    await gotoTab(page, 'inventario')
    await expect(page.getByRole('heading', { name: 'Inventário', level: 1 })).toBeVisible()

    await gotoTab(page, 'calendario')
    await expect(page.getByRole('heading', { name: 'Calendário', level: 1 })).toBeVisible()

    await gotoTab(page, 'busca')
    await expect(page.getByRole('heading', { name: 'Buscar item', level: 1 })).toBeVisible()
  })
})