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
})