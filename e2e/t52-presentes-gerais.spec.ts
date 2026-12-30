import { expect, test } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState } from './support.ts'

for (const width of [360, 1280]) {
  for (const language of ['pt-BR', 'en'] as const) {
    test(`T-52: próprios, gerais, resumo e volta em ${language} a ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 820 })
      await resetPlayerState(page)
      await openApp(page)
      if (language === 'en') await page.locator('#language-select').selectOption('en')
      await gotoTab(page, 'presentes', language)
      await page.locator('#gift-npc').selectOption('ben')

      const pt = language === 'pt-BR'
      const likes = page.locator('.gift-group').filter({ has: page.getByRole('heading', { name: pt ? 'Gosta' : 'Like', exact: true }) })
      const toggle = likes.getByRole('button', { name: pt ? 'Que valem para todos (408)' : 'That apply to everyone (408)' })
      const general = likes.locator('.gift-universal-list')
      const ownArtichoke = likes.locator(`button[data-sheet-control$=":artichoke"]`)
      await expect(ownArtichoke).toBeVisible()
      await expect(toggle).toHaveAttribute('aria-expanded', 'false')
      await expect(general).toHaveCount(0)
      expect(await ownArtichoke.evaluate((button) => Boolean(button.closest('ul')?.nextElementSibling?.matches('.gift-universal-toggle')))).toBe(true)
      await toggle.focus()
      await toggle.press('Enter')
      await expect(general.locator('li')).toHaveCount(408)
      await expect(general.locator('img').first()).toHaveAttribute('loading', 'lazy')
      await expect(general.locator(`button[data-sheet-control$=":artichoke"]`)).toHaveCount(0)

      const almond = general.locator(`button[data-sheet-control$=":almond-flour"]`)
      await almond.scrollIntoViewIfNeeded()
      await almond.focus()
      const before = await page.evaluate(() => window.scrollY)
      await almond.press('Enter')
      await expect(page.locator('[data-sheet-title]')).toBeFocused()
      const gifts = page.locator('.sheet-block').filter({ has: page.getByRole('heading', { name: pt ? 'Presentes de NPC' : 'NPC gifts', exact: true }) })
      await expect(gifts.getByText(pt ? 'Todos gostam, exceto Emily, Olan e Sunny' : 'Everyone likes it, except Emily, Olan, and Sunny')).toBeVisible()
      await expect(gifts.locator('.gift-preference-row')).toHaveCount(2)
      await expect(gifts.locator('.gift-preference-row').filter({ hasText: 'Olan' })).toHaveCount(0)

      const back = page.getByRole('button', { name: pt ? 'Voltar aos presentes' : /Back to gifts/i })
      await back.click()
      await expect(almond).toBeFocused()
      await expect(toggle).toHaveAttribute('aria-expanded', 'true')
      expect(Math.abs(await page.evaluate(() => window.scrollY) - before)).toBeLessThan(4)

      await general.locator(`button[data-sheet-control$=":ball-of-goop"]`).click()
      await expect(gifts.getByText(pt ? 'Todos gostam' : 'Everyone likes it', { exact: true })).toBeVisible()
      await expect(gifts.locator('.gift-preference-row')).toHaveCount(0)
      await expect(gifts.getByText(pt ? 'Nenhum presente publicado para este item.' : 'No gift preference is published for this item.')).toHaveCount(0)
      await back.click()
      await page.locator('#gift-npc').selectOption('antonio')
      await expect(likes.locator('.gift-universal-toggle')).toHaveAttribute('aria-expanded', 'false')
      await expect(general).toHaveCount(0)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    })
  }
}

test('T-52: mede a maior lista geral ao abrir em 360 px', async ({ page }, info) => {
  await page.setViewportSize({ width: 360, height: 820 })
  await resetPlayerState(page)
  await openApp(page)
  await gotoTab(page, 'presentes')
  await page.locator('#gift-npc').selectOption('antonio')
  const toggle = page.getByRole('button', { name: 'Que valem para todos (519)' })
  const measures = await toggle.evaluate(async (button: HTMLButtonElement) => {
    const closedNodes = document.querySelectorAll('*').length
    const start = performance.now()
    button.click()
    await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    return { closedNodes, openNodes: document.querySelectorAll('*').length, openingMs: Math.round(performance.now() - start) }
  })
  await expect(page.locator('.gift-universal-list > li')).toHaveCount(519)
  await info.attach('escala-360px', { body: JSON.stringify(measures), contentType: 'application/json' })
})

test('#196: Raj ama o grão Gesha; a ficha mantém os graus próprios e esconde a geral neutra', async ({ page }) => {
  await resetPlayerState(page)
  await openApp(page)
  await gotoTab(page, 'presentes')
  await page.locator('#gift-npc').selectOption('raj')
  const loves = page.locator('.gift-group').filter({ has: page.getByRole('heading', { name: 'Adora', exact: true }) })
  await loves.locator('button[data-sheet-control$=":gesha-coffee-bean"]').click()
  await expect(page.locator('[data-sheet-title]')).toContainText('Gesha coffee bean')
  const gifts = page.locator('.sheet-block').filter({ has: page.getByRole('heading', { name: 'Presentes de NPC', exact: true }) })
  await expect(gifts.locator('.gift-preference-row').filter({ hasText: 'Raj' })).toContainText('Adora')
  await expect(gifts.locator('.gift-preference-row').filter({ hasText: 'Gong' })).toContainText('Gosta')
  await expect(gifts).not.toContainText('Neutro')
})

test('#196: Antonio e Ben têm preferências próprias pelos produtos dos grupos oficiais', async ({ page }) => {
  await resetPlayerState(page)
  await openApp(page)
  await gotoTab(page, 'presentes')
  const npcSelect = page.locator('#gift-npc')
  const cases = [
    { npc: 'antonio', name: 'Antonio', grade: 'Adora', item: 'gesha-coffee' },
    { npc: 'ben', name: 'Ben', grade: 'Não gosta', item: 'buffalo-cheese' },
    { npc: 'ben', name: 'Ben', grade: 'Não gosta', item: 'ostrich-mayonnaise' },
  ]
  for (const { npc, name, grade, item } of cases) {
    await npcSelect.selectOption(npc)
    const group = page.locator('.gift-group').filter({ has: page.getByRole('heading', { name: grade, exact: true }) })
    await group.locator(`button[data-sheet-control$=":${item}"]`).click()
    const preference = page.locator('.gift-preference-row').getByText(`${name} · ${grade}`, { exact: true })
    await expect(preference).toBeVisible()
    await page.getByRole('button', { name: 'Voltar aos presentes' }).click()
  }
})

test('T-52: Beer aparece em Odeia para Archie e mantém a geral Gosta na ficha', async ({ page }) => {
  await resetPlayerState(page)
  await openApp(page)
  await gotoTab(page, 'presentes')
  await page.locator('#gift-npc').selectOption('archie')

  const hates = page.locator('.gift-group').filter({ has: page.getByRole('heading', { name: 'Odeia', exact: true }) })
  await hates.locator('button[data-sheet-control$=":beer"]').click()
  const gifts = page.locator('.sheet-block').filter({
    has: page.getByRole('heading', { name: 'Presentes de NPC', exact: true }),
  })
  await expect(gifts.getByText(/^Todos gostam, exceto .*Archie/)).toBeVisible()
  const archie = gifts.locator('.gift-preference-row').filter({ hasText: 'Archie' })
  await expect(archie).toContainText('Odeia')
})
