import { expect, test } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState } from './support.ts'

test.describe('calendário e resumo no cabeçalho', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
    await gotoTab(page, 'calendario')
  })

  test('informa a data, mostra plantio e atualiza o resumo', async ({ page }) => {
    await expect(page.getByText('Informe a data para ver o plantio. Sem data válida, a lista não aparece.')).toBeVisible()

    await page.getByLabel('Dia').fill('12')
    await page.getByLabel('Ano').fill('1')
    await page.getByRole('button', { name: 'Atualizar calendário' }).click()

    await expect(page.getByText('Informe a data para ver o plantio. Sem data válida, a lista não aparece.')).toBeHidden()
    await expect(page.getByRole('heading', { name: 'Ainda pode plantar', level: 2 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Não amadurece a tempo', level: 2 })).toBeVisible()
    await expect(page.getByText('Dia 12 ·')).toBeVisible()
    await expect(page.getByText('· Ano 1')).toBeVisible()
  })
})