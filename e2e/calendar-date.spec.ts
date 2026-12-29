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

    const lilyPt = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Lírio', exact: true }) })
    await expect(lilyPt.getByRole('listitem').filter({ hasText: /^(Básico|Bronze|Prata|Ouro|Ósmio):/ }))
      .toHaveText(['Básico: 149.', 'Bronze: 171.', 'Prata: 194.', 'Ouro: 224.', 'Ósmio: 298.'])
    await expect(lilyPt.getByText('Semente ainda bloqueada pela Classificação da Cidade.', { exact: true }))
      .toHaveCount(1)
    await expect(lilyPt).toMatchAriaSnapshot(`
      - article:
        - paragraph: Semente ainda bloqueada pela Classificação da Cidade.
    `)

    await page.locator('#language-select').selectOption('en')
    const lilyEn = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Lily', exact: true }) })
    await expect(lilyEn.getByRole('listitem').filter({ hasText: /^(Basic|Bronze|Silver|Gold|Osmium):/ }))
      .toHaveText(['Basic: 149.', 'Bronze: 171.', 'Silver: 194.', 'Gold: 224.', 'Osmium: 298.'])
    await expect(lilyEn.getByText('Seed still locked by Town Rank.', { exact: true })).toHaveCount(1)
    await expect(lilyEn).toMatchAriaSnapshot(`
      - article:
        - paragraph: Seed still locked by Town Rank.
    `)
  })
})
