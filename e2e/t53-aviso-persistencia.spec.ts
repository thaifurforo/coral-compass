import { expect, test, type Locator, type Page } from '@playwright/test'
import { gotoTab, openApp, openPersonalState, PLAYER_STATE_STORAGE_KEY, readPlayerStateBytes } from './support.ts'

const quota = /armazenamento do navegador está cheio/

async function blockWrites(page: Page) {
  await page.evaluate((key) => {
    const setItem = Storage.prototype.setItem
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Cota cheia no teste', 'QuotaExceededError')
      setItem.call(this, name, value)
    }
  }, PLAYER_STATE_STORAGE_KEY)
}

async function expectVisibleAlert(page: Page, alert: Locator, focus: Locator) {
  await expect(alert).toHaveCount(1)
  await expect(focus).toBeFocused()
  await expect.poll(async () => {
    const notice = await alert.boundingBox()
    const control = await focus.boundingBox()
    const { innerHeight, innerWidth, scrollWidth } = await page.evaluate(() => ({
      innerHeight: window.innerHeight,
      innerWidth: window.innerWidth,
      scrollWidth: document.documentElement.scrollWidth,
    }))
    return {
      fits: !!notice && notice.y >= 0 && notice.y + notice.height <= innerHeight &&
        notice.x >= 0 && notice.x + notice.width <= innerWidth,
      separate: !!notice && !!control && control.y >= notice.y + notice.height &&
        control.y + control.height <= innerHeight,
      overflows: scrollWidth > innerWidth,
    }
  }).toEqual({ fits: true, separate: true, overflows: false })
}

test('recusa no mesmo lote não desfaz preferência gravada antes da próxima quantidade', async ({ page }) => {
  await openApp(page)
  await page.locator('#item-name').fill('Nabo')
  await page.locator('.search-result').filter({ has: page.getByText('Nabo', { exact: true }) }).click()
  const sell = page.getByRole('button', { name: 'Vender', exact: true })
  const keep = await page.getByRole('button', { name: 'Manter', exact: true }).elementHandle()
  await sell.evaluate((button, { keep, key }) => {
    const setItem = Storage.prototype.setItem
    button.click()
    Storage.prototype.setItem = function (name, value) {
      if (name === key) throw new DOMException('Cota cheia no teste', 'QuotaExceededError')
      setItem.call(this, name, value)
    }
    try { keep.click() } finally { Storage.prototype.setItem = setItem }
  }, { keep: keep!, key: PLAYER_STATE_STORAGE_KEY })
  await expect(page.getByRole('alert').filter({ hasText: quota })).toHaveCount(1)
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({ preferences: { turnip: 'sell' } })

  const quantity = page.locator('#sheet-quantity-turnip')
  await quantity.fill('4')
  await quantity.press('Enter')
  await expect(page.getByRole('alert').filter({ hasText: quota })).toHaveCount(0)
  expect(JSON.parse((await readPlayerStateBytes(page))!)).toMatchObject({
    preferences: { turnip: 'sell' }, inventory: { turnip: 4 },
  })
  await expect(sell).toHaveAttribute('aria-pressed', 'true')
})

for (const viewport of [{ width: 390, height: 720 }, { width: 1280, height: 800 }]) {
  test.describe(`aviso dentro da janela em ${viewport.width} px`, () => {
    test.use({ viewport })

    test('Receitas: falha depois do grupo expandido, novo anúncio e volta à ficha', async ({ page }) => {
      await openApp(page)
      await gotoTab(page, 'receitas')
      await page.locator('#recipe-name').fill('Crawling critter scent')
      await page.locator('.recipe-row').filter({ hasText: 'Aroma para criaturas rastejantes' }).click()
      const group = page.getByRole('button', { name: 'Qualquer Flor', exact: true })
      await group.click()
      await expect(group).toHaveAttribute('aria-expanded', 'true')
      await blockWrites(page)
      const quantity = page.getByRole('textbox', { name: 'Quantidade Alga marinha', exact: true })
      const alert = page.getByRole('alert').filter({ hasText: quota })
      await quantity.fill('4')
      await quantity.press('Enter')
      await expect(quantity).toHaveValue('0')
      await expectVisibleAlert(page, alert, quantity)
      const firstAnnouncement = await alert.elementHandle()
      await quantity.fill('5')
      await quantity.press('Enter')
      await expectVisibleAlert(page, alert, quantity)
      expect(await firstAnnouncement!.evaluate((element) => element.isConnected)).toBe(false)
      await page.screenshot({ path: test.info().outputPath(`receita-${viewport.width}.png`) })

      await page.getByRole('button', { name: 'Alga marinha. Abre a ficha do item' }).click()
      await expectVisibleAlert(page, alert, page.locator('[data-sheet-title]'))
      await page.getByRole('button', { name: 'Voltar à receita' }).click()
      await expectVisibleAlert(page, alert, page.getByRole('button', { name: 'Alga marinha. Abre a ficha do item' }))
    })

    test('Inventário: falha na última linha de Domínio', async ({ page }) => {
      await openApp(page)
      await gotoTab(page, 'inventario')
      await blockWrites(page)
      const level = page.locator('#mastery-combat')
      await level.scrollIntoViewIfNeeded()
      await level.fill('2')
      await level.press('Enter')
      await expect(level).toHaveValue('')
      await level.focus()
      await expectVisibleAlert(page, page.getByRole('alert').filter({ hasText: quota }), level)
      await page.screenshot({ path: test.info().outputPath(`dominio-${viewport.width}.png`) })
    })

    test('Estado pessoal: falha ao confirmar a limpeza', async ({ page }) => {
      await openApp(page)
      await openPersonalState(page)
      await page.getByRole('button', { name: 'Limpar estado' }).click()
      await blockWrites(page)
      const confirm = page.getByRole('button', { name: 'Confirmar limpeza' })
      await confirm.click()
      await expectVisibleAlert(page, page.getByRole('alert').filter({ hasText: quota }), confirm)
      await page.screenshot({ path: test.info().outputPath(`limpeza-${viewport.width}.png`) })
    })
  })
}

