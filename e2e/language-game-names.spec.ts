import { expect, test, type Page } from '@playwright/test'
import { copy } from '../src/ui/copy.ts'
import {
  gotoTab,
  openApp,
  openPersonalState,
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

async function visibleTexts(page: Page) {
  return page.evaluate(() => {
    const texts = new Set<string>()
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      texts.add(walker.currentNode.textContent?.trim() ?? '')
    }
    const attributes = ['aria-label', 'alt', 'title', 'placeholder']
    for (const element of document.body.querySelectorAll('*')) {
      for (const attribute of attributes) {
        texts.add(element.getAttribute(attribute)?.trim() ?? '')
      }
    }
    return [...texts].filter(Boolean)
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

  test('lista e ficha mostram o desbloqueio no idioma escolhido, sem aviso para a tradução editorial', async ({ page }) => {
    const cases = [
      { query: 'Auto seed', pt: 'Laboratório da Ling', en: 'Lings Lab' },
      { query: 'Bee house', pt: 'Captura 3', en: 'Catching 3' },
    ]
    for (const language of ['pt-BR', 'en'] as const) {
      await chooseLanguage(page, language)
      await gotoTab(page, 'receitas', language)
      for (const { query, pt, en } of cases) {
        const unlock = language === 'en' ? en : pt
        await page.locator('#recipe-name').fill(query)
        const row = page.locator('.recipe-row').first()
        await expect(row.locator('.recipe-missing')).toContainText(unlock)
        await expect(row.getByText(UNCONFIRMED)).toHaveCount(0)
        await row.click()

        const heading = page.getByRole('heading', { name: language === 'en' ? 'Unlock' : 'Desbloqueio', level: 2 })
        await expect(heading.locator('xpath=following-sibling::p[1]')).toHaveText(unlock)
        await expect(page.locator('.recipe-sheet > .alert', { hasText: UNCONFIRMED })).toHaveCount(0)
        await page.getByRole('button', { name: language === 'en' ? 'Back to recipes' : 'Voltar às receitas' }).click()
      }
    }
  })

  test('os demais desbloqueios editoriais aparecem nas fichas e, quando pendentes, nas listas', async ({ page }) => {
    const cases = [
      { query: 'Makeshift chest', pt: 'Disponível desde o início', en: 'Started with', listed: false },
      { query: 'Lumina sprinkler I', pt: 'Desenvolva na Câmara do Oráculo, depois de desbloquear a fazenda subaquática.', en: "Develop at Oracle's Chamber, after unlocking underwater farming.", listed: true },
      { query: 'Solar core', pt: 'Desbloqueie a fazenda subaquática', en: 'Unlock underwater farm', listed: true },
      { query: 'Extractor', pt: 'Colete uma Alga de bronze', en: 'harvest a Bronze kelp', listed: true },
      { query: 'Furnace', pt: 'Minere um Minério de bronze', en: 'mine a Bronze ore', listed: true },
      { query: 'Weather conch', pt: 'Complete a missão "Canção do Mar"', en: 'Complete Song of the Sea quest', listed: true },
    ]
    for (const language of ['pt-BR', 'en'] as const) {
      await chooseLanguage(page, language)
      await gotoTab(page, 'receitas', language)
      for (const { query, pt, en, listed } of cases) {
        const unlock = language === 'en' ? en : pt
        await page.locator('#recipe-name').fill(query)
        const row = page.locator('.recipe-row').first()
        await expect(row).toBeVisible()
        if (listed) {
          await expect(row.locator('.recipe-missing')).toContainText(unlock)
          await expect(row.getByText(UNCONFIRMED)).toHaveCount(0)
        }
        await row.click()
        const heading = page.getByRole('heading', { name: language === 'en' ? 'Unlock' : 'Desbloqueio', level: 2 })
        await expect(heading.locator('xpath=following-sibling::p[1]')).toHaveText(unlock)
        await expect(page.locator('.recipe-sheet > .alert', { hasText: UNCONFIRMED })).toHaveCount(0)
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
    await expect(page.getByLabel('Classificação da Cidade', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Fazenda subaquática liberada', { exact: true })).toBeVisible()
    await page.locator('#calendar-day').fill('1')
    await page.locator('#calendar-year').fill('1')
    await page.getByRole('button', { name: 'Atualizar calendário' }).click()
    await expect(page.getByAltText('Ícone do jogo: Nabo', { exact: true })).toBeVisible()

    await chooseLanguage(page, 'en')
    await expect(page.getByLabel('Town Rank', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Ocean farm unlocked', { exact: true })).toBeVisible()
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

  test('telas e rótulos acessíveis não mostram texto da interface do outro idioma', async ({ page }) => {
    const other = { 'pt-BR': 'en', en: 'pt-BR' } as const
    for (const language of ['pt-BR', 'en'] as const) {
      await chooseLanguage(page, language)
      const current = new Set<string>(Object.values(copy[language]))
      const foreign: string[] = Object.values(copy[other[language]]).filter((value) => !current.has(value))
      const foreignPrefixes = (['gameIconAlt', 'quantity', 'masteryLevel', 'recipesMissing'] as const).map(
        (key) => `${copy[other[language]][key]} `,
      )
      const expectNoForeignText = async (screen: string) => {
        const shown = await visibleTexts(page)
        expect(shown.length, screen).toBeGreaterThan(0)
        expect(
          shown.filter((value) => foreign.includes(value) || foreignPrefixes.some((prefix) => value.startsWith(prefix))),
          `${language}: ${screen}`,
        ).toEqual([])
      }

      for (const tab of ['busca', 'presentes', 'receitas', 'inventario', 'calendario'] as const) {
        await gotoTab(page, tab, language)
        await expectNoForeignText(tab)
      }
      await gotoTab(page, 'busca', language)
      await searchItem(page, 'Turnip')
      await page.locator('.search-hit-row:has(#search-quantity-turnip) .search-result').click()
      await expectNoForeignText('ficha do item')
      await gotoTab(page, 'receitas', language)
      await page.locator('#recipe-name').fill('Bee house')
      await page.locator('.recipe-row').first().click()
      await expectNoForeignText('ficha da receita')
      await openSettings(page, language)
      await expectNoForeignText('configurações')
      await page.getByRole('button', { name: copy[language].export, exact: true }).click()
      await page.getByRole('button', { name: copy[language].clearState, exact: true }).click()
      await expectNoForeignText('estado pessoal')
    }
  })

  test('data recusada é anunciada no idioma da tela e mantém o último valor válido', async ({ page }) => {
    const messages = { 'pt-BR': 'Dia precisa ser um inteiro de 1 a 28.', en: 'Day must be an integer from 1 to 28.' }
    await gotoTab(page, 'calendario')
    await page.locator('#calendar-day').fill('28')
    await page.locator('#calendar-year').fill('1')
    await page.locator('.calendar-form button[type="submit"]').click()
    await expect(page.getByRole('alert')).toHaveCount(0)

    for (const language of ['pt-BR', 'en'] as const) {
      await chooseLanguage(page, language)
      await page.locator('#calendar-day').fill('29')
      await page.locator('.calendar-form button[type="submit"]').click()
      await expect(page.getByRole('alert')).toHaveText(messages[language])
      await expect(page.locator('#calendar-day')).toHaveValue('28')
      expect(await storedState(page)).toMatchObject({ language, day: 28, year: 1 })
    }
  })

  test('trocar o idioma no Calendário traduz erro e resultados e mantém os campos não aplicados', async ({ page }) => {
    await gotoTab(page, 'calendario')
    const day = page.locator('#calendar-day')
    const year = page.locator('#calendar-year')
    const season = page.locator('#calendar-season')
    const submit = page.locator('.calendar-form button[type="submit"]')
    const turnip = page.locator('.planting-viable .planting-row').filter({ has: page.locator('img[alt$=": Nabo"], img[alt$=": Turnip"]') })

    await day.fill('29')
    await year.fill('1')
    await submit.click()
    await expect(page.getByRole('alert')).toHaveText('Dia precisa ser um inteiro de 1 a 28.')
    await chooseLanguage(page, 'en')
    await expect(page.getByRole('alert')).toHaveText('Day must be an integer from 1 to 28.')
    await chooseLanguage(page, 'pt-BR')

    await day.fill('20')
    await year.fill('1')
    await submit.click()
    await expect(turnip).toContainText('Plantio na Primavera, dia 20')
    await day.fill('29')
    await submit.click()
    await expect(page.getByRole('alert')).toHaveText('Dia precisa ser um inteiro de 1 a 28.')
    const before = await storedState(page)

    await day.fill('7')
    await year.fill('3')
    await season.selectOption('winter')
    await chooseLanguage(page, 'en')

    await expect(page.getByRole('alert')).toHaveText('Day must be an integer from 1 to 28.')
    await expect(day).toHaveValue('7')
    await expect(year).toHaveValue('3')
    await expect(season).toHaveValue('winter')
    await expect(season.locator('option')).toHaveText(['Spring', 'Summer', 'Fall', 'Winter'])
    await expect(turnip.getByRole('heading')).toHaveText('Turnip')
    await expect(turnip).toContainText('Planting in Spring, day 20')
    await expect(page.locator('main')).not.toContainText(/Plantio|Primavera|Colheita/i)
    expect(await storedState(page)).toEqual({ ...before, language: 'en' })

    await chooseLanguage(page, 'pt-BR')
    await expect(page.getByRole('alert')).toHaveText('Dia precisa ser um inteiro de 1 a 28.')
    await expect(day).toHaveValue('7')
    await expect(season.locator('option')).toHaveText(['Primavera', 'Verão', 'Outono', 'Inverno'])
    await expect(turnip).toContainText('Plantio na Primavera, dia 20')
    expect(await storedState(page)).toEqual(before)
  })

  test('arquivo inválido é anunciado, acompanha o idioma e mantém o estado pessoal', async ({ page }) => {
    await setTurnipQuantityFromSearch(page, '3')
    const before = await storedState(page)
    await openPersonalState(page)
    await page.locator('#personal-import').setInputFiles({
      name: 'invalido.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{'),
    })
    await expect(page.getByRole('alert')).toHaveText('Arquivo inválido. O estado atual foi mantido.')
    expect(await storedState(page)).toEqual(before)

    await chooseLanguage(page, 'en')
    await expect(page.getByRole('alert')).toHaveText('Invalid file. The current state was kept.')
    expect(await storedState(page)).toEqual({ ...before, language: 'en' })
  })
})
