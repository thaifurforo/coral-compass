import { readFileSync } from 'node:fs'
import { expect, test, type Page } from '@playwright/test'
import type { CatalogDocument } from '../src/types/catalog.ts'
import { gotoTab, leavePersonalState, openApp, openPersonalState, readPlayerStateBytes } from './support.ts'

const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url), 'utf8')) as CatalogDocument
const state = {
  schemaVersion: 2,
  language: 'pt-BR',
  day: null,
  season: null,
  year: null,
  townRank: null,
  greenhouseUnlocked: false,
  oceanFarmUnlocked: false,
  inventory: { scrap: 3 },
  ownedUtensils: [],
  ownedMachines: ['kiln'],
  masteryLevels: {},
  museumMarks: {},
  offeringMarks: {},
  preferences: {},
  giftScope: 'wiki',
  knownGiftFacts: [],
}

async function seed(page: Page) {
  await openApp(page)
  await page.evaluate((value) => localStorage.setItem('coral-compass.player-state', value), JSON.stringify(state))
  await openApp(page)
  await gotoTab(page, 'receitas')
}

async function blockKeys(page: Page, block: string) {
  return (await page.locator(`.recipe-block-${block} .recipe-row`).evaluateAll((rows) =>
    rows.map((row) => row.getAttribute('data-sheet-control')!),
  )).sort()
}

async function exportState(page: Page) {
  await openPersonalState(page)
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Baixar cópia' }).click()
  const stream = await (await downloadPromise).createReadStream()
  if (!stream) throw new Error('Download sem conteúdo.')
  const chunks: Buffer[] = []
  for await (const chunk of stream) chunks.push(Buffer.from(chunk))
  const exported = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  await leavePersonalState(page)
  return exported
}

test('Todas e cada tipo mantêm os produtos nos três blocos de prontidão', async ({ page }) => {
  await seed(page)
  const type = page.getByLabel('Tipo', { exact: true })
  await expect(type).toBeVisible()
  await expect(type.locator('option')).toHaveText(['Todas', 'Cozinha', 'Criação', 'Processamento'])
  await expect(type.locator('option:checked')).toHaveText('Todas')
  await expect(type).not.toHaveAttribute('multiple', '')
  await expect(page.getByText('Escolha Todas ou um tipo de receita. A lista mostra um tipo por vez.')).toBeVisible()

  expect(catalog.recipes).toHaveLength(516)
  const baseline = Object.fromEntries(await Promise.all(
    ['ready', 'almost', 'blocked'].map(async (block) => [block, await blockKeys(page, block)]),
  ))
  const key = (recipe: CatalogDocument['recipes'][number]) =>
    recipe.outputItemId && !recipe.outputGroupId ? `recipe:item:${recipe.outputItemId}` : `recipe:recipe:${recipe.id}`
  for (const [label, kind, count] of [
    ['Todas', null, 516],
    ['Cozinha', 'cooking', 106],
    ['Criação', 'crafting', 108],
    ['Processamento', 'processing', 302],
  ] as const) {
    const recipes = kind ? catalog.recipes.filter((recipe) => recipe.kind === kind) : catalog.recipes
    expect(recipes).toHaveLength(count)
    await type.selectOption({ label })
    const expectedKeys = [...new Set(recipes.map(key))].sort()
    const actualKeys: string[] = []
    for (const [block, heading] of [
      ['ready', 'Prontas'],
      ['almost', 'Quase prontas'],
      ['blocked', 'Bloqueadas'],
    ] as const) {
      await expect(page.locator(`.recipe-block-${block}`).getByRole('heading', { name: heading, exact: true })).toBeVisible()
      const keys = await blockKeys(page, block)
      actualKeys.push(...keys)
      // Produtos cujos métodos são todos do mesmo tipo não mudam de prontidão.
      const stable = keys.filter((value) => catalog.recipes.filter((recipe) => key(recipe) === value)
        .every((recipe) => !kind || recipe.kind === kind))
      expect(stable.every((value) => baseline[block].includes(value))).toBe(true)
    }
    expect(actualKeys.sort()).toEqual(expectedKeys)
  }

  await page.locator('#recipe-name').fill('Vidro')
  await expect(page.locator('.recipe-block-ready .recipe-row')).toHaveCount(1)
  await page.locator('.recipe-row').click()
  await expect(page.getByRole('button', { name: 'Sucata. Abre a ficha do item' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Pedra. Abre a ficha do item' })).toBeVisible()
})

for (const labels of [
  { language: 'pt-BR', type: 'Tipo', all: 'Todas', cooking: 'Cozinha', processing: 'Processamento', query: 'Vidro', empty: 'Nenhuma receita desse tipo com esse filtro.', support: 'Escolha Todas ou um tipo de receita. A lista mostra um tipo por vez.', headings: ['Prontas', 'Quase prontas', 'Bloqueadas'] },
  { language: 'en', type: 'Type', all: 'All', cooking: 'Cooking', processing: 'Processing', query: 'Glass', empty: 'No recipe of that type with this filter.', support: 'Choose All or one recipe type. The list shows one type at a time.', headings: ['Ready', 'Almost ready', 'Blocked'] },
] as const) {
  test(`busca e tipo se combinam e exibem o vazio aprovado (${labels.language})`, async ({ page }) => {
    await seed(page)
    if (labels.language === 'en') await page.locator('#language-select').selectOption('en')
    const type = page.getByLabel(labels.type, { exact: true })
    await expect(type.locator('option:checked')).toHaveText(labels.all)
    await expect(page.getByText(labels.support, { exact: true })).toBeVisible()
    await page.locator('#recipe-name').fill(labels.query)
    await type.selectOption({ label: labels.processing })
    await expect(page.locator('.recipe-row')).toHaveCount(1)
    await type.selectOption({ label: labels.cooking })
    await expect(page.locator('.recipe-row')).toHaveCount(0)
    await expect(page.getByText(labels.empty, { exact: true })).toBeVisible()
    for (const heading of labels.headings) {
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    }
    await type.selectOption({ label: labels.all })
    await expect(page.locator('.recipe-row')).toHaveCount(1)
    await page.locator('#recipe-name').fill('xyz-receita-inexistente-xyz')
    await expect(page.locator('.recipe-row')).toHaveCount(0)
    await expect(page.getByText(labels.empty, { exact: true })).toBeVisible()
    for (const heading of labels.headings) {
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible()
    }
  })
}

test('tipo é temporário ao trocar de aba, recarregar e exportar', async ({ page }) => {
  await seed(page)
  const saved = await readPlayerStateBytes(page)
  const originalExport = await exportState(page)
  await gotoTab(page, 'receitas')
  const type = page.getByLabel('Tipo', { exact: true })
  await expect(type).toBeVisible()
  await type.selectOption({ label: 'Criação' })
  expect(await readPlayerStateBytes(page)).toBe(saved)
  await gotoTab(page, 'inventario')
  await gotoTab(page, 'receitas')
  await expect(type.locator('option:checked')).toHaveText('Todas')
  await type.selectOption({ label: 'Processamento' })
  await page.reload()
  await gotoTab(page, 'receitas')
  await expect(type.locator('option:checked')).toHaveText('Todas')
  expect(await readPlayerStateBytes(page)).toBe(saved)

  await type.selectOption({ label: 'Cozinha' })
  expect(await exportState(page)).toEqual(originalExport)
})
