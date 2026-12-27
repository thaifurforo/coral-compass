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