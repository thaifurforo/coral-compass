import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  gotoTab,
  openApp,
  resetPlayerState,
  searchItem,
  setItemQuantityInSearch,
} from './support.ts'

const SCROLL_TOLERANCE = 2

const viewports = [
  { name: 'desktop', width: 1280, height: 800 },
  { name: '360 px', width: 360, height: 740 },
]

async function scrollY(page: Page): Promise<number> {
  return page.evaluate(() => window.scrollY)
}

async function expectScrollY(page: Page, expected: number) {
  await expect
    .poll(async () => Math.abs((await scrollY(page)) - expected))
    .toBeLessThanOrEqual(SCROLL_TOLERANCE)
}

async function openFromList(page: Page, opener: Locator): Promise<number> {
  await opener.scrollIntoViewIfNeeded()
  const before = await scrollY(page)
  await opener.click()
  return before
}

async function expectSheetOpened(page: Page) {
  await expect(page.locator('[data-sheet-title]')).toBeFocused()
  await expect
    .poll(() =>
      page.evaluate(() => {
        const sheet = document.querySelector('.item-sheet, .recipe-sheet')
        const top = sheet?.getBoundingClientRect().top ?? Number.NaN
        const atEnd = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2
        return Math.abs(top) <= 2 || atEnd
      }),
    )
    .toBe(true)
}

async function backTo(page: Page, buttonName: string, target: Locator, expectedY: number) {
  await page.getByRole('button', { name: buttonName, exact: true }).click()
  await expect(target).toBeFocused()
  await expectScrollY(page, expectedY)
}

async function groupMember(page: Page, group: Locator, name: string): Promise<Locator> {
  const listId = await group.getAttribute('aria-controls')
  return page
    .locator(`#${listId}`)
    .getByRole('button', { name: `${name}. Abre a ficha do item`, exact: true })
}

async function pressUntilFocused(page: Page, key: 'Tab' | 'Shift+Tab', target: Locator) {
  for (let step = 0; step < 300; step += 1) {
    if (await target.evaluate((element) => element === document.activeElement)) {
      return
    }
    await page.keyboard.press(key)
  }
  await expect(target).toBeFocused()
}

async function recipeSushi(page: Page) {
  await gotoTab(page, 'receitas')
  await page.locator('#recipe-name').fill('Sushi')
  return page.locator('.recipe-row').filter({ hasText: 'Sushi' }).first()
}

