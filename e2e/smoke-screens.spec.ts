import { expect, test } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState } from './support.ts'

test.describe('smoke das quatro telas', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('cada aba principal renderiza o título esperado', async ({ page }) => {
    await expect(page.getByRole('heading', { name: 'Buscar item', level: 1 })).toBeVisible()

    await gotoTab(page, 'presentes')
    await expect(page.getByRole('heading', { name: 'Presentes', level: 1 })).toBeVisible()
    await expect(page.getByLabel('NPC')).toBeVisible()

    await gotoTab(page, 'receitas')
    await expect(page.getByRole('heading', { name: 'Receitas', level: 1 })).toBeVisible()
    await expect(page.getByLabel('Nome da receita')).toBeVisible()

    await gotoTab(page, 'inventario')
    await expect(page.getByRole('heading', { name: 'Inventário', level: 1 })).toBeVisible()
    await expect(page.getByLabel('Nome do item').first()).toBeVisible()

    await gotoTab(page, 'calendario')
    await expect(page.getByRole('heading', { name: 'Calendário', level: 1 })).toBeVisible()
    await expect(page.getByLabel('Dia')).toBeVisible()
  })
})