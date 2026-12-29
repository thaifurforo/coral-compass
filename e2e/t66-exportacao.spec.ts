import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { gotoTab, openApp, PLAYER_STATE_STORAGE_KEY, readPlayerStateBytes, resetPlayerState } from './support.ts'

for (const labels of [
  {
    language: 'pt-BR', greenhouse: 'Estufa liberada',
    apply: 'Atualizar calendário', export: 'Exportar', download: 'Baixar cópia',
    quota: /armazenamento do navegador está cheio/,
  },
  {
    language: 'en', greenhouse: 'Greenhouse unlocked',
    apply: 'Update calendar', export: 'Export', download: 'Download copy',
    quota: /browser storage is full/,
  },
] as const) {
  for (const direction of [
    { initialRank: 'F', initialGreenhouse: false, nextRank: 'D', nextGreenhouse: true },
    { initialRank: 'D', initialGreenhouse: true, nextRank: 'F', nextGreenhouse: false },
  ]) {
    test(`exportação acompanha estufa ${direction.nextGreenhouse} e classificação ${direction.nextRank} com gravação recusada (${labels.language})`, async ({ page }) => {
      await resetPlayerState(page)
      await openApp(page)
      await page.locator('#language-select').selectOption(labels.language)
      await gotoTab(page, 'calendario', labels.language)
      await page.locator('#calendar-day').fill('25')
      await page.locator('#calendar-year').fill('2')
      await page.locator('#calendar-season').selectOption('fall')
      await page.locator('#calendar-rank').selectOption(direction.initialRank)
      await page.getByRole('checkbox', { name: labels.greenhouse }).setChecked(direction.initialGreenhouse)
      await page.getByRole('button', { name: labels.apply }).click()
      const saved = await readPlayerStateBytes(page)
      await page.evaluate((key) => {
        const setItem = Storage.prototype.setItem
        Storage.prototype.setItem = function (name, value) {
          if (name === key) throw new DOMException('Cota cheia', 'QuotaExceededError')
          setItem.call(this, name, value)
        }
      }, PLAYER_STATE_STORAGE_KEY)
      await page.locator('#calendar-rank').selectOption(direction.nextRank)
      await page.getByRole('checkbox', { name: labels.greenhouse }).setChecked(direction.nextGreenhouse)
      await page.getByRole('button', { name: labels.apply }).click()
      await expect(page.getByRole('alert').filter({ hasText: labels.quota })).toBeVisible()
      await expect(page.locator('#calendar-rank')).toHaveValue(direction.nextRank)
      await expect(page.getByRole('checkbox', { name: labels.greenhouse })).toBeChecked({ checked: direction.nextGreenhouse })
      expect(await readPlayerStateBytes(page)).toBe(saved)
      await page.getByRole('button', { name: labels.export, exact: true }).click()
      const download = page.waitForEvent('download')
      await page.getByRole('button', { name: labels.download }).click()
      const file = await download
      expect(JSON.parse(await readFile(await file.path(), 'utf8'))).toMatchObject({
        schemaVersion: 2, language: labels.language,
        greenhouseUnlocked: direction.nextGreenhouse, townRank: direction.nextRank,
        day: 25, season: 'fall', year: 2,
      })
    })
  }
}
