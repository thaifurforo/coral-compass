import { expect, test } from '@playwright/test'
import { openApp, resetPlayerState, searchItem } from './support.ts'

test.describe('busca e ficha do item', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('busca a partir de uma letra, abre a ficha e volta à busca', async ({ page }) => {
    await searchItem(page, 'n')
    const hit = page.getByRole('button', { name: /Nabo/i }).first()
    await expect(hit).toBeVisible()
    await hit.click()

    await expect(page.getByRole('heading', { name: 'Nabo', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Preço de venda' })).toBeVisible()

    await page.getByRole('button', { name: 'Voltar à busca' }).click()
    await expect(page.getByRole('heading', { name: 'Buscar item', level: 1 })).toBeVisible()
    await expect(page.getByLabel('Nome do item')).toHaveValue('n')
  })

  test('busca sem acento acha Abóbora', async ({ page }) => {
    await searchItem(page, 'abobora')
    const hit = page
      .locator('.search-result')
      .filter({ has: page.locator('.search-result-name', { hasText: /^Abóbora$/ }) })
    await expect(hit).toBeVisible()
  })
})