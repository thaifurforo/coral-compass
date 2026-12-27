import { expect, test } from '@playwright/test'
import { openApp, resetPlayerState, searchItem } from './support.ts'

test.describe('idioma', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('troca para inglês e volta exibindo o nome do jogo em pt-BR', async ({ page }) => {
    await searchItem(page, 'na')
    await expect(page.getByRole('button', { name: /Nabo/i }).first()).toBeVisible()

    await page.locator('#language-select').selectOption('en')
    await expect(page.getByRole('heading', { name: 'Search item', level: 1 })).toBeVisible()
    await searchItem(page, 'tu')
    await expect(page.getByRole('button', { name: /Turnip/i }).first()).toBeVisible()

    await page.locator('#language-select').selectOption('pt-BR')
    await searchItem(page, 'na')
    await expect(page.getByRole('button', { name: /Nabo/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /Turnip/i })).toHaveCount(0)
  })
})