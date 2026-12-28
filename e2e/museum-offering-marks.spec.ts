import { expect, test, type Page } from '@playwright/test'
import { openApp, resetPlayerState, searchItem } from './support.ts'

async function openItemSheet(page: Page, query: string, itemName: RegExp, heading: RegExp) {
  await searchItem(page, query)
  const hit = page
    .locator('.search-result')
    .filter({ has: page.locator('.search-result-name', { hasText: itemName }) })
    .first()
  await expect(hit).toBeVisible()
  await hit.click()
  await expect(page.getByRole('heading', { name: heading, level: 1 })).toBeVisible()
}

test.describe('botões de museu e de oferta', () => {
  test.setTimeout(90_000)

  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('marca, desmarca e recarrega doação e oferta com ícone e cor', async ({ page }) => {
    await openItemSheet(page, 'c', /^Camarão$/, /^Camarão$/)
    const museumButton = page.getByRole('button', { name: 'Marcar como doado' })
    await expect(museumButton).toHaveClass(/mark-button--pending/)
    await museumButton.click()
    const museumDone = page.getByRole('button', { name: 'Desmarcar doação' })
    await expect(museumDone).toHaveClass(/mark-button--completed/)

    await page.reload()
    await expect(page.getByText('O catálogo está carregando. Os itens ainda não aparecem.')).toBeHidden({
      timeout: 45_000,
    })
    await openItemSheet(page, 'c', /^Camarão$/, /^Camarão$/)
    await expect(page.getByRole('button', { name: 'Desmarcar doação' })).toHaveClass(/mark-button--completed/)
    await page.getByRole('button', { name: 'Desmarcar doação' }).click()
    await expect(page.getByRole('button', { name: 'Marcar como doado' })).toHaveClass(/mark-button--pending/)

    await page.getByRole('button', { name: 'Voltar à busca' }).click()
    await openItemSheet(page, 'n', /^Nabo$/, /^Nabo$/)
    const offeringButton = page.getByRole('button', { name: 'Marcar oferta' }).first()
    await expect(offeringButton).toHaveClass(/mark-button--pending/)
    await offeringButton.click()
    const offeringDone = page.getByRole('button', { name: 'Desmarcar oferta' }).first()
    await expect(offeringDone).toHaveClass(/mark-button--completed/)

    await page.reload()
    await expect(page.getByText('O catálogo está carregando. Os itens ainda não aparecem.')).toBeHidden({
      timeout: 45_000,
    })
    await openItemSheet(page, 'n', /^Nabo$/, /^Nabo$/)
    await expect(page.getByRole('button', { name: 'Desmarcar oferta' }).first()).toHaveClass(
      /mark-button--completed/,
    )
    await page.getByRole('button', { name: 'Desmarcar oferta' }).first().click()
    await expect(page.getByRole('button', { name: 'Marcar oferta' }).first()).toHaveClass(/mark-button--pending/)

    await expect(page.getByRole('button', { name: 'Marcar como doado' })).toHaveCount(0)
  })
})