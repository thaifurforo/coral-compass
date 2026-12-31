import { expect, test } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState } from './support.ts'

test.describe('viewport mobile', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('navega pelas quatro abas no celular', async ({ page }) => {
    const nav = page.getByRole('navigation', { name: 'Seções da consulta' })
    await expect(nav).toBeVisible()

    const tabs = ['Busca', 'Presentes', 'Receitas', 'Inventário', 'Calendário'] as const
    for (const name of tabs) {
      await nav.getByRole('button', { name, exact: true }).click()
      await expect(nav.getByRole('button', { name, exact: true })).toHaveAttribute('aria-current', 'page')
    }

    await gotoTab(page, 'busca')
    await expect(page.getByRole('heading', { name: 'Buscar item', level: 1 })).toBeVisible()

    await gotoTab(page, 'presentes')
    await expect(page.getByRole('heading', { name: 'Presentes', level: 1 })).toBeVisible()

    await gotoTab(page, 'receitas')
    await expect(page.getByRole('heading', { name: 'Receitas', level: 1 })).toBeVisible()

    await gotoTab(page, 'inventario')
    await expect(page.getByRole('heading', { name: 'Inventário', level: 1 })).toBeVisible()

    await gotoTab(page, 'calendario')
    await expect(page.getByRole('heading', { name: 'Calendário', level: 1 })).toBeVisible()
  })

  test('banner tem 48px no celular sem deformação nem rolagem horizontal', async ({ page }) => {
    const banner = page.locator('img.scene')
    await expect(banner).toBeVisible()
    await expect(banner).toHaveCSS('height', '48px')
    await expect(banner).toHaveCSS('object-fit', 'cover')

    const viewport = page.viewportSize()!
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(viewport.width)
  })

  test('cinco abas ficam inteiras abaixo do banner na primeira dobra', async ({ page }) => {
    const banner = page.locator('img.scene')
    const viewport = page.viewportSize()!
    const nav = page.getByRole('navigation', { name: 'Seções da consulta' })
    const bannerBox = (await banner.boundingBox())!
    for (const name of ['Busca', 'Presentes', 'Receitas', 'Inventário', 'Calendário']) {
      const tab = nav.getByRole('button', { name, exact: true })
      await expect(tab).toBeVisible()
      const box = (await tab.boundingBox())!
      expect(box.x).toBeGreaterThanOrEqual(0)
      expect(box.x + box.width).toBeLessThanOrEqual(viewport.width)
      expect(box.y).toBeGreaterThanOrEqual(bannerBox.y + bannerBox.height)
      expect(box.y + box.height).toBeLessThanOrEqual(viewport.height)
    }
  })
})
