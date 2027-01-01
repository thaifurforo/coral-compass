import { expect, test } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState, searchItem } from './support.ts'

for (const language of ['pt-BR', 'en'] as const) {
  for (const width of [360, 640, 1280]) {
    test(`produto, receita e item em ${language}, ${width}px`, async ({ page }) => {
      const name = language === 'en' ? 'Sauteed chard' : 'Acelga salteada'
      const title = language === 'en' ? 'Recipes that produce this item' : 'Receitas que produzem este item'
      const opensRecipe = language === 'en' ? 'Opens the recipe' : 'Abre a receita'
      const opensItem = language === 'en' ? 'Opens the item sheet' : 'Abre a ficha do item'
      await page.setViewportSize({ width, height: 800 })
      await resetPlayerState(page)
      await openApp(page)
      await page.locator('#language-select').selectOption(language)
      await searchItem(page, name)
      await page.locator('.search-hit-row:has(#search-quantity-sauteed-chard) .search-result').click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
      const production = page.locator('.sheet-block').filter({ has: page.getByRole('heading', { name: title, exact: true }) })
      await expect(production.getByRole('button')).toHaveCount(1)
      await expect(production.getByRole('button')).toContainText(name)
      await expect(production.getByRole('button')).toContainText(opensRecipe)
      await production.getByRole('button').click()
      await expect(page.locator('.recipe-sheet').getByRole('heading', { name, level: 1 })).toBeVisible()
      await page.locator('.recipe-sheet').getByRole('button', { name: `${name}. ${opensItem}` }).click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
      await expect(page.getByRole('heading', { name: title })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)

      await gotoTab(page, 'receitas', language)
      await page.locator('#recipe-name').fill(name)
      const row = page.locator('.recipe-row').filter({ hasText: name })
      await expect(row).toHaveCount(1)
      await row.click()
      await expect(page.locator('.recipe-sheet').getByRole('heading', { name, level: 1 })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    })
  }
}
