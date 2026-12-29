import { expect, test, type Locator, type Page } from '@playwright/test'
import {
  gotoTab,
  openApp,
  PLAYER_STATE_STORAGE_KEY,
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
        const top = (sheet?.getBoundingClientRect().top ?? Number.NaN) + window.scrollY
        const max = document.documentElement.scrollHeight - window.innerHeight
        return Math.abs(window.scrollY - Math.min(top, max)) <= 2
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

async function clickTwiceInOneTurn(control: Locator) {
  await control.evaluate((button: HTMLButtonElement) => {
    button.click()
    button.click()
  })
}

for (const viewport of viewports) {
  test.describe(`voltar ao mesmo ponto da tela, ${viewport.name}`, () => {
    test.use({ viewport: { width: viewport.width, height: viewport.height } })

    test.beforeEach(async ({ page }) => {
      await resetPlayerState(page)
      await openApp(page)
    })

    test('a primeira montagem deixa o foco no corpo da página', async ({ page }) => {
      await expect(page.locator('body')).toBeFocused()
      await expectScrollY(page, 0)
    })

    test('abrir duas vezes no mesmo turno empilha só uma ficha', async ({ page }) => {
      const sushi = await recipeSushi(page)
      await sushi.click()
      const group = page.getByRole('button', { name: 'Qualquer Peixe' })
      await group.click()
      const cod = await groupMember(page, group, 'Bacalhau')

      await clickTwiceInOneTurn(cod)
      await expectSheetOpened(page)
      const back = page.getByRole('button', { name: 'Voltar à receita', exact: true })
      await back.click()
      await expect(cod).toBeFocused()
    })

    test('voltar duas vezes no mesmo turno desempilha só uma ficha', async ({ page }) => {
      await (await recipeSushi(page)).click()
      const group = page.getByRole('button', { name: 'Qualquer Peixe' })
      await group.click()
      const cod = await groupMember(page, group, 'Bacalhau')
      await cod.click()

      const back = page.getByRole('button', { name: 'Voltar à receita', exact: true })
      await clickTwiceInOneTurn(back)
      await expect(cod).toBeFocused()
      await expect(page.locator('[data-sheet-title]')).toHaveText('Sushi')
    })

    test('Busca: voltar traz o Nabo reordenado para a área visível com o mínimo de rolagem', async ({ page }) => {
      await page.locator('#search-sort').selectOption('quantity-desc')
      const turnip = page.locator('.search-result').filter({
        has: page.getByText('Nabo', { exact: true }),
      })
      const savedY = await openFromList(page, turnip)
      expect(savedY).toBeGreaterThan(viewport.height)
      await page.getByRole('button', { name: 'Aumentar quantidade' }).click()
      await page.getByRole('button', { name: 'Voltar à busca', exact: true }).click()
      await expect(turnip).toBeFocused()
      await expect.poll(() => turnip.evaluate((element) => element.getBoundingClientRect().top))
        .toBeGreaterThanOrEqual(-SCROLL_TOLERANCE)
      await expect.poll(() => turnip.evaluate((element) => element.getBoundingClientRect().top))
        .toBeLessThanOrEqual(SCROLL_TOLERANCE)
    })

    const removals = [
      { mode: 'clique', index: 1, next: 'Nabo' },
      { mode: 'teclado', index: 2, next: 'Bacalhau' },
      { mode: 'zero digitado', index: 0, next: 'Bacalhau' },
    ] as const

    for (const { mode, index, next } of removals) {
      test(`Inventário: remoção por ${mode} foca o controle equivalente de ${next}`, async ({ page }) => {
        for (const name of ['Arroz', 'Bacalhau', 'Nabo']) {
          await searchItem(page, name)
          await setItemQuantityInSearch(page, new RegExp(`^${name}$`), '1')
        }
        await gotoTab(page, 'inventario')
        const rows = page.locator('.inventory-row').filter({ has: page.locator('.inventory-open') })
        const removedRow = rows.nth(index)
        const nextRow = rows.filter({ has: page.locator('.inventory-open').filter({ hasText: next }) })
        const control = mode === 'zero digitado'
          ? removedRow.getByRole('textbox')
          : removedRow.getByRole('button', { name: 'Diminuir quantidade' })
        const nextControl = mode === 'zero digitado'
          ? nextRow.getByRole('textbox', { name: `Quantidade ${next}` })
          : nextRow.getByRole('button', { name: 'Diminuir quantidade' })

        await control.scrollIntoViewIfNeeded()
        const y = await scrollY(page)
        if (mode === 'zero digitado') {
          await control.fill('0')
          await control.press('Enter')
        } else if (mode === 'teclado') {
          await control.press('Enter')
        } else {
          await control.click()
        }
        await expect(rows).toHaveCount(2)
        await expect(nextControl).toBeFocused()
        await expectScrollY(page, y)
      })
    }

    test('Inventário: ao zerar o último item, revela o título focado com o mínimo de rolagem', async ({ page }) => {
      await searchItem(page, 'Arroz')
      await setItemQuantityInSearch(page, /^Arroz$/, '1')
      await gotoTab(page, 'inventario')
      const riceQuantity = page.getByRole('textbox', { name: 'Quantidade Arroz' })
      await riceQuantity.fill('0')
      await riceQuantity.evaluate((element) => element.scrollIntoView({ block: 'start' }))
      const title = page.getByRole('heading', { name: 'Inventário', level: 1 })
      const titleY = await title.evaluate((element) => element.getBoundingClientRect().top + window.scrollY)
      expect(await scrollY(page)).toBeGreaterThan(titleY)
      await riceQuantity.press('Enter')
      await expect(riceQuantity).toHaveCount(0)
      await expect(title).toBeFocused()
      await expect(title).toBeInViewport({ ratio: 1 })
      await expectScrollY(page, titleY)
    })

    test('Inventário: ao zerar a última linha, revela o controle anterior fora da área visível', async ({ page }) => {
      for (const name of ['Arroz', 'Nabo']) {
        await searchItem(page, name)
        await setItemQuantityInSearch(page, new RegExp(`^${name}$`), '1')
      }
      await gotoTab(page, 'inventario')
      const last = page.getByRole('textbox', { name: 'Quantidade Nabo' })
      const previous = page.getByRole('textbox', { name: 'Quantidade Arroz' })
      await last.fill('0')
      await last.evaluate((element) => element.scrollIntoView({ block: 'start' }))
      const previousY = await previous.evaluate((element) => element.getBoundingClientRect().top + window.scrollY)
      expect(await scrollY(page)).toBeGreaterThan(previousY)
      await last.press('Enter')
      await expect(previous).toBeFocused()
      await expect(previous).toBeInViewport({ ratio: 1 })
      await expectScrollY(page, previousY)
    })

    test('Inventário: zerar ao sair do campo preserva o foco recebido fora da linha', async ({ page }) => {
      await searchItem(page, 'Arroz')
      await setItemQuantityInSearch(page, /^Arroz$/, '1')
      await gotoTab(page, 'inventario')
      const riceQuantity = page.getByRole('textbox', { name: 'Quantidade Arroz' })
      await riceQuantity.fill('0')
      const filter = page.locator('#inventory-item-name')
      await filter.click()
      await expect(riceQuantity).toHaveCount(0)
      await expect(filter).toBeFocused()
    })

    test('Busca e ficha: zerar com o botão menos passa o foco para o botão mais sem rolar', async ({ page }) => {
      await searchItem(page, 'Arroz')
      await setItemQuantityInSearch(page, /^Arroz$/, '1')
      const row = page.locator('.search-hit-row').filter({
        has: page.locator('.search-result-name', { hasText: /^Arroz$/ }),
      })
      for (const scope of [row, page.getByRole('main')]) {
        const minus = scope.getByRole('button', { name: 'Diminuir quantidade' })
        const plus = scope.getByRole('button', { name: 'Aumentar quantidade' })
        await minus.scrollIntoViewIfNeeded()
        await minus.focus()
        const y = await scrollY(page)
        await page.keyboard.press('Enter')
        await expect(scope.getByRole('textbox', { name: 'Quantidade Arroz' })).toHaveValue('0')
        await expect(minus).toBeDisabled()
        await expect(plus).toBeFocused()
        await expectScrollY(page, y)

        if (scope === row) {
          await plus.click()
          await row.locator('.search-result').click()
        }
      }
    })

    test('Busca e ficha: Enter confirma a edição sem tirar o foco nem gravar de novo ao sair', async ({ page }) => {
      await searchItem(page, 'Arroz')
      const arroz = page.locator('.search-result').filter({ has: page.getByText('Arroz', { exact: true }) })
      const quantity = page.getByRole('textbox', { name: 'Quantidade Arroz', exact: true })
      await page.evaluate((playerKey) => {
        const setItem = Storage.prototype.setItem
        let writes = 0
        document.body.dataset.playerWrites = '0'
        Storage.prototype.setItem = function (key, value) {
          setItem.call(this, key, value)
          if (key === playerKey) {
            document.body.dataset.playerWrites = String(++writes)
          }
        }
      }, PLAYER_STATE_STORAGE_KEY)
      const body = page.locator('body')

      for (const [value, writes] of [['2', '1'], ['0', '2']]) {
        await quantity.fill(value)
        const y = await scrollY(page)
        await quantity.press('Enter')
        await expect(body).toHaveAttribute('data-player-writes', writes)
        await expect(quantity).toBeFocused()
        await expectScrollY(page, y)
        await quantity.blur()
        await expect(body).toHaveAttribute('data-player-writes', writes)
        if (value === '2') {
          await arroz.click()
          await expect(quantity).toHaveValue('2')
        }
      }
      await expect(page.locator('[data-sheet-title]')).toHaveText('Arroz')
      await expect(quantity).toHaveValue('0')
    })

    test('a ficha foca o título sem contorno e preserva o contorno dos controles de teclado', async ({ page }) => {
      await searchItem(page, 'Arroz')
      const arroz = page.locator('.search-result').filter({ has: page.getByText('Arroz', { exact: true }) })
      await page.locator('#item-name').focus()
      await pressUntilFocused(page, 'Tab', arroz)
      await expect(arroz).toHaveCSS('outline-width', '3px')
      await arroz.click()
      const title = page.getByRole('heading', { name: 'Arroz', level: 1 })
      await expect(title).toBeFocused()
      await expect(title).toHaveCSS('outline-style', 'none')

      const back = page.getByRole('button', { name: 'Voltar à busca' })
      await pressUntilFocused(page, 'Shift+Tab', back)
      await page.keyboard.press('Enter')
      await expect(arroz).toBeFocused()
      await expect(arroz).toHaveCSS('outline-width', '3px')
      await page.keyboard.press('Enter')
      await expect(title).toBeFocused()
      await expect(title).toHaveCSS('outline-style', 'none')
    })

    test('Receitas: voltar foca a ocorrência que abriu o mesmo item em dois grupos', async ({ page }) => {
      await gotoTab(page, 'receitas')
      await page.locator('#recipe-name').fill('Torta de frutas')
      await page.locator('.recipe-row').filter({ hasText: 'Torta de frutas' }).first().click()

      const groups = page.getByRole('button', { name: 'Qualquer Fruta' })
      await expect(groups).toHaveCount(2)
      for (const group of await groups.all()) {
        await group.click()
        const avocado = await groupMember(page, group, 'Abacate')
        const y = await openFromList(page, avocado)
        await backTo(page, 'Voltar à receita', avocado, y)
      }
    })

    test('sair de uma ficha pela aba preserva foco e rolagem da troca', async ({ page }) => {
      await (await recipeSushi(page)).click()
      await expectSheetOpened(page)
      const y = await scrollY(page)
      const searchTab = page.locator('nav.tabs').getByRole('button', { name: 'Busca', exact: true })
      await searchTab.evaluate((button: HTMLButtonElement) => {
        button.focus({ preventScroll: true })
        button.click()
      })
      await expect(searchTab).toHaveAttribute('aria-current', 'page')
      await expect(searchTab).toBeFocused()
      await expect(page.locator('[data-sheet-title]')).toHaveCount(0)
      await expectScrollY(page, y)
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
      await group.focus()
      const beforeGroup = await scrollY(page)
      await group.press('Enter')
      await expect(group).toHaveAttribute('aria-expanded', 'true')
      await expect(group).toBeFocused()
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
      await peixeAnjo.evaluate((element) => element.scrollIntoView({ block: 'start' }))
      await peixeAnjo.click()
      await expectSheetOpened(page)

      const quantity = page.getByRole('textbox', { name: 'Quantidade Peixe-anjo' })
      await quantity.fill('0')
      await quantity.blur()
      await expect(page.getByRole('heading', { name: 'Peixe-anjo', level: 1 })).toBeVisible()

      await page.getByRole('button', { name: 'Voltar ao inventário', exact: true }).click()
      const title = page.getByRole('heading', { name: 'Inventário', level: 1 })
      await expect(title).toBeFocused()
      await expect(title).toBeInViewport({ ratio: 1 })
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

    test('trocar de idioma mantém o item em vista; trocar de aba não leva o foco para a ficha', async ({ page }) => {
      await gotoTab(page, 'busca')
      const language = page.locator('#language-select')
      await language.focus()
      const row = page.locator('.search-hit-row').filter({ has: page.locator('#search-quantity-aged-gesha-coffee') })
      await row.evaluate((item) => item.scrollIntoView({ block: 'start' }))
      await expect(row).toBeInViewport()
      const top = await row.evaluate((item) => item.getBoundingClientRect().top)

      await language.selectOption('en')
      await expect(language).toBeFocused()
      await expect(page.getByRole('heading', { name: 'Search item', level: 1 })).toBeVisible()
      await expect(page.locator('[data-sheet-title]')).toHaveCount(0)
      await expect(row).toBeInViewport()
      await expect.poll(async () => Math.abs(await row.evaluate((item) => item.getBoundingClientRect().top) - top))
        .toBeLessThanOrEqual(SCROLL_TOLERANCE)

      await gotoTab(page, 'receitas', 'en')
      await expect(page.getByRole('navigation', { name: 'Lookup sections' }).getByRole('button', { name: 'Recipes', exact: true })).toBeFocused()
      await expect(page.locator('[data-sheet-title]')).toHaveCount(0)
    })
  })
}
