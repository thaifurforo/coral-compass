import { expect, type Page } from '@playwright/test'

/** Chave usada pelo app com base `/coral-compass/` — ver `personalStorageKey` em `src/config/app.ts`. */
export const PLAYER_STATE_STORAGE_KEY = 'coral-compass.player-state'

const TAB_LABELS_PT = {
  busca: 'Busca',
  presentes: 'Presentes',
  receitas: 'Receitas',
  inventario: 'Inventário',
  calendario: 'Calendário',
} as const

const TAB_LABELS_EN = {
  busca: 'Search',
  presentes: 'Gifts',
  receitas: 'Recipes',
  inventario: 'Inventory',
  calendario: 'Calendar',
} as const

const TABS_NAV = {
  'pt-BR': 'Seções da consulta',
  en: 'Lookup sections',
} as const

export type TabKey = keyof typeof TAB_LABELS_PT
export type E2eUiLanguage = keyof typeof TABS_NAV

export function readPlayerStateBytes(page: Page) {
  return page.evaluate((key) => localStorage.getItem(key), PLAYER_STATE_STORAGE_KEY)
}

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

export async function gotoTab(page: Page, tab: TabKey, language: E2eUiLanguage = 'pt-BR') {
  const label = language === 'en' ? TAB_LABELS_EN[tab] : TAB_LABELS_PT[tab]
  const navLabel = TABS_NAV[language]
  await page
    .getByRole('navigation', { name: navLabel })
    .getByRole('button', { name: label, exact: true })
    .click()
  await expect(
    page.getByRole('navigation', { name: navLabel }).getByRole('button', { name: label }),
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

export async function openSettings(page: Page, language: E2eUiLanguage = 'pt-BR') {
  const label = language === 'en' ? 'Settings' : 'Configurações'
  await page.getByRole('button', { name: label }).click()
  await expect(page.getByRole('heading', { name: label, level: 1 })).toBeVisible()
}

export async function leaveSettings(page: Page, language: E2eUiLanguage = 'pt-BR') {
  const back = language === 'en' ? 'Back' : 'Voltar'
  await page.getByRole('main').getByRole('button', { name: back }).click()
  await expect(page.getByRole('heading', { name: language === 'en' ? 'Settings' : 'Configurações', level: 1 })).toBeHidden()
}
