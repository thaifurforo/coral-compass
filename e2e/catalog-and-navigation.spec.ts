import { expect, test } from '@playwright/test'
import { gotoTab, openApp, PLAYER_STATE_STORAGE_KEY, readPlayerStateBytes, resetPlayerState } from './support.ts'

test.describe('primeira abertura e navegação', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
  })

  test('carrega o catálogo e troca entre as cinco abas', async ({ page }) => {
    await openApp(page)

    await expect(page.getByText('A data ainda não foi informada.')).toBeVisible()

    await gotoTab(page, 'presentes')
    await expect(page.getByRole('heading', { name: 'Presentes', level: 1 })).toBeVisible()

    await gotoTab(page, 'receitas')
    await expect(page.getByRole('heading', { name: 'Receitas', level: 1 })).toBeVisible()

    await gotoTab(page, 'inventario')
    await expect(page.getByRole('heading', { name: 'Inventário', level: 1 })).toBeVisible()

    await gotoTab(page, 'calendario')
    await expect(page.getByRole('heading', { name: 'Calendário', level: 1 })).toBeVisible()

    await gotoTab(page, 'busca')
    await expect(page.getByRole('heading', { name: 'Buscar item', level: 1 })).toBeVisible()
  })

  test('mostra a falha de carga em inglês quando o idioma está gravado', async ({ page }) => {
    await openApp(page)
    await page.locator('#language-select').selectOption('en')
    const saved = await readPlayerStateBytes(page)
    expect(saved).toContain('"language":"en"')

    await page.route('**/catalog/catalog.json?*', (route) => route.abort())
    await page.reload()

    await expect(page.getByRole('alert')).toHaveText('The catalog could not be loaded. No items were made up.')
    await expect(page.getByText('Coral Island lookup')).toBeVisible()
    await expect(page.getByLabel('Language')).toHaveValue('en')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en')
    expect(await readPlayerStateBytes(page)).toBe(saved)
  })

  for (const state of ['ausente', 'inválido', 'indisponível']) {
    test(`mostra a falha de carga em pt-BR com estado ${state}`, async ({ page }) => {
      await openApp(page)
      const language = page.locator('#language-select')
      if (state !== 'ausente') await language.selectOption('en')
      if (state === 'inválido') {
        await page.evaluate((key) => localStorage.setItem(key, '{"language":"en"}'), PLAYER_STATE_STORAGE_KEY)
      }
      const saved = await readPlayerStateBytes(page)
      if (state === 'indisponível') {
        await page.addInitScript((key) => {
          const getItem = Storage.prototype.getItem
          Storage.prototype.getItem = function (name) {
            if (name === key) throw new DOMException('Leitura bloqueada no teste', 'SecurityError')
            return getItem.call(this, name)
          }
        }, PLAYER_STATE_STORAGE_KEY)
      }

      await page.route('**/catalog/catalog.json?*', (route) => route.abort())
      await page.reload()

      await expect(page.getByRole('alert')).toHaveText('Não foi possível carregar o catálogo. Os itens não foram inventados.')
      await expect(page.getByText('Consulta de Coral Island')).toBeVisible()
      await expect(page.getByLabel('Idioma')).toHaveValue('pt-BR')
      await expect(page.locator('html')).toHaveAttribute('lang', 'pt-BR')
      const storage = await page.context().storageState()
      const entry = storage.origins.flatMap((origin) => origin.localStorage)
        .find(({ name }) => name === PLAYER_STATE_STORAGE_KEY)
      expect(entry?.value ?? null).toBe(saved)
    })
  }
})
