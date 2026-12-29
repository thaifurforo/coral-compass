import { expect, test, type Locator, type Page } from '@playwright/test'
import { gotoTab, openApp, resetPlayerState, searchItem } from './support.ts'

const MISSING_ICON = 'O ícone não está no catálogo.'

function searchRow(page: Page, name: string) {
  return page.locator('.search-result').filter({ has: page.getByText(name, { exact: true }) })
}

function ingredientRow(page: Page, name: string) {
  return page.locator('.ingredient-list > .ingredient-row').filter({ has: page.getByText(name, { exact: true }) })
}

async function openRecipe(page: Page, name: string) {
  await page.locator('#recipe-name').fill(name)
  await page.locator('.recipe-row').filter({ has: page.getByText(name, { exact: true }) }).click()
  await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
}

async function openCompostRecipe(page: Page) {
  await page.locator('#recipe-name').fill('Adubo')
  await page.locator('.recipe-row').filter({ hasText: 'Qualquer Produto Orgânico' }).click()
  await expect(page.getByRole('heading', { name: 'Adubo', level: 1 })).toBeVisible()
}

async function expectLoadedIcon(scope: Locator, name: string, file: string) {
  const icon = scope.getByRole('img', { name: `Ícone do jogo: ${name}`, exact: true })
  await expect(icon).toHaveAttribute('src', `/coral-compass/catalog/icons/${file}`)
  await icon.scrollIntoViewIfNeeded()
  await expect.poll(() => icon.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0)
  await expect(scope.getByText(MISSING_ICON)).toHaveCount(0)
}

async function expectMissingIcon(scope: Locator) {
  await expect(scope.getByText(MISSING_ICON)).toBeVisible()
  await expect(scope.getByRole('img')).toHaveCount(0)
}

async function markIconsMissing(page: Page, termIds: string[]) {
  await page.route('**/catalog/catalog.json*', async (route) => {
    const response = await route.fetch()
    const catalog = (await response.json()) as {
      icons: Array<{ termId: string; iconStatus: string; assetPath?: string; sourceId?: string }>
    }
    for (const icon of catalog.icons) {
      if (termIds.includes(icon.termId)) {
        icon.iconStatus = 'missing'
        delete icon.assetPath
        delete icon.sourceId
      }
    }
    await route.fulfill({ response, json: catalog })
  })
}

