import { expect, test, type Page } from '@playwright/test'
import type { CatalogDocument } from '../src/types/catalog.ts'
import { gotoTab, openApp, resetPlayerState } from './support.ts'

async function openSushi(page: Page) {
  await gotoTab(page, 'receitas')
  await page.locator('#recipe-name').fill('Sushi')
  await page.locator('.recipe-row').filter({ hasText: 'Sushi' }).first().click()
  await expect(page.getByRole('button', { name: 'Voltar às receitas' })).toBeVisible()
}

test.describe('itens do grupo na ficha da receita', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('Sushi → Qualquer Peixe → Bacalhau → voltar devolve à receita com a lista aberta', async ({ page }) => {
    await openSushi(page)

    const group = page.getByRole('button', { name: 'Qualquer Peixe' })
    await expect(group).toHaveAttribute('aria-expanded', 'false')
    const listId = await group.getAttribute('aria-controls')
    const list = page.locator(`#${listId}`)
    await expect(list).toBeHidden()

    await group.click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await expect(list.getByRole('heading', { name: 'Itens do grupo', level: 3 })).toBeVisible()
    await expect(list.getByRole('button', { name: 'Bacalhau. Abre a ficha do item' })).toBeVisible()
    await expect(list.locator('li', { hasText: 'Bacalhau' })).toContainText('Estoque: 0')

    await list.getByRole('button', { name: 'Bacalhau. Abre a ficha do item' }).click()
    await expect(page.getByRole('heading', { name: 'Bacalhau', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Usos' })).toBeVisible()

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await expect(list.getByRole('button', { name: 'Bacalhau. Abre a ficha do item' })).toBeVisible()
  })

  test('Sopa de pedra mostra os dois leites de estelita no grupo de ingredientes comestíveis', async ({ page }) => {
    await gotoTab(page, 'receitas')
    await page.locator('#recipe-name').fill('Stone soup')
    await page.locator('.recipe-row').filter({ hasText: 'Sopa de pedra' }).first().click()

    const group = page.getByRole('button', { name: 'Qualquer Ingrediente Comestível' })
    await group.click()
    const listId = await group.getAttribute('aria-controls')
    const list = page.locator(`#${listId}`)
    await expect(list.locator('li')).toHaveCount(2)
    await expect(list.locator('li').nth(0)).toContainText('Large starlet milk')
    await expect(list.locator('li').nth(1)).toContainText('Small starlet milk')
  })

  test('grupo sem membro em inglês mostra o título e a frase em inglês', async ({ page }) => {
    await page.route('**/catalog/catalog.json*', async (route) => {
      const response = await route.fetch()
      const catalog = await response.json() as CatalogDocument
      catalog.ingredientGroupMembers = catalog.ingredientGroupMembers.filter(({ groupId }) => groupId !== 'any-edible-ingredient')
      await route.fulfill({ response, json: catalog })
    })
    await page.reload()
    await openApp(page)
    await page.locator('#language-select').selectOption('en')
    await gotoTab(page, 'receitas', 'en')
    await page.locator('#recipe-name').fill('Stone soup')
    await page.locator('.recipe-row').filter({ hasText: 'Stone soup' }).first().click()

    const group = page.getByRole('button', { name: 'Any edible ingredient' })
    await group.click()
    const list = page.locator(`#${await group.getAttribute('aria-controls')}`)
    await expect(list.getByRole('heading', { name: 'Group items', level: 3 })).toBeVisible()
    await expect(list).toContainText('No item is registered in this group.')
  })

  test('Torta de frutas: a primeira linha Qualquer Fruta abre só a sua lista, e voltar mantém só ela aberta', async ({
    page,
  }) => {
    await gotoTab(page, 'receitas')
    await page.locator('#recipe-name').fill('Torta de frutas')
    await page.locator('.recipe-row').filter({ hasText: 'Torta de frutas' }).first().click()

    const groups = page.getByRole('button', { name: 'Qualquer Fruta' })
    const first = groups.nth(0)
    const second = groups.nth(1)
    await expect(groups).toHaveCount(2)
    await expect(first).toHaveAttribute('aria-expanded', 'false')
    await expect(second).toHaveAttribute('aria-expanded', 'false')

    const firstList = page.locator(`#${await first.getAttribute('aria-controls')}`)
    const secondList = page.locator(`#${await second.getAttribute('aria-controls')}`)

    await first.click()
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await expect(second).toHaveAttribute('aria-expanded', 'false')
    await expect(firstList).toBeVisible()
    await expect(secondList).toBeHidden()

    await firstList.getByRole('button', { name: 'Abacate. Abre a ficha do item' }).click()
    await expect(page.getByRole('heading', { name: 'Abacate', level: 1 })).toBeVisible()

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(first).toHaveAttribute('aria-expanded', 'true')
    await expect(second).toHaveAttribute('aria-expanded', 'false')
    await expect(firstList).toBeVisible()
    await expect(secondList).toBeHidden()
  })
})

test.describe('itens do grupo em 360 px', () => {
  test.use({ viewport: { width: 360, height: 800 } })

  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('69 membros de Qualquer Peixe cabem em 360 px sem rolagem horizontal', async ({ page }) => {
    await openSushi(page)

    const group = page.getByRole('button', { name: 'Qualquer Peixe' })
    await group.click()
    const listId = await group.getAttribute('aria-controls')
    await expect(page.locator(`#${listId} li`)).toHaveCount(69)

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    )
    expect(overflow).toBeLessThanOrEqual(0)
  })
})
