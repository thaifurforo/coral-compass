import { expect, test, type Page } from '@playwright/test'
import { openApp, readPlayerStateBytes, resetPlayerState, searchItem } from './support.ts'

async function semOverflow(page: Page, width: number) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
}

for (const width of [360, 640, 1280]) {
  for (const language of ['pt-BR', 'en'] as const) {
    test(`T-216: produção e usos, navegação e superfície neutra em ${language} a ${width}px`, async ({ page }) => {
      const pt = language === 'pt-BR'
      const cases = [
        { item: pt ? 'Kimchi de Abóbora' : 'Pumpkin kimchi', heading: pt ? 'Processamento' : 'Processing', details: pt ? ['Abóbora em Conserva · 1', 'Barril de envelhecimento'] : ['Pickled pumpkin · 1', 'Aging barrel'] },
        { item: pt ? 'Apiário' : 'Bee house', heading: pt ? 'Criação' : 'Crafting', details: pt ? ['Madeira · 50', 'Minério de bronze · 15'] : ['Wood · 50', 'Bronze ore · 15'] },
        { item: pt ? 'Acelga salteada' : 'Sauteed chard', heading: pt ? 'Produção na cozinha' : 'Cooking production', details: pt ? ['Acelga · 1', 'Qualquer Óleo · 1', 'Frigideira de ferro'] : ['Chard · 1', 'Any oil · 1', 'Skillet'] },
        { item: pt ? 'Resina' : 'Resin', heading: pt ? 'Processamento' : 'Processing', details: pt ? ['Pinheiro · 1', 'Álamo · 1', 'Mogno · 1'] : ['Pine tree · 1', 'Poplar tree · 1', 'Mahogany tree · 1'] },
      ]
      await page.setViewportSize({ width, height: 800 })
      await resetPlayerState(page)
      await openApp(page)
      await page.locator('#language-select').selectOption(language)
      const state = await readPlayerStateBytes(page)

      async function abrirItem(name: string) {
        await searchItem(page, name)
        const hit = page.locator('.search-result').filter({ has: page.locator('.search-result-name', { hasText: new RegExp(`^${name}$`) }) })
        await expect(hit).toHaveCount(1)
        await hit.click()
        await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
        await semOverflow(page, width)
      }

      async function verificarSuperficie(selector: string) {
        const colors = await page.locator(selector).evaluate((element) => ({
          actual: getComputedStyle(element).backgroundColor,
          paper: getComputedStyle(document.documentElement).getPropertyValue('--paper').trim(),
        }))
        expect(colors.paper).toBe('#fffaf4')
        expect(colors.actual).toBe('rgb(255, 250, 244)')
      }

      for (const scenario of cases) {
        await abrirItem(scenario.item)
        const production = page.locator('.sheet-block-production')
        await expect(production.getByRole('heading', { name: scenario.heading, exact: true })).toBeVisible()
        for (const detail of scenario.details) await expect(production).toContainText(detail)
        const button = production.locator('.production-button')
        await expect(button).toHaveCount(1)
        await verificarSuperficie('.sheet-block-production')
        await verificarSuperficie('.production-button')
        if (scenario.item === (pt ? 'Resina' : 'Resin')) {
          await expect(production.locator('.production-method')).toHaveCount(3)
          for (const method of await production.locator('.production-method').all()) {
            await expect(method).toContainText(pt ? 'Extrator de seiva' : 'Tap')
          }
        }
        await button.click()
        await expect(page.locator('.recipe-sheet')).toBeVisible()
        await semOverflow(page, width)
        await page.getByRole('button', { name: pt ? 'Voltar à ficha' : 'Back to item' }).click()
        await expect(page.getByRole('heading', { name: scenario.item, level: 1 })).toBeVisible()
        await semOverflow(page, width)
        await page.getByRole('button', { name: pt ? 'Voltar à busca' : 'Back to search' }).click()
      }

      await abrirItem(pt ? 'Abóbora em Conserva' : 'Pickled pumpkin')
      const uses = page.locator('.sheet-block-uses')
      const kimchi = uses.locator('.use-button').filter({ hasText: pt ? 'Kimchi de Abóbora' : 'Pumpkin kimchi' })
      await expect(kimchi).toHaveCount(1)
      await expect(kimchi).toContainText(pt ? 'Barril de envelhecimento' : 'Aging barrel')
      await verificarSuperficie('.sheet-block-uses')
      await verificarSuperficie('.use-button')
      await kimchi.click()
      await expect(page.locator('.recipe-sheet')).toBeVisible()
      await semOverflow(page, width)
      await page.getByRole('button', { name: pt ? 'Voltar à ficha' : 'Back to item' }).click()
      await expect(page.getByRole('heading', { name: pt ? 'Abóbora em Conserva' : 'Pickled pumpkin', level: 1 })).toBeVisible()
      await semOverflow(page, width)
      expect(await readPlayerStateBytes(page)).toBe(state)
    })
  }
}