test('aviso e controle cabem em 320 × 300 após recusa na limpeza e no Calendário', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 300 })
  await openApp(page)
  await openPersonalState(page)
  await page.getByRole('button', { name: 'Limpar estado' }).click()
  await blockWrites(page)
  const confirm = page.getByRole('button', { name: 'Confirmar limpeza' })
  const alert = page.getByRole('alert').filter({ hasText: quota })
  await confirm.click()
  await expectVisibleAlert(page, alert, confirm)
  await gotoTab(page, 'calendario')
  await page.locator('#calendar-day').fill('20')
  await page.locator('#calendar-year').fill('1')
  const apply = page.getByRole('button', { name: 'Atualizar calendário' })
  await apply.click()
  await expectVisibleAlert(page, alert, apply)
})

async function showPersistenceAlert(page: Page) {
  await openApp(page)
  await openPersonalState(page)
  await page.getByRole('button', { name: 'Limpar estado' }).click()
  await blockWrites(page)
  await page.getByRole('button', { name: 'Confirmar limpeza' }).click()
  const alert = page.getByRole('alert').filter({ hasText: quota })
  await expect(alert).toHaveCount(1)
  return alert
}

async function partiallyCover(button: Locator) {
  return button.evaluate((element) => {
    const notice = document.querySelector('.persistence-alert')!.getBoundingClientRect()
    window.scrollBy(0, element.getBoundingClientRect().top - notice.bottom + 12)
    const { top, bottom, left, width } = element.getBoundingClientRect()
    const x = left + width / 2
    const y = notice.bottom + 2
    return { x, y, partial: top < notice.bottom && bottom > y && element.contains(document.elementFromPoint(x, y)) }
  })
}

test('clique real na parte visível de um botão parcialmente encoberto abre Configurações', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 500 })
  await showPersistenceAlert(page)
  const settings = page.getByRole('button', { name: 'Configurações', exact: true })
  const { x, y, partial } = await partiallyCover(settings)
  expect(partial).toBe(true)
  const before = await page.evaluate(() => window.scrollY)
  await page.mouse.move(x, y)
  await page.mouse.down()
  expect(await page.evaluate(() => window.scrollY)).toBe(before)
  await page.mouse.up()
  await expect(page.getByRole('heading', { name: 'Configurações', exact: true })).toBeVisible()
})

test('Tab e Shift+Tab revelam o foco atrás do aviso', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 420 })
  const alert = await showPersistenceAlert(page)
  const settings = page.getByRole('button', { name: 'Configurações', exact: true })
  const exportButton = page.getByRole('button', { name: 'Exportar', exact: true })
  await settings.focus()
  expect((await partiallyCover(exportButton)).partial).toBe(true)
  await page.keyboard.press('Tab')
  await expectVisibleAlert(page, alert, exportButton)
  expect((await partiallyCover(settings)).partial).toBe(true)
  await page.keyboard.press('Shift+Tab')
  await expectVisibleAlert(page, alert, settings)
})

test('Enter revela controle já focado após rolagem sob o aviso', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 420 })
  const alert = await showPersistenceAlert(page)
  const settings = page.getByRole('button', { name: 'Configurações', exact: true })
  const exportButton = page.getByRole('button', { name: 'Exportar', exact: true })
  await exportButton.focus()
  await page.keyboard.press('Shift+Tab')
  await expect(settings).toBeFocused()
  expect((await partiallyCover(settings)).partial).toBe(true)

  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Configurações', exact: true })).toBeVisible()
  await expectVisibleAlert(page, alert, settings)
})

test.describe('aviso a 200% de zoom em 320 × 300', () => {
  // Metade da janela CSS com escala de dispositivo 2 mantém a captura em 320 × 300.
  test.use({ viewport: { width: 160, height: 150 }, deviceScaleFactor: 2 })

  test('limita a altura e permite ler o texto completo pelo teclado', async ({ page }) => {
    const alert = await showPersistenceAlert(page)
    const region = page.locator('.persistence-alert')
    const box = (await region.boundingBox())!
    expect(box.height).toBeLessThanOrEqual(60)
    expect(box.x + box.width).toBeLessThanOrEqual(160)
    await expect(region).toHaveAttribute('tabindex', '0')
    await region.focus()
    await expect(region).toBeFocused()
    await page.keyboard.press('End')
    await expect.poll(() => region.evaluate((element) => ({
      scrolled: element.scrollTop > 0,
      endVisible: element.scrollTop + element.clientHeight >= element.scrollHeight - 1,
    }))).toEqual({ scrolled: true, endVisible: true })
    await expect(alert).toContainText('O catálogo continua disponível.')
    await page.screenshot({ path: test.info().outputPath('aviso-zoom-200.png') })
  })
})
