import { expect, test, type Page } from '@playwright/test'
import { gotoTab, openApp, openPersonalState, openSettings, PLAYER_STATE_STORAGE_KEY, readPlayerStateBytes, resetPlayerState } from './support.ts'

const quota = 'Não foi possível gravar o estado pessoal porque o armazenamento do navegador está cheio. O catálogo continua disponível.'
const invalidFile = 'Arquivo inválido. O estado atual foi mantido.'

async function failedCalendar(page: Page) {
  await resetPlayerState(page)
  await openApp(page)
  await gotoTab(page, 'calendario')
  await page.locator('#calendar-day').fill('12')
  await page.locator('#calendar-year').fill('1')
  await page.getByRole('button', { name: 'Atualizar calendário' }).click()
  const saved = await readPlayerStateBytes(page)
  expect(saved).toContain('"day":12')
  const original = await page.evaluateHandle(() => Storage.prototype.setItem)
  await page.evaluate((key) => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Cota cheia no teste', 'QuotaExceededError')
      setItem.call(this, name, value)
    }
  }, PLAYER_STATE_STORAGE_KEY)
  await page.locator('#calendar-day').fill('20')
  await page.getByRole('button', { name: 'Atualizar calendário' }).click()
  await expect(page.getByRole('alert')).toHaveText(quota)
  expect(await readPlayerStateBytes(page)).toBe(saved)
  await page.evaluate((setItem) => { Storage.prototype.setItem = setItem }, original)
  return JSON.parse(saved!) as Record<string, unknown>
}

async function openItem(page: Page, query: string, name: string) {
  await gotoTab(page, 'busca')
  await page.locator('#item-name').fill(query)
  await page.locator('.search-result').filter({ has: page.locator('.search-result-name', { hasText: new RegExp(`^${name}$`) }) }).click()
}

test('importação inválida mantém simultaneamente o aviso de persistência e o motivo do arquivo', async ({ page }) => {
  const saved = await failedCalendar(page)
  await openPersonalState(page)
  await page.locator('#personal-import').setInputFiles({ name: 'invalido.json', mimeType: 'application/json', buffer: Buffer.from('{') })
  await expect(page.getByRole('alert')).toHaveCount(2)
  await expect(page.getByRole('alert').filter({ hasText: quota })).toHaveCount(1)
  await expect(page.getByRole('alert').filter({ hasText: invalidFile })).toHaveCount(1)
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toEqual(saved)
})

test('navegação, filtros e quantidade inválida não apagam o aviso nem gravam', async ({ page }) => {
  const saved = await failedCalendar(page)
  await gotoTab(page, 'busca')
  await page.locator('#item-name').fill('Turnip')
  await page.locator('#search-sort').selectOption('name-desc')
  const quantity = page.getByRole('textbox', { name: 'Quantidade Nabo', exact: true })
  await quantity.fill('-1')
  await quantity.press('Enter')
  await expect(page.getByRole('alert').filter({ hasText: quota })).toHaveCount(1)
  await expect(quantity.locator('xpath=../..').getByRole('alert')).toHaveText('A quantidade precisa ser um inteiro maior ou igual a zero.')
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toEqual(saved)
  await gotoTab(page, 'receitas')
  await page.locator('#recipe-name').fill('Sushi')
  await expect(page.getByRole('alert').filter({ hasText: quota })).toHaveCount(1)
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toEqual(saved)
})

for (const path of ['utensílio', 'máquina', 'Domínio', 'museu', 'oferta', 'preferência', 'presentes', 'idioma', 'importação', 'limpeza'] as const) {
  test(`gravação de ${path} recupera o aviso somente ao persistir`, async ({ page }) => {
    const saved = await failedCalendar(page)
    let expected: Record<string, unknown> = { ...saved, day: 20 }
    if (path === 'utensílio' || path === 'máquina' || path === 'Domínio') {
      await gotoTab(page, 'inventario')
      if (path === 'utensílio') {
        await page.getByRole('button', { name: /^Panela,/ }).click()
        expected = { ...expected, ownedUtensils: ['pot'] }
      } else if (path === 'máquina') {
        await page.getByRole('button', { name: /^Frasco de conserva,/ }).click()
        expected = { ...expected, ownedMachines: ['mason-jar'] }
      } else {
        await page.locator('#mastery-farming').fill('2')
        await page.locator('#mastery-farming').press('Enter')
        expected = { ...expected, masteryLevels: { ...(saved.masteryLevels as object), farming: 2 } }
      }
    } else if (path === 'museu' || path === 'oferta' || path === 'preferência') {
      await openItem(page, path === 'museu' ? 'Shrimp' : 'Turnip', path === 'museu' ? 'Camarão' : 'Nabo')
      if (path === 'museu') {
        await page.getByRole('button', { name: 'Marcar como doado' }).click()
        expected = { ...expected, museumMarks: { shrimp: true } }
      } else if (path === 'oferta') {
        await page.getByRole('button', { name: 'Marcar oferta' }).first().click()
        expected = { ...expected, offeringMarks: { 'spring-sesajen': true } }
      } else {
        await page.getByRole('button', { name: 'Vender', exact: true }).click()
        expected = { ...expected, preferences: { turnip: 'sell' } }
      }
    } else if (path === 'presentes') {
      await openSettings(page)
      await page.getByLabel('Só presentes conhecidos do save').check()
      expected = { ...expected, giftScope: 'save-known' }
    } else if (path === 'idioma') {
      await page.locator('#language-select').selectOption('en')
      expected = { ...expected, language: 'en' }
    } else {
      await openPersonalState(page)
      if (path === 'importação') {
        expected = { ...saved, day: 17 }
        await page.locator('#personal-import').setInputFiles({ name: 'valido.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(expected)) })
      } else {
        await page.getByRole('button', { name: 'Limpar estado' }).click()
        await page.getByRole('button', { name: 'Confirmar limpeza' }).click()
        expected = { ...saved, day: null, season: null, year: null, townRank: null }
      }
    }
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(JSON.parse((await readPlayerStateBytes(page))!)).toEqual(expected)
  })
}
