import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  gotoTab,
  openApp,
  resetPlayerState,
  searchItem,
  setItemQuantityInSearch,
} from './support.ts'

async function groupList(page: Page, group: Locator) {
  const listId = await group.getAttribute('aria-controls')
  return page.locator(`#${listId}`)
}

async function expectHeading(page: Page, name: string) {
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
}

test.describe('profundidade de fichas', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('Receitas: Sushi → Qualquer Peixe → Bacalhau → Usos → Sushi → Qualquer Peixe → Salmão, e voltar até a lista', async ({ page }) => {
    await gotoTab(page, 'receitas')
    await page.locator('#recipe-name').fill('Sushi')
    await page.locator('.recipe-row').filter({ hasText: 'Sushi' }).first().click()

    const group = page.getByRole('button', { name: 'Qualquer Peixe' })
    await group.click()
    await (await groupList(page, group)).getByRole('button', { name: 'Bacalhau. Abre a ficha do item' }).click()
    await expectHeading(page, 'Bacalhau')

    await page.locator('.use-button').filter({ hasText: 'Sushi' }).first().click()
    await expect(group).toHaveAttribute('aria-expanded', 'false')
    await group.click()
    await (await groupList(page, group)).getByRole('button', { name: 'Salmão. Abre a ficha do item' }).click()
    await expectHeading(page, 'Salmão')

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Voltar à ficha' }).click()
    await expectHeading(page, 'Bacalhau')

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Voltar às receitas' }).click()
    await expect(page.getByRole('heading', { name: 'Receitas', level: 1 })).toBeVisible()
    await expect(page.locator('#recipe-name')).toHaveValue('Sushi')
  })

  test('Busca: Arroz → Usos → Sushi → Qualquer Peixe → Bacalhau → Usos → Sushi → Qualquer Peixe → Salmão, e voltar até a busca', async ({ page }) => {
    await gotoTab(page, 'busca')
    await searchItem(page, 'Arroz')
    await page.locator('.search-result').filter({ hasText: 'Arroz' }).first().click()
    await expectHeading(page, 'Arroz')

    await page.locator('.use-button').filter({ hasText: 'Sushi' }).first().click()
    const group = page.getByRole('button', { name: 'Qualquer Peixe' })
    await group.click()
    await (await groupList(page, group)).getByRole('button', { name: 'Bacalhau. Abre a ficha do item' }).click()
    await expectHeading(page, 'Bacalhau')

    await page.locator('.use-button').filter({ hasText: 'Sushi' }).first().click()
    await expect(group).toHaveAttribute('aria-expanded', 'false')
    await group.click()
    await (await groupList(page, group)).getByRole('button', { name: 'Salmão. Abre a ficha do item' }).click()
    await expectHeading(page, 'Salmão')

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Voltar à ficha' }).click()
    await expectHeading(page, 'Bacalhau')

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Voltar à ficha' }).click()
    await expectHeading(page, 'Arroz')

    await page.getByRole('button', { name: 'Voltar à busca' }).click()
    await expect(page.getByRole('heading', { name: 'Buscar item', level: 1 })).toBeVisible()
    await expect(page.getByLabel('Nome do item')).toHaveValue('Arroz')
  })

  test('Inventário: Peixe-anjo → Usos → Sushi → Qualquer Peixe → Salmão, e voltar até o inventário', async ({ page }) => {
    await gotoTab(page, 'busca')
    await searchItem(page, 'Peixe-anjo')
    await setItemQuantityInSearch(page, 'Peixe-anjo', '1')

    await gotoTab(page, 'inventario')
    await page.locator('.inventory-open').filter({ hasText: 'Peixe-anjo' }).click()
    await expectHeading(page, 'Peixe-anjo')

    await page.locator('.use-button').filter({ hasText: 'Sushi' }).first().click()
    const group = page.getByRole('button', { name: 'Qualquer Peixe' })
    await group.click()
    await (await groupList(page, group)).getByRole('button', { name: 'Salmão. Abre a ficha do item' }).click()
    await expectHeading(page, 'Salmão')

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Voltar à ficha' }).click()
    await expectHeading(page, 'Peixe-anjo')

    await page.getByRole('button', { name: 'Voltar ao inventário' }).click()
    await expect(page.getByRole('heading', { name: 'Inventário', level: 1 })).toBeVisible()
  })

  test('Presentes: NPC → Peixe-anjo → Usos → Sushi → Qualquer Peixe → Salmão, e voltar até os presentes', async ({ page }) => {
    await gotoTab(page, 'presentes')
    await page.locator('#gift-npc').selectOption('alice')
    await page.locator('.gift-item-button').filter({ hasText: 'Peixe-anjo' }).click()
    await expectHeading(page, 'Peixe-anjo')

    await page.locator('.use-button').filter({ hasText: 'Sushi' }).first().click()
    const group = page.getByRole('button', { name: 'Qualquer Peixe' })
    await group.click()
    await (await groupList(page, group)).getByRole('button', { name: 'Salmão. Abre a ficha do item' }).click()
    await expectHeading(page, 'Salmão')

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await page.getByRole('button', { name: 'Voltar à ficha' }).click()
    await expectHeading(page, 'Peixe-anjo')

    await page.getByRole('button', { name: 'Voltar aos presentes' }).click()
    await expect(page.getByRole('heading', { name: 'Presentes', level: 1 })).toBeVisible()
    await expect(page.locator('#gift-npc')).toHaveValue('alice')
  })
})
