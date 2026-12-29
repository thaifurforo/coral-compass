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

  for (const language of ['pt-BR', 'en'] as const) {
    test(`ficha diferencia preço informado de preço desconhecido em ${language}`, async ({ page }) => {
      await page.locator('#language-select').selectOption(language)
      await searchItem(page, 'almond flour')
      await page.locator('.search-result').first().click()
      await expect(page.getByRole('cell', { name: '290', exact: true })).toBeVisible()
      await expect(page.getByRole('cell', { name: '375', exact: true })).toBeVisible()

      const backToSearch = page.getByRole('button', { name: language === 'en' ? 'Back to search' : 'Voltar à busca' })
      await backToSearch.click()
      await searchItem(page, 'apple pie')
      await page.locator('.search-result').first().click()
      await expect(page.locator('.price-table tbody tr td:last-child')).toHaveText(['191', '220', '239', '287', '382'])

      await backToSearch.click()
      await searchItem(page, 'cheese press')
      await page.locator('.search-result').first().click()
      const prices = page.locator('.sheet-block').filter({ has: page.getByRole('heading', {
        name: language === 'en' ? 'Sell price' : 'Preço de venda',
      }) })
      await expect(prices).toContainText(language === 'en' ? 'not informed in the source' : 'não informado na fonte')
      await expect(prices.getByRole('table')).toHaveCount(0)

      await backToSearch.click()
      await searchItem(page, '')
      for (const sort of ['sell-value-asc', 'sell-value-desc']) {
        await page.locator('#search-sort').selectOption(sort)
        const ids = await page.locator('.search-hit-row input').evaluateAll((fields) => fields.map((field) => field.id))
        const flour = ids.indexOf('search-quantity-almond-flour')
        const turnip = ids.indexOf('search-quantity-turnip')
        const press = ids.indexOf('search-quantity-cheese-press')
        expect(Math.min(flour, turnip, press)).toBeGreaterThanOrEqual(0)
        expect(press).toBeGreaterThan(Math.max(flour, turnip))
        expect(flour < turnip).toBe(sort === 'sell-value-desc')
      }
    })
  }
})
