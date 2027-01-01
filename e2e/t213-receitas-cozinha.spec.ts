import { expect, test, type Page } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState, searchItem } from './support.ts'

async function semOverflow(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
}

for (const width of [360, 640, 1280]) {
  for (const language of ['pt-BR', 'en'] as const) {
    test(`T-213: Busca e Receitas em ${language} a ${width}px`, async ({ page }) => {
      const name = language === 'pt-BR' ? 'Acelga salteada' : 'Sauteed chard'
      const production = language === 'pt-BR' ? 'Produção na cozinha' : 'Cooking production'
      const openItem = language === 'pt-BR' ? 'Abre a ficha do item' : 'Opens the item sheet'
      const openRecipe = language === 'pt-BR' ? 'Abre a receita' : 'Opens the recipe'

      await page.setViewportSize({ width, height: 800 })
      await resetPlayerState(page)
      await openApp(page)
      await page.locator('#language-select').selectOption(language)
      await searchItem(page, name)
      await expect(page.locator('#item-name')).toHaveAccessibleName(language === 'pt-BR' ? 'Nome do item' : 'Item name')
      const hit = page.locator('.search-result').filter({ has: page.locator('.search-result-name', { hasText: name }) })
      await expect(hit).toHaveCount(1)
      await semOverflow(page, width)
      await hit.click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
      await expect(page.getByRole('heading', { name: production })).toBeVisible()
      const producer = page.locator('.sheet-block-production').getByRole('button', { name: new RegExp(name) })
      await expect(producer).toContainText(openRecipe)
      await semOverflow(page, width)
      await producer.click()
      const output = page.locator('.recipe-sheet').getByRole('button', { name: `${name}. ${openItem}`, exact: true })
      await expect(output).toBeVisible()
      await semOverflow(page, width)
      await output.click()
      await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
      await expect(page.getByRole('heading', { name: production })).toBeVisible()
      await semOverflow(page, width)

      await gotoTab(page, 'receitas', language)
      await expect(page.getByRole('heading', { name: language === 'pt-BR' ? 'Receitas' : 'Recipes', level: 1 })).toBeVisible()
      const query = page.locator('#recipe-name')
      await query.fill(name)
      const row = page.locator('.recipe-row').filter({ hasText: name })
      await expect(row).toHaveCount(1)
      await semOverflow(page, width)
      await row.click()
      await expect(page.locator('.recipe-sheet').getByRole('button', { name: `${name}. ${openItem}`, exact: true })).toBeVisible()
      await semOverflow(page, width)
    })
  }
}
