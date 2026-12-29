import { expect, test, type Page } from '@playwright/test'
import {
  gotoTab,
  openApp,
  openSettings,
  PLAYER_STATE_STORAGE_KEY,
  resetPlayerState,
  searchItem,
  setTurnipQuantityFromSearch,
  type E2eUiLanguage,
} from './support.ts'

const UNCONFIRMED = 'Texto em pt-BR não confirmado. A tela mostra o nome em inglês.'

async function chooseLanguage(page: Page, language: E2eUiLanguage) {
  await page.locator('#language-select').selectOption(language)
}

async function storedState(page: Page) {
  return page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? '{}'), PLAYER_STATE_STORAGE_KEY)
}

async function fillStorage(page: Page) {
  await page.evaluate(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException('cheio', 'QuotaExceededError')
    }
  })
}

test.describe('idioma', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('troca para inglês e volta exibindo o nome do jogo em pt-BR', async ({ page }) => {
    await searchItem(page, 'na')
    await expect(page.getByRole('button', { name: /Nabo/i }).first()).toBeVisible()

    await page.locator('#language-select').selectOption('en')
    await expect(page.getByRole('heading', { name: 'Search item', level: 1 })).toBeVisible()
    await searchItem(page, 'tu')
    await expect(page.getByRole('button', { name: /Turnip/i }).first()).toBeVisible()

    await page.locator('#language-select').selectOption('pt-BR')
    await searchItem(page, 'na')
    await expect(page.getByRole('button', { name: /Nabo/i }).first()).toBeVisible()
    await expect(page.getByRole('button', { name: /Turnip/i })).toHaveCount(0)
  })

  test('lista e ficha mostram o mesmo desbloqueio, com aviso só no texto pendente em pt-BR', async ({ page }) => {
    const cases = [
      { query: 'Auto seed', pt: 'Lings Lab', en: 'Lings Lab', pending: true },
      { query: 'Bee house', pt: 'Captura 3', en: 'Catching 3', pending: false },
    ]
    for (const language of ['pt-BR', 'en'] as const) {
      await chooseLanguage(page, language)
      await gotoTab(page, 'receitas', language)
      for (const { query, pt, en, pending } of cases) {
        const unlock = language === 'en' ? en : pt
        await page.locator('#recipe-name').fill(query)
        const row = page.locator('.recipe-row').first()
        await expect(row.locator('.recipe-missing')).toContainText(unlock)
        await row.click()

        const heading = page.getByRole('heading', { name: language === 'en' ? 'Unlock' : 'Desbloqueio', level: 2 })
        await expect(heading.locator('xpath=following-sibling::p[1]')).toHaveText(unlock)
        await expect(page.locator('.recipe-sheet > .alert', { hasText: UNCONFIRMED })).toHaveCount(
          pending && language === 'pt-BR' ? 1 : 0,
        )
        await page.getByRole('button', { name: language === 'en' ? 'Back to recipes' : 'Voltar às receitas' }).click()
      }
    }
  })

  test('trocar o idioma mantém o estado pessoal', async ({ page }) => {
    await setTurnipQuantityFromSearch(page, '3')
    await page.getByRole('button', { name: 'Vender', exact: true }).click()
    const before = await storedState(page)
    expect(before).toMatchObject({ language: 'pt-BR', inventory: { turnip: 3 }, preferences: { turnip: 'sell' } })

    await chooseLanguage(page, 'en')
    await expect(page.getByRole('heading', { name: 'Turnip', level: 1 })).toBeVisible()
    expect(await storedState(page)).toEqual({ ...before, language: 'en' })

    await chooseLanguage(page, 'pt-BR')
    await expect(page.getByRole('heading', { name: 'Nabo', level: 1 })).toBeVisible()
    expect(await storedState(page)).toEqual(before)
  })

  test('o ícone do Calendário tem texto alternativo no idioma da tela', async ({ page }) => {
    await gotoTab(page, 'calendario')
    await page.locator('#calendar-day').fill('1')
    await page.locator('#calendar-year').fill('1')
    await page.getByRole('button', { name: 'Atualizar calendário' }).click()
    await expect(page.getByAltText('Ícone do jogo: Nabo', { exact: true })).toBeVisible()

    await chooseLanguage(page, 'en')
    await expect(page.getByAltText('Game icon: Turnip', { exact: true })).toBeVisible()
    await expect(page.getByAltText(/Ícone do jogo/)).toHaveCount(0)
  })

  test('erros na tela são anunciados e acompanham a troca de idioma', async ({ page }) => {
    await setTurnipQuantityFromSearch(page, '3')
    await gotoTab(page, 'inventario')
    await page.locator('#mastery-farming').fill('99')
    await page.locator('#mastery-farming').blur()
    await page.locator('#quantity-turnip').fill('x')
    await page.locator('#quantity-turnip').blur()
    await expect(page.getByRole('alert')).toHaveText([/^O nível de Domínio/, /^A quantidade precisa/])

    await chooseLanguage(page, 'en')
    await expect(page.getByRole('alert')).toHaveText([/^Mastery level must/, /^Quantity must/])

    await openSettings(page, 'en')
    await fillStorage(page)
    await page.locator('#gift-scope-save').click()
    await expect(page.getByRole('alert')).toHaveText(/^The personal state could not be saved/)
  })

  test('falha do catálogo aparece no idioma escolhido', async ({ page }) => {
    await page.route('**/catalog.json*', (route) => route.abort())
    await page.goto('/')
    await expect(page.getByRole('alert')).toHaveText('Não foi possível carregar o catálogo. Os itens não foram inventados.')

    await chooseLanguage(page, 'en')
    await expect(page.getByRole('alert')).toHaveText('The catalog could not be loaded. No items were made up.')
  })
})
