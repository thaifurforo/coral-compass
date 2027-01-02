import { expect, test, type Page } from '@playwright/test'
import { gotoTab, openApp, readPlayerStateBytes, resetPlayerState, searchItem } from './support.ts'

const labels = {
  'pt-BR': {
    kimchi: 'Kimchi de Abóbora', pickle: 'Abóbora em Conserva', barrel: 'Barril de envelhecimento',
    apiary: 'Apiário', wood: 'Madeira', ore: 'Minério de bronze',
    chardDish: 'Acelga salteada', chard: 'Acelga', skillet: 'Frigideira',
    resin: 'Resina', trees: ['Pinheiro', 'Álamo', 'Mogno'],
    processing: 'Processamento', crafting: 'Criação', cooking: 'Produção na cozinha',
    back: 'Voltar', blocked: 'Bloqueadas', sprinkler: 'Aspersor de Lumina I',
  },
  en: {
    kimchi: 'Pumpkin kimchi', pickle: 'Pickled pumpkin', barrel: 'Aging barrel',
    apiary: 'Bee house', wood: 'Wood', ore: 'Bronze ore',
    chardDish: 'Sauteed chard', chard: 'Chard', skillet: 'Skillet',
    resin: 'Resin', trees: ['Pine', 'Poplar', 'Mahogany'],
    processing: 'Processing', crafting: 'Crafting', cooking: 'Cooking production',
    back: 'Back', blocked: 'Blocked', sprinkler: 'Lumina sprinkler I',
  },
} as const

async function openItem(page: Page, name: string) {
  await searchItem(page, name)
  const hit = page.locator('.search-result').filter({
    has: page.locator('.search-result-name', { hasText: new RegExp(`^${name}$`, 'i') }),
  })
  await expect(hit).toHaveCount(1)
  await hit.click()
  await expect(page.getByRole('heading', { name, level: 1, exact: true })).toBeVisible()
}

for (const width of [360, 640, 1280]) {
  for (const language of ['pt-BR', 'en'] as const) {
    test(`produção e usos preservam navegação e neutralidade (${language}, ${width}px)`, async ({ page }) => {
      const t = labels[language]
      await page.setViewportSize({ width, height: 800 })
      await resetPlayerState(page)
      await openApp(page)
      await page.locator('#language-select').selectOption(language)
      const back = page.getByRole('main').getByRole('button', { name: new RegExp(`^${t.back}`) })

      for (const example of [
        { name: t.kimchi, title: t.processing, ingredients: [t.pickle, t.barrel] },
        { name: t.apiary, title: t.crafting, ingredients: [t.wood, t.ore] },
        { name: t.chardDish, title: t.cooking, ingredients: [t.chard, t.skillet] },
        { name: t.resin, title: t.processing, ingredients: t.trees },
      ]) {
        await openItem(page, example.name)
        const production = page.locator('.sheet-block-production')
        await expect(production.getByRole('heading', { name: example.title, exact: true })).toBeVisible()
        for (const ingredient of example.ingredients) await expect(production).toContainText(ingredient)
        await expect(production.locator('.production-button')).toHaveCount(1)
        if (example.name === t.resin) await expect(production.locator('.ingredient-list')).toHaveCount(3)
        const paper = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--paper').trim())
        const neutral = await page.evaluate((value) => {
          const probe = document.createElement('div')
          probe.style.backgroundColor = value
          document.body.appendChild(probe)
          const color = getComputedStyle(probe).backgroundColor
          probe.remove()
          return color
        }, paper)
        await expect(production).toHaveCSS('background-color', neutral)
        await expect(page.locator('.sheet-block-uses')).toHaveCSS('background-color', neutral)
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
        await production.locator('.production-button').click()
        await expect(page.locator('.recipe-sheet')).toBeVisible()
        await back.click()
        await expect(page.getByRole('heading', { name: example.name, level: 1, exact: true })).toBeVisible()
        await back.click()
      }

      await openItem(page, t.pickle)
      const quantity = page.locator('#sheet-quantity-pickled-pumpkin')
      await quantity.fill('3')
      await quantity.blur()
      const uses = page.locator('.sheet-block-uses')
      const kimchi = uses.locator('.use-button').filter({ hasText: t.kimchi })
      await expect(kimchi).toHaveCount(1)
      await kimchi.click()
      await expect(page.locator('.recipe-sheet')).toBeVisible()
      await back.click()
      await expect(page.getByRole('heading', { name: t.pickle, level: 1, exact: true })).toBeVisible()
      await expect(quantity).toHaveValue('3')
      await back.click()

      const before = await readPlayerStateBytes(page)
      await gotoTab(page, 'receitas', language)
      await page.locator('#recipe-name').fill(t.sprinkler)
      const row = page.locator('.recipe-row').filter({ has: page.getByText(t.sprinkler, { exact: true }) })
      await expect(page.locator('.recipe-block').filter({
        has: page.getByRole('heading', { name: t.blocked, exact: true }),
      }).locator(row)).toBeVisible()
      expect(await readPlayerStateBytes(page)).toBe(before)
    })
  }
}
