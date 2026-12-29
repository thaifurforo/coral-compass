import { expect, test } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState } from './support.ts'

async function openSushi(page: import('@playwright/test').Page) {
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
    await group.click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')

    const listId = await group.getAttribute('aria-controls')
    const list = page.locator(`#${listId}`)
    await expect(list.getByRole('heading', { name: 'Itens do grupo', level: 3 })).toBeVisible()
    await expect(list.getByRole('button', { name: 'Bacalhau. Abre a ficha do item' })).toBeVisible()

    await list.getByRole('button', { name: 'Bacalhau. Abre a ficha do item' }).click()
    await expect(page.getByRole('heading', { name: 'Bacalhau', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Usos' })).toBeVisible()

    await page.getByRole('button', { name: 'Voltar à receita' }).click()
    await expect(group).toHaveAttribute('aria-expanded', 'true')
    await expect(list.getByRole('button', { name: 'Bacalhau. Abre a ficha do item' })).toBeVisible()
  })

  test('grupo sem membro mostra a frase própria, sem lista', async ({ page }) => {
    await gotoTab(page, 'receitas')
    await page.locator('#recipe-name').fill('Stone soup')
    await page.locator('.recipe-row').filter({ hasText: 'Sopa de pedra' }).first().click()

    const group = page.getByRole('button', { name: 'Qualquer Ingrediente Comestível' })
    await group.click()
    const listId = await group.getAttribute('aria-controls')
    await expect(page.locator(`#${listId}`)).toContainText('Nenhum item cadastrado neste grupo.')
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
