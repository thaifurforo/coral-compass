import { expect, test } from '@playwright/test'
import { gotoTab, openApp, PLAYER_STATE_STORAGE_KEY, readPlayerStateBytes, resetPlayerState } from './support.ts'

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

  for (const { failure, pt, en } of [
    {
      failure: 'QuotaExceededError',
      pt: 'Não foi possível gravar o estado pessoal porque o armazenamento do navegador está cheio. O catálogo continua disponível.',
      en: 'The personal state could not be saved because the browser storage is full. The catalog is still available.',
    },
    {
      failure: 'SecurityError',
      pt: 'O armazenamento do navegador não está disponível. O catálogo continua disponível.',
      en: 'The browser storage is not available. The catalog is still available.',
    },
  ]) {
    test(`avisa ${failure}, mantém o plantio e limpa o aviso ao gravar`, async ({ page }) => {
      await page.getByLabel('Dia').fill('12')
      await page.getByLabel('Ano').fill('1')
      await page.getByRole('button', { name: 'Atualizar calendário' }).click()
      const saved = await readPlayerStateBytes(page)
      expect(saved).toContain('"day":12')

      const originalSetItem = await page.evaluateHandle(() => Storage.prototype.setItem)
      await page.evaluate(({ key, failure }) => {
        const setItem = Storage.prototype.setItem
        Storage.prototype.setItem = function (name, value) {
          if (name === key) throw new DOMException('Gravação bloqueada no teste', failure)
          setItem.call(this, name, value)
        }
      }, { key: PLAYER_STATE_STORAGE_KEY, failure })

      await page.getByLabel('Dia').fill('20')
      await page.getByRole('button', { name: 'Atualizar calendário' }).click()
      const alert = page.getByRole('alert')
      await expect(alert).toHaveText(pt)
      await expect(page.getByText(/^Dia 20 ·/)).toBeVisible()
      await expect(page.getByRole('heading', { name: 'Ainda pode plantar' })).toBeVisible()
      expect(await readPlayerStateBytes(page)).toBe(saved)

      await page.locator('#language-select').selectOption('en')
      await expect(alert).toHaveText(en)
      await expect(page.getByLabel('Day', { exact: true })).toHaveValue('20')
      await expect(page.getByRole('heading', { name: 'Still can plant' })).toBeVisible()
      expect(await readPlayerStateBytes(page)).toBe(saved)

      await page.evaluate((setItem) => { Storage.prototype.setItem = setItem }, originalSetItem)
      await page.getByRole('button', { name: 'Update calendar' }).click()
      await expect(alert).toHaveCount(0)
      expect(await readPlayerStateBytes(page)).toContain('"day":20')
    })
  }

  for (const [language, labels] of Object.entries({
    'pt-BR': {
      apply: 'Atualizar calendário', quota: /armazenamento do navegador está cheio/,
      quantity: 'Quantidade Nabo', validation: 'A quantidade precisa ser um inteiro maior ou igual a zero.',
    },
    en: {
      apply: 'Update calendar', quota: /browser storage is full/,
      quantity: 'Quantity Turnip', validation: 'Quantity must be an integer greater than or equal to zero.',
    },
  } as const)) {
    test(`gravação na Busca recupera o Calendário e o aviso é único (${language})`, async ({ page }) => {
      await page.locator('#language-select').selectOption(language)
      await page.locator('#calendar-day').fill('12')
      await page.locator('#calendar-year').fill('1')
      await page.getByRole('button', { name: labels.apply }).click()
      const saved = await readPlayerStateBytes(page)
      expect(saved).toContain('"day":12')

      const originalSetItem = await page.evaluateHandle(() => Storage.prototype.setItem)
      await page.evaluate((key) => {
        const setItem = Storage.prototype.setItem
        Storage.prototype.setItem = function (name, value) {
          if (name === key) throw new DOMException('Cota cheia no teste', 'QuotaExceededError')
          setItem.call(this, name, value)
        }
      }, PLAYER_STATE_STORAGE_KEY)
      await page.locator('#calendar-day').fill('20')
      await page.getByRole('button', { name: labels.apply }).click()

      await gotoTab(page, 'busca', language === 'en' ? 'en' : 'pt-BR')
      await page.locator('#item-name').fill('Turnip')
      const quantity = page.getByRole('textbox', { name: labels.quantity, exact: true })
      const persistenceAlert = page.getByRole('alert').filter({ hasText: labels.quota })
      await expect(persistenceAlert).toHaveCount(1)

      await quantity.fill('4')
      await quantity.press('Enter')
      await expect.soft(persistenceAlert).toHaveCount(1)
      expect(await readPlayerStateBytes(page)).toBe(saved)

      await page.evaluate((setItem) => { Storage.prototype.setItem = setItem }, originalSetItem)
      await page.locator('#search-sort').selectOption('name-desc')
      await quantity.fill('-1')
      await quantity.press('Enter')
      await expect(quantity.locator('xpath=../..').getByRole('alert')).toHaveText(labels.validation)
      await expect(persistenceAlert).toHaveCount(1)
      expect(await readPlayerStateBytes(page)).toBe(saved)

      await quantity.fill('4')
      await quantity.press('Enter')
      await expect(page.getByRole('alert')).toHaveCount(0)
      expect(JSON.parse((await readPlayerStateBytes(page))!)).toEqual({
        ...JSON.parse(saved!), day: 20, inventory: { turnip: 4 },
      })
    })
  }
})