for (const viewport of viewports) {
  test.describe(`voltar ao mesmo ponto da tela, ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    test.beforeEach(async ({ page }) => {
      await resetPlayerState(page)
      await openApp(page)
    })

    test('Receitas: cada voltar devolve a rolagem e o foco, passo a passo', async ({ page }) => {
      const sushi = await recipeSushi(page)
      const y0 = await openFromList(page, sushi)
      await expectSheetOpened(page)

      const group = page.getByRole('button', { name: 'Qualquer Peixe' })
      await group.click()
      await expect(group).toHaveAttribute('aria-expanded', 'true')
      const bacalhau = await groupMember(page, group, 'Bacalhau')
      const y1 = await openFromList(page, bacalhau)
      await expectSheetOpened(page)

      const useSushiFromBacalhau = page.locator('.use-button').filter({ hasText: 'Sushi' }).first()
      const y2 = await openFromList(page, useSushiFromBacalhau)
      await expectSheetOpened(page)

      await group.click()
      const salmao = await groupMember(page, group, 'Salmão')
      const y3 = await openFromList(page, salmao)
      await expectSheetOpened(page)

      await backTo(page, 'Voltar à receita', salmao, y3)
      await expect(group).toHaveAttribute('aria-expanded', 'true')
      await backTo(page, 'Voltar à ficha', useSushiFromBacalhau, y2)
      await backTo(page, 'Voltar à receita', bacalhau, y1)
      await backTo(page, 'Voltar às receitas', sushi, y0)
      await expect(page.locator('#recipe-name')).toHaveValue('Sushi')
    })

    test('Busca: Arroz → Usos → Sushi → Qualquer Peixe → Bacalhau → Usos → Sushi → Qualquer Peixe → Salmão, voltando com foco e rolagem', async ({ page }) => {
      await gotoTab(page, 'busca')
      await searchItem(page, 'Arroz')
      const arroz = page
        .locator('.search-result')
        .filter({ has: page.locator('.search-result-name', { hasText: /^Arroz$/ }) })
      const y0 = await openFromList(page, arroz)
      await expectSheetOpened(page)

      const useSushiFromRice = page.locator('.use-button').filter({ hasText: 'Sushi' }).first()
      const y1 = await openFromList(page, useSushiFromRice)
      await expectSheetOpened(page)

      const group = page.getByRole('button', { name: 'Qualquer Peixe' })
      await group.click()
      const bacalhau = await groupMember(page, group, 'Bacalhau')
      const y2 = await openFromList(page, bacalhau)
      await expectSheetOpened(page)

      const useSushiFromCod = page.locator('.use-button').filter({ hasText: 'Sushi' }).first()
      const y3 = await openFromList(page, useSushiFromCod)
      await expectSheetOpened(page)

      await group.click()
      const salmao = await groupMember(page, group, 'Salmão')
      const y4 = await openFromList(page, salmao)
      await expectSheetOpened(page)

      await backTo(page, 'Voltar à receita', salmao, y4)
      await backTo(page, 'Voltar à ficha', useSushiFromCod, y3)
      await backTo(page, 'Voltar à receita', bacalhau, y2)
      await backTo(page, 'Voltar à ficha', useSushiFromRice, y1)
      await backTo(page, 'Voltar à busca', arroz, y0)
      await expect(page.getByLabel('Nome do item')).toHaveValue('Arroz')
    })

    test('Inventário: Peixe-anjo → Usos → Sushi → Qualquer Peixe → Salmão, voltando com foco e rolagem', async ({ page }) => {
      await gotoTab(page, 'busca')
      await searchItem(page, 'Peixe-anjo')
      await setItemQuantityInSearch(page, 'Peixe-anjo', '1')

      await gotoTab(page, 'inventario')
      const peixeAnjo = page.locator('.inventory-open').filter({ hasText: 'Peixe-anjo' })
      const y0 = await openFromList(page, peixeAnjo)
      await expectSheetOpened(page)

      const useSushi = page.locator('.use-button').filter({ hasText: 'Sushi' }).first()
      const y1 = await openFromList(page, useSushi)
      await expectSheetOpened(page)

      const group = page.getByRole('button', { name: 'Qualquer Peixe' })
      await group.click()
      const salmao = await groupMember(page, group, 'Salmão')
      const y2 = await openFromList(page, salmao)
      await expectSheetOpened(page)

      await backTo(page, 'Voltar à receita', salmao, y2)
      await backTo(page, 'Voltar à ficha', useSushi, y1)
      await backTo(page, 'Voltar ao inventário', peixeAnjo, y0)
    })

    test('Presentes: NPC → Peixe-anjo → Usos → Sushi → Qualquer Peixe → Salmão, voltando com foco e rolagem', async ({ page }) => {
      await gotoTab(page, 'presentes')
      await page.locator('#gift-npc').selectOption('alice')
      const peixeAnjo = page.locator('.gift-item-button').filter({ hasText: 'Peixe-anjo' })
      const y0 = await openFromList(page, peixeAnjo)
      await expectSheetOpened(page)

      const useSushi = page.locator('.use-button').filter({ hasText: 'Sushi' }).first()
      const y1 = await openFromList(page, useSushi)
      await expectSheetOpened(page)

      const group = page.getByRole('button', { name: 'Qualquer Peixe' })
      await group.click()
      const salmao = await groupMember(page, group, 'Salmão')
      const y2 = await openFromList(page, salmao)
      await expectSheetOpened(page)

      await backTo(page, 'Voltar à receita', salmao, y2)
      await backTo(page, 'Voltar à ficha', useSushi, y1)
      await backTo(page, 'Voltar aos presentes', peixeAnjo, y0)
      await expect(page.locator('#gift-npc')).toHaveValue('alice')
    })

    test('Qualquer Peixe com 69 membros: abre o último, volta à mesma posição e o grupo continua aberto', async ({ page }) => {
      const sushi = await recipeSushi(page)
      await sushi.click()
      await expectSheetOpened(page)

      const group = page.getByRole('button', { name: 'Qualquer Peixe' })
      await group.scrollIntoViewIfNeeded()
      const beforeGroup = await scrollY(page)
      await group.click()
      await expect(group).toHaveAttribute('aria-expanded', 'true')
      await expectScrollY(page, beforeGroup)

      const listId = await group.getAttribute('aria-controls')
      const members = page
        .locator(`#${listId}`)
        .getByRole('button', { name: /\. Abre a ficha do item$/ })
      await expect(members).toHaveCount(69)

      const last = members.last()
      const name = (await last.textContent())?.trim() ?? ''
      const y = await openFromList(page, last)
      expect(y).toBeGreaterThan(300)
      await expectSheetOpened(page)
      await expect(page.locator('[data-sheet-title]')).toHaveText(name)

      await backTo(page, 'Voltar à receita', last, y)
      await expect(group).toHaveAttribute('aria-expanded', 'true')
    })

    test('só teclado: Receitas abre, desce, volta passo a passo e fecha usando Tab, Shift+Tab e Enter', async ({ page }) => {
      const sushi = await recipeSushi(page)
      await page.locator('#recipe-name').focus()
      await pressUntilFocused(page, 'Tab', sushi)
      const y0 = await scrollY(page)
      await page.keyboard.press('Enter')
      await expectSheetOpened(page)

      const group = page.getByRole('button', { name: 'Qualquer Peixe' })
      await pressUntilFocused(page, 'Tab', group)
      await page.keyboard.press('Enter')
      await expect(group).toHaveAttribute('aria-expanded', 'true')

      const bacalhau = await groupMember(page, group, 'Bacalhau')
      await pressUntilFocused(page, 'Tab', bacalhau)
      const y1 = await scrollY(page)
      await page.keyboard.press('Enter')
      await expectSheetOpened(page)

      const useSushi = page.locator('.use-button').filter({ hasText: 'Sushi' }).first()
      await pressUntilFocused(page, 'Tab', useSushi)
      const y2 = await scrollY(page)
      await page.keyboard.press('Enter')
      await expectSheetOpened(page)

      const backToItem = page.getByRole('button', { name: 'Voltar à ficha', exact: true })
      await pressUntilFocused(page, 'Shift+Tab', backToItem)
      await page.keyboard.press('Enter')
      await expect(useSushi).toBeFocused()
      await expectScrollY(page, y2)

      const backToRecipe = page.getByRole('button', { name: 'Voltar à receita', exact: true })
      await pressUntilFocused(page, 'Shift+Tab', backToRecipe)
      await page.keyboard.press('Enter')
      await expect(bacalhau).toBeFocused()
      await expectScrollY(page, y1)

      const backToRecipes = page.getByRole('button', { name: 'Voltar às receitas', exact: true })
      await pressUntilFocused(page, 'Shift+Tab', backToRecipes)
      await page.keyboard.press('Enter')
      await expect(sushi).toBeFocused()
      await expectScrollY(page, y0)
    })

    test('controle que sumiu: sem erro, o foco vai para o título da tela', async ({ page }) => {
      await gotoTab(page, 'busca')
      await searchItem(page, 'Peixe-anjo')
      await setItemQuantityInSearch(page, 'Peixe-anjo', '1')

      await gotoTab(page, 'inventario')
      const peixeAnjo = page.locator('.inventory-open').filter({ hasText: 'Peixe-anjo' })
      await peixeAnjo.click()
      await expectSheetOpened(page)

      const quantity = page.getByRole('textbox', { name: 'Quantidade Peixe-anjo' })
      await quantity.fill('0')
      await quantity.blur()
      await expect(page.getByRole('heading', { name: 'Peixe-anjo', level: 1 })).toBeVisible()

      await page.getByRole('button', { name: 'Voltar ao inventário', exact: true }).click()
      await expect(page.getByRole('heading', { name: 'Inventário', level: 1 })).toBeFocused()
      await expect(page.locator('.inventory-open').filter({ hasText: 'Peixe-anjo' })).toHaveCount(0)
    })

    test('alterar estoque na lista e na ficha não move a tela nem o foco', async ({ page }) => {
      await gotoTab(page, 'busca')
      const row = page.locator('.search-hit-row').nth(20)
      const plusInList = row.getByRole('button', { name: 'Aumentar quantidade' })
      await plusInList.scrollIntoViewIfNeeded()
      const listY = await scrollY(page)
      await plusInList.click()
      await expect(plusInList).toBeFocused()
      await expectScrollY(page, listY)

      await row.locator('.search-result').click()
      await expectSheetOpened(page)
      const plusInSheet = page.getByRole('button', { name: 'Aumentar quantidade' })
      const sheetY = await scrollY(page)
      await plusInSheet.click()
      await expect(plusInSheet).toBeFocused()
      await expectScrollY(page, sheetY)
    })

    test('trocar de aba e de idioma não move a tela nem leva o foco para a ficha', async ({ page }) => {
      await gotoTab(page, 'busca')
      const language = page.locator('#language-select')
      await language.focus()
      const row = page.locator('.search-hit-row').nth(20)
      await row.scrollIntoViewIfNeeded()
      const y = await scrollY(page)

      await language.selectOption('en')
      await expect(language).toBeFocused()
      await expect(page.getByRole('heading', { name: 'Search item', level: 1 })).toBeVisible()
      await expect(page.locator('[data-sheet-title]')).toHaveCount(0)
      await expectScrollY(page, y)

      await gotoTab(page, 'receitas', 'en')
      await expect(page.getByRole('navigation', { name: 'Lookup sections' }).getByRole('button', { name: 'Recipes', exact: true })).toBeFocused()
      await expect(page.locator('[data-sheet-title]')).toHaveCount(0)
    })
  })
}