test.describe('ícones recuperados', () => {
  test.beforeEach(async ({ page }) => {
    await resetPlayerState(page)
    await openApp(page)
  })

  test('item recuperado carrega a imagem na lista, na ficha e na receita, com um só pedido', async ({ page }) => {
    const requests: string[] = []
    page.on('request', (request) => {
      if (/\/icons\/(recipe-)?decoy\.png$/.test(request.url())) requests.push(request.url())
    })
    await page.reload()

    await searchItem(page, 'Engodo')
    await expectLoadedIcon(searchRow(page, 'Engodo'), 'Engodo', 'decoy.png')
    await searchRow(page, 'Engodo').click()
    await expectLoadedIcon(page.locator('.sheet-heading'), 'Engodo', 'decoy.png')

    await gotoTab(page, 'receitas')
    await openRecipe(page, 'Engodo')
    await expectLoadedIcon(page.locator('.sheet-heading'), 'Engodo', 'decoy.png')
    expect(requests).toHaveLength(1)
  })

  test('item do lote revisado carrega a imagem na lista e na ficha nos dois idiomas', async ({ page }) => {
    await searchItem(page, 'Abóbora em Conserva')
    await expectLoadedIcon(searchRow(page, 'Abóbora em Conserva'), 'Abóbora em Conserva', 'pickled-pumpkin.png')
    await searchRow(page, 'Abóbora em Conserva').click()

    const sheet = page.locator('.sheet-heading')
    await expect(sheet.getByRole('heading', { name: 'Abóbora em Conserva', level: 1 })).toBeVisible()
    await expectLoadedIcon(sheet, 'Abóbora em Conserva', 'pickled-pumpkin.png')
    await expect(sheet.getByText('Esta é a imagem do item, com fonte registrada no catálogo.', { exact: true })).toBeVisible()

    await page.locator('#language-select').selectOption('en')
    await expect(sheet.getByRole('heading', { name: 'Pickled pumpkin', exact: true })).toBeVisible()
    await expect(sheet.getByRole('img', { name: 'Game icon: Pickled pumpkin', exact: true })).toHaveAttribute(
      'src',
      '/coral-compass/catalog/icons/pickled-pumpkin.png',
    )
    await expect(sheet.getByText('This is the item image, with a source registered in the catalog.', { exact: true })).toBeVisible()
    await expect(sheet.getByText('The icon is not in the catalog.', { exact: true })).toHaveCount(0)
  })

  test('item sem imagem no catálogo mantém o nome e o aviso na lista e na ficha', async ({ page }) => {
    await markIconsMissing(page, ['pickled-pumpkin'])
    await openApp(page)
    await searchItem(page, 'Abóbora em Conserva')
    await expectMissingIcon(searchRow(page, 'Abóbora em Conserva'))
    await searchRow(page, 'Abóbora em Conserva').click()

    await expect(page.getByRole('heading', { name: 'Abóbora em Conserva', level: 1 })).toBeVisible()
    const sheet = page.locator('.sheet-heading')
    await expectMissingIcon(sheet)
    await expect(sheet.getByText('Esta é a imagem do item, com fonte registrada no catálogo.', { exact: true })).toHaveCount(0)

    await page.locator('#language-select').selectOption('en')
    await expect(sheet.getByRole('heading', { name: 'Pickled pumpkin', exact: true })).toBeVisible()
    await expect(sheet.getByText('The icon is not in the catalog.', { exact: true })).toBeVisible()
    await expect(sheet.getByText('This is the item image, with a source registered in the catalog.', { exact: true })).toHaveCount(0)
    await expect(sheet.getByRole('img')).toHaveCount(0)
  })

  test('ficha com imagem preserva a orientação nos dois idiomas', async ({ page }) => {
    await searchItem(page, 'Engodo')
    await searchRow(page, 'Engodo').click()
    const sheet = page.locator('.sheet-heading')
    await expectLoadedIcon(sheet, 'Engodo', 'decoy.png')
    await expect(sheet.getByText('Esta é a imagem do item, com fonte registrada no catálogo.', { exact: true })).toBeVisible()
    await page.locator('#language-select').selectOption('en')
    await expect(sheet.getByText('This is the item image, with a source registered in the catalog.', { exact: true })).toBeVisible()
    await expect(sheet.getByText('The icon is not in the catalog.', { exact: true })).toHaveCount(0)
    await expect(sheet.getByRole('img')).toBeVisible()
  })

  test('árvore reutiliza o ícone da semente e grupo manual mostra o próprio ícone', async ({ page }) => {
    await searchItem(page, 'Árvore de bordo')
    await expectLoadedIcon(searchRow(page, 'Árvore de bordo'), 'Árvore de bordo', 'maple-seeds.png')
    await searchRow(page, 'Árvore de bordo').click()
    await expectLoadedIcon(page.locator('.sheet-heading'), 'Árvore de bordo', 'maple-seeds.png')

    await gotoTab(page, 'receitas')
    await openCompostRecipe(page)
    await expectLoadedIcon(ingredientRow(page, 'Qualquer Produto Orgânico'), 'Qualquer Produto Orgânico', 'any-organic.png')
  })

  test('grupo com imagem própria mostra o ícone', async ({ page }) => {
    await gotoTab(page, 'receitas')
    await openRecipe(page, 'Aroma para criaturas rastejantes')
    await expectLoadedIcon(ingredientRow(page, 'Qualquer Flor'), 'Qualquer Flor', 'any-flower.png')

    await page.getByRole('button', { name: 'Voltar às receitas' }).click()
    await openCompostRecipe(page)
    await expectLoadedIcon(ingredientRow(page, 'Qualquer Produto Orgânico'), 'Qualquer Produto Orgânico', 'any-organic.png')
  })

  test('grupo sem imagem no catálogo mantém o nome e o aviso', async ({ page }) => {
    await markIconsMissing(page, ['any-organic'])
    await openApp(page)
    await gotoTab(page, 'receitas')
    await openCompostRecipe(page)
    await expectMissingIcon(ingredientRow(page, 'Qualquer Produto Orgânico'))
  })
})
