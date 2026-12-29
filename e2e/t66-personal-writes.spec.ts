import { expect, test, type Page } from '@playwright/test'
import { gotoTab, openApp, openSettings, PLAYER_STATE_STORAGE_KEY, readPlayerStateBytes } from './support.ts'

async function sameTick(page: Page, selectors: string[]) {
  await page.evaluate((targets) => {
    for (const selector of targets) {
      document.querySelector<HTMLElement>(selector)!.click()
    }
  }, selectors)
}

async function refuseWrite(page: Page, attempt: number) {
  await page.evaluate(({ key, attempt }) => {
    const setItem = Storage.prototype.setItem
    let writes = 0
    Storage.prototype.setItem = function (name, value) {
      if (name === key && ++writes === attempt) throw new DOMException('Cota cheia', 'QuotaExceededError')
      setItem.call(this, name, value)
    }
  }, { key: PLAYER_STATE_STORAGE_KEY, attempt })
}

const increase = (id: string) => `.quantity-field:has(#${id}) .quantity-step:last-child`
const pot = 'button[aria-label^="Panela,"]'
const furnace = 'button[aria-label^="Fornalha,"]'

test('duas chaves de estoque sobrevivem aos cliques na mesma busca', async ({ page }) => {
  await openApp(page)
  await sameTick(page, [increase('search-quantity-turnip'), increase('search-quantity-shrimp')])
  await expect(page.locator('#search-quantity-turnip')).toHaveValue('1')
  await expect(page.locator('#search-quantity-shrimp')).toHaveValue('1')
  expect(JSON.parse((await readPlayerStateBytes(page))!).inventory).toEqual({ turnip: 1, shrimp: 1 })
})

for (const refused of [0, 1, 2]) {
  test(`utensílio e máquina no mesmo lote (escrita recusada: ${refused || 'nenhuma'})`, async ({ page }) => {
    await openApp(page)
    await gotoTab(page, 'inventario')
    await refuseWrite(page, refused)
    await sameTick(page, [pot, furnace])

    await expect(page.locator(pot)).toHaveAttribute('aria-pressed', String(refused !== 1))
    await expect(page.locator(furnace)).toHaveAttribute('aria-pressed', String(refused !== 2))
    await expect(page.getByRole('alert')).toHaveCount(refused === 2 ? 1 : 0)
    expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({
      ownedUtensils: refused === 1 ? [] : ['pot'],
      ownedMachines: refused === 2 ? [] : ['furnace'],
    })
  })
}

test('Domínio e máquina são gravados no mesmo lote', async ({ page }) => {
  await openApp(page)
  await gotoTab(page, 'inventario')
  await page.locator('#mastery-farming').fill('2')
  await page.evaluate((selector) => {
    document.querySelector<HTMLInputElement>('#mastery-farming')!.blur()
    document.querySelector<HTMLButtonElement>(selector)!.click()
  }, furnace)
  await expect(page.locator('#mastery-farming')).toHaveValue('2')
  await expect(page.locator(furnace)).toHaveAttribute('aria-pressed', 'true')
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({
    masteryLevels: { farming: 2 }, ownedMachines: ['furnace'],
  })
})

for (const item of [
  { id: 'shrimp', query: 'Shrimp', mark: 'Marcar como doado', marked: 'Desmarcar doação', expected: { museumMarks: { shrimp: true } } },
  { id: 'turnip', query: 'Turnip', mark: 'Marcar oferta', marked: 'Desmarcar oferta', expected: { offeringMarks: { 'spring-sesajen': true } } },
]) {
  test(`marcação e preferência da ficha (${item.query})`, async ({ page }) => {
    await openApp(page)
    await page.locator('#item-name').fill(item.query)
    await page.locator(`.search-hit-row:has(#search-quantity-${item.id}) .search-result`).click()
    await expect(page.getByRole('button', { name: item.mark }).first()).toBeVisible()
    await sameTick(page, ['.sheet-grid .mark-button', '.preference-actions button:first-child'])
    await expect(page.getByRole('button', { name: item.marked }).first()).toBeVisible()
    await expect(page.locator('.preference-actions button:first-child')).toHaveAttribute('aria-pressed', 'true')
    expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({
      ...item.expected, preferences: { [item.id]: 'sell' },
    })
  })
}

test('escopo de presentes e idioma são gravados no mesmo lote', async ({ page }) => {
  await openApp(page)
  await openSettings(page)
  await page.evaluate(() => {
    const language = document.querySelector<HTMLSelectElement>('#language-select')!
    language.value = 'en'
    language.dispatchEvent(new Event('change', { bubbles: true }))
    document.querySelector<HTMLInputElement>('#gift-scope-save')!.click()
  })
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
  await expect(page.locator('#gift-scope-save')).toBeChecked()
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({ language: 'en', giftScope: 'save-known' })
})

for (const { order, refuseDate } of [
  { order: 'idioma antes da data', refuseDate: false },
  { order: 'data antes do idioma', refuseDate: false },
  { order: 'data antes do idioma', refuseDate: true },
]) {
  test(`mantém data no mesmo lote: ${order}${refuseDate ? ' (data recusada)' : ''}`, async ({ page }) => {
    await openApp(page)
    await gotoTab(page, 'calendario')
    await page.locator('#calendar-day').fill('12')
    await page.locator('#calendar-year').fill('2')
    if (refuseDate) await refuseWrite(page, 1)
    await page.evaluate((languageFirst) => {
      const changeLanguage = () => {
        const language = document.querySelector<HTMLSelectElement>('#language-select')!
        language.value = 'en'
        language.dispatchEvent(new Event('change', { bubbles: true }))
      }
      const apply = () => document.querySelector<HTMLButtonElement>('.calendar-form button[type=submit]')!.click()
      if (languageFirst) {
        changeLanguage()
        apply()
      } else {
        apply()
        changeLanguage()
      }
    }, order === 'idioma antes da data')
    await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible()
    await expect(page.locator('.date-summary')).toContainText('12')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    await expect(page.getByRole('alert')).toHaveCount(0)
    expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({ language: 'en', day: 12, year: 2 })
  })
}
