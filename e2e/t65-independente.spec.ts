import { expect, test } from '@playwright/test'
import { gotoTab, openApp, PLAYER_STATE_STORAGE_KEY, readPlayerStateBytes, resetPlayerState } from './support.ts'

test('estoque atualizado sobrevive à troca de idioma e à aplicação da data', async ({ page }) => {
  await resetPlayerState(page)
  await openApp(page)
  await page.locator('#item-name').fill('Turnip')
  const quantity = page.getByRole('textbox', { name: 'Quantidade Nabo', exact: true })
  await quantity.fill('4')
  await quantity.press('Enter')
  await page.locator('#language-select').selectOption('en')
  await gotoTab(page, 'calendario', 'en')
  await page.locator('#calendar-day').fill('12')
  await page.locator('#calendar-year').fill('2')
  await page.getByRole('button', { name: 'Update calendar' }).click()
  await gotoTab(page, 'busca', 'en')
  await page.locator('#item-name').fill('Turnip')
  await expect(page.getByRole('textbox', { name: 'Quantity Turnip', exact: true })).toHaveValue('4')
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({ language: 'en', day: 12, year: 2, inventory: { turnip: 4 } })
})

test('receita acompanha a fazenda durante recusa e após recuperação da gravação', async ({ page }) => {
  await page.addInitScript((key) => {
    localStorage.setItem(key, JSON.stringify({
      schemaVersion: 2, language: 'pt-BR', day: null, season: null, year: null,
      townRank: null, greenhouseUnlocked: false, oceanFarmUnlocked: false,
      inventory: { 'bronze-bar': 2, 'silver-kelp': 10, 'solar-core': 1 },
      ownedUtensils: [], ownedMachines: [], masteryLevels: {}, museumMarks: {},
      offeringMarks: {}, preferences: {}, giftScope: 'wiki', knownGiftFacts: [],
    }))
  }, PLAYER_STATE_STORAGE_KEY)
  await page.goto('/')
  const original = await page.evaluateHandle(() => Storage.prototype.setItem)
  await page.evaluate((key) => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Cota cheia', 'QuotaExceededError')
      setItem.call(this, name, value)
    }
  }, PLAYER_STATE_STORAGE_KEY)
  await gotoTab(page, 'calendario')
  await page.locator('#calendar-day').fill('12')
  await page.locator('#calendar-year').fill('2')
  await page.getByRole('checkbox', { name: 'Fazenda subaquática liberada' }).check()
  await page.getByRole('button', { name: 'Atualizar calendário' }).click()
  await expect(page.getByRole('alert')).toBeVisible()
  await gotoTab(page, 'receitas')
  await page.locator('#recipe-name').fill('Aspersor de Lumina I')
  const ready = page.locator('.recipe-block').filter({ has: page.getByRole('heading', { name: 'Prontas', exact: true }) })
  await expect(ready.getByText('Aspersor de Lumina I', { exact: true })).toBeVisible()
  await page.evaluate((setItem) => { Storage.prototype.setItem = setItem }, original)
  await gotoTab(page, 'calendario')
  await page.getByRole('button', { name: 'Atualizar calendário' }).click()
  await expect(page.getByRole('alert')).toHaveCount(0)
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({ day: 12, year: 2, oceanFarmUnlocked: true })
  await gotoTab(page, 'receitas')
  await page.locator('#recipe-name').fill('Aspersor de Lumina I')
  await expect(ready.getByText('Aspersor de Lumina I', { exact: true })).toBeVisible()
})

for (const labels of [
  {
    language: 'pt-BR', greenhouse: 'Estufa liberada', lily: 'Lírio',
    locked: 'Semente ainda bloqueada pela Classificação da Cidade.',
    greenhouseReason: 'Com a estufa liberada, a cultura de terra não é tratada como morta na virada da estação.',
    apply: 'Atualizar calendário', export: 'Exportar', back: 'Voltar',
    quota: /armazenamento do navegador está cheio/,
  },
  {
    language: 'en', greenhouse: 'Greenhouse unlocked', lily: 'Lily',
    locked: 'Seed still locked by Town Rank.',
    greenhouseReason: 'With the greenhouse unlocked, a land crop is not treated as dead at the season turn.',
    apply: 'Update calendar', export: 'Export', back: 'Back',
    quota: /browser storage is full/,
  },
] as const) {
  test(`estufa e classificação atualizam plantio com gravação recusada (${labels.language})`, async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
    await page.locator('#language-select').selectOption(labels.language)
    await gotoTab(page, 'calendario', labels.language)
    await page.locator('#calendar-day').fill('25')
    await page.locator('#calendar-year').fill('2')
    await page.locator('#calendar-season').selectOption('fall')
    await page.locator('#calendar-rank').selectOption('F')
    await page.getByRole('button', { name: labels.apply }).click()
    const saved = await readPlayerStateBytes(page)

    await page.evaluate((key) => {
      const setItem = Storage.prototype.setItem
      Storage.prototype.setItem = function (name, value) {
        if (name === key) throw new DOMException('Cota cheia', 'QuotaExceededError')
        setItem.call(this, name, value)
      }
    }, PLAYER_STATE_STORAGE_KEY)

    const lily = page.locator('.planting-row').filter({ has: page.getByRole('heading', { name: labels.lily, exact: true }) })
    const viable = page.locator('.planting-viable').locator(lily)
    const unviable = page.locator('.planting-unviable').locator(lily)
    await expect(unviable).toBeVisible()
    await expect(unviable.getByText(labels.locked, { exact: true })).toBeVisible()
    await page.locator('#calendar-rank').selectOption('D')
    await page.getByRole('checkbox', { name: labels.greenhouse }).check()
    await page.getByRole('button', { name: labels.apply }).click()
    await expect(page.getByRole('alert').filter({ hasText: labels.quota })).toBeVisible()
    await expect(viable).toBeVisible()
    await expect(viable.getByText(labels.greenhouseReason, { exact: false })).toBeVisible()
    await expect(viable.getByText(labels.locked, { exact: true })).toHaveCount(0)
    expect(await readPlayerStateBytes(page)).toBe(saved)

    await page.getByRole('button', { name: labels.export, exact: true }).click()
    await page.getByRole('main').getByRole('button', { name: labels.back }).click()
    await gotoTab(page, 'calendario', labels.language)
    await expect(page.getByRole('checkbox', { name: labels.greenhouse })).toBeChecked()
    await expect(page.locator('#calendar-rank')).toHaveValue('D')
    await page.locator('#calendar-rank').selectOption('F')
    await page.getByRole('checkbox', { name: labels.greenhouse }).uncheck()
    await page.getByRole('button', { name: labels.apply }).click()
    await expect(unviable).toBeVisible()
    await expect(unviable.getByText(labels.locked, { exact: true })).toBeVisible()
    await expect(viable).toHaveCount(0)
    expect(await readPlayerStateBytes(page)).toBe(saved)
  })
}
