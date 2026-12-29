import { expect, test } from '@playwright/test'
import { gotoTab, PLAYER_STATE_STORAGE_KEY, readPlayerStateBytes } from './support.ts'

const languages = [
  {
    language: 'pt-BR',
    apply: 'Atualizar calendário',
    oceanFarm: 'Fazenda subaquática liberada',
    recipe: 'Aspersor de Lumina I',
    ready: 'Prontas',
    almost: 'Quase prontas',
    date: 'Dia 12 · Primavera · Ano 2',
    quota: /armazenamento do navegador está cheio/,
  },
  {
    language: 'en',
    apply: 'Update calendar',
    oceanFarm: 'Ocean farm unlocked',
    recipe: 'Lumina sprinkler I',
    ready: 'Ready',
    almost: 'Almost ready',
    date: 'Day 12 · Spring · Year 2',
    quota: /browser storage is full/,
  },
] as const

for (const labels of languages) {
  for (const denied of [false, true]) {
    test(`o aspersor muda de grupo ao liberar e fechar a fazenda (${labels.language}, ${denied ? 'gravação recusada' : 'gravado'})`, async ({ page }) => {
      const initial = {
        schemaVersion: 2,
        language: labels.language,
        day: null,
        season: null,
        year: null,
        townRank: null,
        greenhouseUnlocked: false,
        oceanFarmUnlocked: false,
        inventory: { 'bronze-bar': 2, 'silver-kelp': 10, 'solar-core': 1 },
        ownedUtensils: [],
        ownedMachines: [],
        masteryLevels: {},
        museumMarks: {},
        offeringMarks: {},
        preferences: {},
        giftScope: 'wiki',
        knownGiftFacts: [],
      }
      const saved = JSON.stringify(initial)
      await page.addInitScript(({ key, saved, denied }) => {
        localStorage.setItem(key, saved)
        if (denied) {
          const setItem = Storage.prototype.setItem
          Storage.prototype.setItem = function (name, value) {
            if (name === key) throw new DOMException('Cota cheia no teste', 'QuotaExceededError')
            setItem.call(this, name, value)
          }
        }
      }, { key: PLAYER_STATE_STORAGE_KEY, saved, denied })
      await page.goto('/')

      const { language, recipe } = labels
      const oceanFarm = page.getByRole('checkbox', { name: labels.oceanFarm })
      const alert = page.getByRole('alert').filter({ hasText: labels.quota })
      const recipeRow = page.locator('.recipe-row').filter({ has: page.getByText(recipe, { exact: true }) })
      const ready = page.locator('.recipe-block').filter({
        has: page.getByRole('heading', { name: labels.ready, exact: true }),
      }).locator(recipeRow)
      const almost = page.locator('.recipe-block').filter({
        has: page.getByRole('heading', { name: labels.almost, exact: true }),
      }).locator(recipeRow)

      await gotoTab(page, 'receitas', language)
      await page.locator('#recipe-name').fill(recipe)
      await expect(almost).toBeVisible()
      await expect(ready).toHaveCount(0)

      await gotoTab(page, 'calendario', language)
      await page.locator('#calendar-day').fill('12')
      await page.locator('#calendar-year').fill('2')
      await oceanFarm.check()
      await page.getByRole('button', { name: labels.apply }).click()
      await expect(oceanFarm).toBeChecked()
      await expect(alert).toHaveCount(denied ? 1 : 0)

      await gotoTab(page, 'receitas', language)
      await page.locator('#recipe-name').fill(recipe)
      await expect(ready).toBeVisible()
      await expect(almost).toHaveCount(0)
      await expect(page.getByText(labels.date, { exact: true })).toBeVisible()
      await expect(alert).toHaveCount(denied ? 1 : 0)
      const afterUnlock = await readPlayerStateBytes(page)
      if (denied) {
        expect(afterUnlock).toBe(saved)
      } else {
        expect(JSON.parse(afterUnlock!)).toMatchObject({ day: 12, year: 2, oceanFarmUnlocked: true })
      }

      await gotoTab(page, 'calendario', language)
      await expect(oceanFarm).toBeChecked()
      await oceanFarm.uncheck()
      await expect(oceanFarm).not.toBeChecked()

      await gotoTab(page, 'receitas', language)
      await page.locator('#recipe-name').fill(recipe)
      await expect(almost).toBeVisible()
      await expect(ready).toHaveCount(0)
      await expect(page.getByText(labels.date, { exact: true })).toBeVisible()
      await expect(alert).toHaveCount(denied ? 1 : 0)
      const afterLock = await readPlayerStateBytes(page)
      if (denied) {
        expect(afterLock).toBe(saved)
      } else {
        expect(JSON.parse(afterLock!)).toMatchObject({ day: 12, year: 2, oceanFarmUnlocked: false })
      }
    })
  }
}
