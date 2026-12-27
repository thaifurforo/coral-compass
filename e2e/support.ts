import { expect, type Page } from '@playwright/test'

/** Chave usada pelo app com base `/coral-compass/` — ver `personalStorageKey` em `src/config/app.ts`. */
export const PLAYER_STATE_STORAGE_KEY = 'coral-compass.player-state'

const TAB_LABELS_PT = {
  busca: 'Busca',
  receitas: 'Receitas',
  inventario: 'Inventário',
  calendario: 'Calendário',
} as const

export type TabKey = keyof typeof TAB_LABELS_PT

export async function resetPlayerState(page: Page) {
  await page.goto('/')
  await page.evaluate((key) => {
    localStorage.removeItem(key)
  }, PLAYER_STATE_STORAGE_KEY)
}

export async function openApp(page: Page) {
  await page.goto('/')
  await expect(page.getByText('O catálogo está carregando. Os itens ainda não aparecem.')).toBeHidden({
    timeout: 45_000,
  })
  await expect(page.getByRole('heading', { name: 'Buscar item', level: 1 })).toBeVisible()
}

export async function gotoTab(page: Page, tab: TabKey) {
  const label = TAB_LABELS_PT[tab]
  await page
    .getByRole('navigation', { name: 'Seções da consulta' })
    .getByRole('button', { name: label, exact: true })
    .click()
  await expect(
    page.getByRole('navigation', { name: 'Seções da consulta' }).getByRole('button', { name: label }),
  ).toHaveAttribute('aria-current', 'page')
}

export async function searchItem(page: Page, query: string) {
  await page.locator('#item-name').fill(query)
}

export async function setItemQuantityInSearch(
  page: Page,
  itemName: string | RegExp,
  value: string,
) {
  const row = page.locator('.search-hit-row').filter({
    has: page.locator('.search-result-name', { hasText: itemName }),
  })
  const input = row.locator('input[id^="search-quantity-"]')
  await expect(input).toBeVisible()
  await input.fill(value)
  await input.blur()
}

/** Grava quantidade do Nabo pela ficha na Busca, quando o item ainda não está no inventário. */
export async function setTurnipQuantityFromSearch(page: Page, value: string) {
  await gotoTab(page, 'busca')
  await searchItem(page, 'Turnip')
  const hit = page
    .locator('.search-result')
    .filter({ has: page.locator('.search-result-name', { hasText: /^Nabo$/ }) })
  await expect(hit).toBeVisible()
  await hit.click()
  await expect(page.getByRole('heading', { name: 'Nabo', level: 1 })).toBeVisible()
  const input = page.locator('#sheet-quantity-turnip')
  await input.fill(value)
  await input.blur()
}

export function turnipQuantityInput(page: Page) {
  return page.locator('#quantity-turnip')
}

export async function filterInventoryByName(page: Page, query: string) {
  await page.locator('#inventory-item-name').fill(query)
}

export async function openPersonalState(page: Page) {
  await page.getByRole('button', { name: 'Exportar' }).click()
  await expect(page.getByRole('heading', { name: 'Estado pessoal', level: 1 })).toBeVisible()
}

export async function leavePersonalState(page: Page) {
  await page.getByRole('main').getByRole('button', { name: 'Voltar' }).click()
  await expect(page.getByRole('heading', { name: 'Estado pessoal', level: 1 })).toBeHidden({
    timeout: 15_000,
  })
}