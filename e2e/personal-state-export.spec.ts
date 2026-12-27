import { expect, test } from '@playwright/test'
import {
  filterInventoryByName,
  gotoTab,
  leavePersonalState,
  openApp,
  openPersonalState,
  PLAYER_STATE_STORAGE_KEY,
  resetPlayerState,
  turnipQuantityInput,
} from './support.ts'

test.describe('estado pessoal no navegador', () => {
  test.setTimeout(60_000)
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('exportar, limpar e importar restaura o inventário na mesma sessão', async ({ page }) => {
    await gotoTab(page, 'inventario')
    await filterInventoryByName(page, 'nabo')
    const quantity = turnipQuantityInput(page)
    await quantity.fill('4')
    await quantity.blur()
    await expect(quantity).toHaveValue('4')

    await openPersonalState(page)

    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Baixar cópia' }).click()
    const download = await downloadPromise
    const exportBody = await download.createReadStream()
    if (!exportBody) {
      throw new Error('Download do export não retornou conteúdo.')
    }
    const chunks: Buffer[] = []
    for await (const chunk of exportBody) {
      chunks.push(Buffer.from(chunk))
    }
    const exportJson = Buffer.concat(chunks).toString('utf8')
    const payload = JSON.parse(exportJson) as Record<string, unknown>
    expect(payload.inventory).toEqual({ turnip: 4 })
    expect(payload).not.toHaveProperty('catalog')

    await page.getByRole('button', { name: 'Limpar estado' }).click()
    await page.getByRole('button', { name: 'Confirmar limpeza' }).click()
    await leavePersonalState(page)

    await gotoTab(page, 'inventario')
    await filterInventoryByName(page, 'nabo')
    await expect(turnipQuantityInput(page)).toHaveValue('0')

    await openPersonalState(page)
    await page.locator('#personal-import').setInputFiles({
      name: 'coral-compass-export.json',
      mimeType: 'application/json',
      buffer: Buffer.from(exportJson, 'utf8'),
    })
    await expect(page.getByRole('alert')).toHaveCount(0)
    await leavePersonalState(page)

    await gotoTab(page, 'inventario')
    await filterInventoryByName(page, 'nabo')
    await expect(turnipQuantityInput(page)).toHaveValue('4')

    const stored = await page.evaluate((key) => localStorage.getItem(key), PLAYER_STATE_STORAGE_KEY)
    expect(stored).toContain('"turnip":4')
  })
})