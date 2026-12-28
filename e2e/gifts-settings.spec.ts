import { expect, test } from '@playwright/test'
import {
  gotoTab,
  leavePersonalState,
  openApp,
  openPersonalState,
  openSettings,
  leaveSettings,
  PLAYER_STATE_STORAGE_KEY,
  resetPlayerState,
  setItemQuantityInSearch,
} from './support.ts'

const SAVE_NOTICE_PT =
  'Para ver só os presentes conhecidos, é preciso a leitura de save, que ainda não está nesta versão.'

test.describe('presentes e configurações', () => {
  test.setTimeout(90_000)

  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('aba Presentes, apoio, NPC, ficha, voltar, estoque e ficha do item com presentes', async ({
    page,
  }) => {
    await gotoTab(page, 'presentes')
    await expect(page.getByRole('heading', { name: 'Presentes', level: 1 })).toBeVisible()
    await expect(
      page.getByText('Escolha um NPC para ver o que ele ama, gosta, não gosta e odeia.'),
    ).toBeVisible()

    await page.locator('#gift-npc').selectOption({ label: 'Ben' })
    await expect(page.getByRole('heading', { name: 'Adora', level: 2 })).toBeVisible()

    const bananaRow = page.locator('.gift-item-button').filter({ hasText: 'Banana' })
    await expect(bananaRow).toHaveClass(/gift-item-out-of-stock/)

    await gotoTab(page, 'busca')
    await page.locator('#item-name').fill('Banana')
    await setItemQuantityInSearch(page, /^Banana$/, '2')
    await gotoTab(page, 'presentes')
    await page.locator('#gift-npc').selectOption({ label: 'Ben' })
    await expect(page.locator('.gift-item-button').filter({ hasText: 'Banana' })).toHaveClass(
      /gift-item-in-stock/,
    )

    await page.locator('.gift-item-button').filter({ hasText: 'Banana' }).click()
    await expect(page.getByRole('heading', { name: 'Banana', level: 1 })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Presentes de NPC' })).toBeVisible()
    await expect(page.getByText('Ben · Adora')).toBeVisible()

    await page.getByRole('button', { name: 'Voltar aos presentes' }).click()
    await expect(page.getByRole('heading', { name: 'Presentes', level: 1 })).toBeVisible()
    await expect(page.locator('#gift-npc')).toHaveValue('ben')

    await gotoTab(page, 'busca')
    await page.locator('#item-name').fill('Banana')
    await setItemQuantityInSearch(page, /^Banana$/, '0')
    await gotoTab(page, 'presentes')
    await page.locator('#gift-npc').selectOption({ label: 'Ben' })
    await expect(page.locator('.gift-item-button').filter({ hasText: 'Banana' })).toHaveClass(
      /gift-item-out-of-stock/,
    )
  })

  test('configurações no padrão wiki, troca para só conhecidos, pedido de leitura e sem interruptor de save', async ({
    page,
  }) => {
    await openSettings(page)
    await expect(page.getByRole('heading', { name: 'Configurações', level: 1 })).toBeVisible()
    await expect(page.getByLabel('Todos os presentes da wiki')).toBeChecked()
    await expect(page.getByLabel('Só presentes conhecidos do save')).not.toBeChecked()
    await expect(page.getByText('Leitura de save', { exact: false })).toHaveCount(0)
    await expect(page.getByRole('switch')).toHaveCount(0)

    await page.getByLabel('Só presentes conhecidos do save').check()
    await leaveSettings(page)

    await gotoTab(page, 'presentes')
    await page.locator('#gift-npc').selectOption({ label: 'Ben' })
    await expect(page.getByRole('status')).toHaveText(SAVE_NOTICE_PT)
    await expect(page.locator('.gift-item-button').filter({ hasText: 'Banana' })).toHaveCount(0)

    await gotoTab(page, 'busca')
    await page.locator('.search-result').filter({ hasText: 'Banana' }).first().click()
    await expect(page.getByRole('status')).toHaveText(SAVE_NOTICE_PT)
    await expect(page.getByText('Ben · Adora')).toHaveCount(0)
  })

  test('persistência, exportação e idioma Gifts em inglês', async ({ page }) => {
    await openSettings(page)
    await page.getByLabel('Só presentes conhecidos do save').check()
    await leaveSettings(page)

    await page.reload()
    await expect(page.getByText('O catálogo está carregando. Os itens ainda não aparecem.')).toBeHidden({
      timeout: 45_000,
    })

    await openSettings(page)
    await expect(page.getByLabel('Só presentes conhecidos do save')).toBeChecked()
    await leaveSettings(page)

    await openPersonalState(page)
    const downloadPromise = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Baixar cópia' }).click()
    const download = await downloadPromise
    const stream = await download.createReadStream()
    if (!stream) {
      throw new Error('Export sem conteúdo.')
    }
    const chunks: Buffer[] = []
    for await (const chunk of stream) {
      chunks.push(Buffer.from(chunk))
    }
    const payload = JSON.parse(Buffer.concat(chunks).toString('utf8')) as Record<string, unknown>
    expect(payload.giftScope).toBe('save-known')
    expect(payload.knownGiftFacts).toEqual([])
    await leavePersonalState(page)

    const stored = await page.evaluate((key) => localStorage.getItem(key), PLAYER_STATE_STORAGE_KEY)
    expect(stored).toContain('"giftScope":"save-known"')

    await page.locator('#language-select').selectOption('en')
    await gotoTab(page, 'presentes', 'en')
    await expect(page.getByRole('navigation', { name: 'Lookup sections' }).getByRole('button', { name: 'Gifts' })).toHaveAttribute(
      'aria-current',
      'page',
    )
    await expect(
      page.getByText('Choose an NPC to see what they love, like, dislike, and hate.'),
    ).toBeVisible()
  })
})