import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import { clearAppSession, rememberAppSession } from '../runtime/app-session.ts'
import { startApp } from '../runtime/start-app.ts'
import { t216Catalog } from './t216-fixture.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { copy } from '../ui/copy.ts'

const seedRoot = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'catalog')
const itemScreenPath = '../ui/item-sheet.tsx'

async function startedSeed() {
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  if (!started.ok) throw new Error('Catálogo indisponível')
  return started
}

async function renderItem(itemId: string, language: 'pt-BR' | 'en'): Promise<string> {
  const { ItemSheetScreen } = await import(itemScreenPath)
  const started = await startedSeed()
  return renderToStaticMarkup(
    createElement(ItemSheetScreen, {
      itemId,
      language,
      started,
      onStartedChange: () => undefined,
      onBack: () => undefined,
      onOpenRecipe: () => undefined,
    }),
  )
}

async function renderFixtureItem(
  catalog: CatalogDocument,
  itemId: string,
  language: 'pt-BR' | 'en',
): Promise<string> {
  const { ItemSheetScreen } = await import(itemScreenPath)
  const started = await startedSeed()
  rememberAppSession({ catalog, language, personalState: started.personalState })
  try {
    return renderToStaticMarkup(
      createElement(ItemSheetScreen, {
        itemId,
        language,
        started,
        onStartedChange: () => undefined,
        onBack: () => undefined,
        onOpenRecipe: () => undefined,
      }),
    )
  } finally {
    clearAppSession()
  }
}

function section(html: string, className: string): string {
  const match = html.match(new RegExp(`<section class="[^"]*${className}[^"]*">[\\s\\S]*?</section>`))
  return match?.[0] ?? ''
}

function sections(html: string, className: string): string[] {
  return [...html.matchAll(new RegExp(`<section class="[^"]*${className}[^"]*">[\\s\\S]*?</section>`, 'g'))]
    .map((match) => match[0])
}

test('T-216: título e conteúdo de produção seguem o tipo em pt-BR e inglês', async () => {
  for (const language of ['pt-BR', 'en'] as const) {
    const chard = language === 'pt-BR'
      ? { item: 'Acelga salteada', title: 'Produção na cozinha', ingredient: 'Acelga', group: 'Qualquer Óleo', equipment: 'Frigideira de ferro' }
      : { item: 'Sauteed chard', title: 'Cooking production', ingredient: 'Chard', group: 'Any oil', equipment: 'Skillet' }
    const chardHtml = await renderItem('sauteed-chard', language)
    const chardProduction = section(chardHtml, 'sheet-block-production')
    expect(chardProduction).toContain(`<h2>${chard.title}</h2>`)
    expect(chardProduction).toContain('class="production-button"')
    expect(chardProduction).toContain('data-sheet-control="production:0"')
    expect(chardProduction).toContain(chard.item)
    expect(chardProduction).toContain(`${chard.ingredient} · 1`)
    expect(chardProduction).toContain(`${chard.group} · 1`)
    expect(chardProduction).toContain(chard.equipment)
    expect(chardProduction).toContain('/catalog/icons/chard.png')
    expect(chardProduction).toContain('/catalog/icons/any-oil.png')
    expect(chardProduction).toContain('/catalog/icons/skillet.png')
    expect(chardProduction).not.toContain(copy[language].inStock)

    const kimchi = language === 'pt-BR'
      ? { title: 'Processamento', ingredient: 'Abóbora em Conserva', equipment: 'Barril de envelhecimento' }
      : { title: 'Processing', ingredient: 'Pickled pumpkin', equipment: 'Aging barrel' }
    const kimchiHtml = await renderItem('pumpkin-kimchi', language)
    const kimchiProduction = section(kimchiHtml, 'sheet-block-production')
    expect(kimchiProduction).toContain(`<h2>${kimchi.title}</h2>`)
    expect(kimchiProduction).toContain(`${kimchi.ingredient} · 1`)
    expect(kimchiProduction).toContain('/catalog/icons/pickled-pumpkin.png')
    expect(kimchiProduction).toContain(kimchi.equipment)
    expect(kimchiProduction).toContain('/catalog/icons/aging-barrel.png')
    expect(kimchiProduction).not.toContain(copy[language].productionTitle)
    expect(kimchiHtml).not.toContain(copy[language].cookingKind === 'Cozinha' ? '<h2>Produção na cozinha</h2>' : '<h2>Cooking production</h2>')

    const apiary = language === 'pt-BR'
      ? { title: 'Criação', wood: 'Madeira', ore: 'Minério de bronze' }
      : { title: 'Crafting', wood: 'Wood', ore: 'Bronze ore' }
    const apiaryHtml = await renderItem('bee-house', language)
    const apiaryProduction = section(apiaryHtml, 'sheet-block-production')
    expect(apiaryProduction).toContain(`<h2>${apiary.title}</h2>`)
    expect(apiaryProduction).toContain(`${apiary.wood} · 50`)
    expect(apiaryProduction).toContain(`${apiary.ore} · 15`)
    expect(apiaryProduction).toContain('/catalog/icons/wood.png')
    expect(apiaryProduction).toContain('/catalog/icons/bronze-ore.png')
    expect(apiaryProduction).not.toContain('production-equipment')
    expect(apiaryProduction).not.toContain(copy[language].utensilTitle)
    expect(apiaryProduction).not.toContain(copy[language].machineTitle)
  }
})

test('T-216: Usos mostra Kimchi uma vez, sem bloco Uso artesanal, preservando processamento e links', async () => {
  for (const language of ['pt-BR', 'en'] as const) {
    const kimchi = language === 'pt-BR' ? 'Kimchi de Abóbora' : 'Pumpkin kimchi'
    const equipment = language === 'pt-BR' ? 'Barril de envelhecimento' : 'Aging barrel'
    const html = await renderItem('pickled-pumpkin', language)
    const uses = section(html, 'sheet-block-uses')

    expect(html).not.toContain(copy[language].artisanTitle)
    expect(html).not.toContain('artisan-row')
    expect(uses).toContain('<h2>Usos</h2>'.replace('Usos', language === 'pt-BR' ? 'Usos' : 'Uses'))
    expect(uses.match(/class="use-button"/g) ?? []).toHaveLength(1)
    expect(uses).toContain('data-sheet-control="use:0"')
    expect(uses).not.toContain('data-sheet-control="use:1"')
    expect(uses).toContain(kimchi)
    expect(uses).toContain(equipment)
    expect(uses).toContain('/catalog/icons/aging-barrel.png')
    expect(uses).toContain(copy[language].useOpensRecipe)
    expect(uses).not.toContain(copy[language].noRecipeUse)
  }
})

test('T-216: fato artesanal sem receita aparece em Usos como informação sem link', async () => {
  for (const language of ['pt-BR', 'en'] as const) {
    const html = await renderFixtureItem(t216Catalog(), 'artisan-item', language)
    const uses = section(html, 'sheet-block-uses')
    const names = language === 'pt-BR'
      ? { linked: 'Produto ligado', unlinked: 'Produto sem receita', machineA: 'Máquina A', machineB: 'Máquina B' }
      : { linked: 'Linked product', unlinked: 'Unlinked product', machineA: 'Machine A', machineB: 'Machine B' }

    expect(html).not.toContain(copy[language].artisanTitle)
    expect(uses.match(/<button/g) ?? []).toHaveLength(1)
    expect(uses).toContain(names.linked)
    expect(uses).toContain(names.machineA)
    expect(uses).toContain(names.unlinked)
    expect(uses).toContain(names.machineB)
    expect(uses).toContain('artisan-info')
    expect(uses).not.toContain(copy[language].noRecipeUse)
  }
})

test('T-216: Resina tem um controle por destino e mantém os três métodos com seus ingredientes e equipamento', async () => {
  for (const language of ['pt-BR', 'en'] as const) {
    const names = language === 'pt-BR'
      ? { trees: ['Pinheiro', 'Álamo', 'Mogno'], machine: 'Extrator de seiva' }
      : { trees: ['Pine tree', 'Poplar tree', 'Mahogany tree'], machine: 'Tap' }
    const html = await renderItem('resin', language)
    const productionBlocks = sections(html, 'sheet-block-production')
    expect(productionBlocks).toHaveLength(1)
    const production = productionBlocks[0]

    expect(production.match(/class="production-button"/g) ?? []).toHaveLength(1)
    expect(production).toContain('data-sheet-control="production:0"')
    expect(production).not.toContain('data-sheet-control="production:1"')
    expect(production).toContain(copy[language].productionMultiple)
    expect(production.match(/class="production-method"/g) ?? []).toHaveLength(3)
    for (const tree of names.trees) {
      expect(production).toContain(`${tree} · 1`)
    }
    expect(production.match(/Extrator de seiva|Tap/g)?.length ?? 0).toBeGreaterThanOrEqual(3)
    expect(production).toContain('/catalog/icons/pine-cone.png')
    expect(production).toContain('/catalog/icons/poplar-seeds.png')
    expect(production).toContain('/catalog/icons/mahogany-seeds.png')
    expect(production).toContain('/catalog/icons/tap.png')

    const uses = section(html, 'sheet-block-uses')
    expect(uses).toContain(language === 'pt-BR' ? 'Barril de envelhecimento' : 'Aging barrel')
    expect(uses).toContain(language === 'pt-BR' ? 'Barril de envelhecimento' : 'Aging barrel')
    for (const content of [production, uses]) {
      expect(content).not.toContain(copy[language].inStock)
      expect(content).not.toContain(copy[language].ownedUtensil)
      expect(content).not.toContain(copy[language].missingUtensil)
      expect(content).not.toContain(copy[language].ownedMachine)
      expect(content).not.toContain(copy[language].missingMachine)
      expect(content).not.toContain(copy[language].recipesReady)
      expect(content).not.toContain(copy[language].recipesAlmost)
      expect(content).not.toContain(copy[language].recipesBlocked)
    }
  }
})

test('T-216: Produto duplo mantém blocos de cozinha e processamento com um único controle', async () => {
  const catalog = t216Catalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const names = language === 'pt-BR'
      ? { cooking: 'Produção na cozinha', processing: 'Processamento', ingredient: 'Fabricado', pot: 'Panela', machine: 'Máquina A' }
      : { cooking: 'Cooking production', processing: 'Processing', ingredient: 'Crafted', pot: 'Pot', machine: 'Machine A' }
    const html = await renderFixtureItem(catalog, 'dual-product', language)
    const blocks = sections(html, 'sheet-block-production')

    expect(blocks).toHaveLength(2)
    expect(blocks[0]).toContain(`<h2>${names.cooking}</h2>`)
    expect(blocks[1]).toContain(`<h2>${names.processing}</h2>`)
    const production = blocks.join('\n')
    expect(production.match(/class="production-button"/g) ?? []).toHaveLength(1)
    expect(production).toContain('data-sheet-control="production:0"')
    expect(production).not.toContain('data-sheet-control="production:1"')
    expect(blocks[0]).toContain('class="production-button"')
    expect(blocks[1]).not.toContain('production-button')
    expect(blocks[0]).toContain(copy[language].productionSharedRecipe)
    expect(blocks[1]).toContain(copy[language].productionSameRecipe)
    expect(production.match(/class="production-method"/g) ?? []).toHaveLength(2)
    expect(production.match(new RegExp(`${names.ingredient} · 1`, 'g')) ?? []).toHaveLength(2)
    expect(blocks[0]).toContain(names.pot)
    expect(blocks[1]).toContain(names.machine)
    expect(production).toContain('/catalog/icons/crafted.png')
    expect(blocks[0]).toContain('/catalog/icons/pot.png')
    expect(blocks[1]).toContain('/catalog/icons/machine-a.png')
  }
})

test('T-216: Usos identifica relação direta e por grupo no mesmo destino sem duplicar botão', async () => {
  const catalog = t216Catalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const names = language === 'pt-BR'
      ? { group: 'Qualquer material', pot: 'Panela', machineA: 'Máquina A', machineB: 'Máquina B' }
      : { group: 'Any material', pot: 'Pot', machineA: 'Machine A', machineB: 'Machine B' }
    const destinations = language === 'pt-BR'
      ? [
          { name: 'Produto misto', equipment: [names.pot] },
          { name: 'Processado', equipment: [names.machineA, names.machineB] },
        ]
      : [
          { name: 'Mixed product', equipment: [names.pot] },
          { name: 'Processed', equipment: [names.machineA, names.machineB] },
        ]
    const html = await renderFixtureItem(catalog, 'wood', language)
    const uses = section(html, 'sheet-block-uses')
    const buttons = uses.match(/<button[\s\S]*?<\/button>/g) ?? []

    for (const destination of destinations) {
      const matching = buttons.filter((button) => button.includes(destination.name))
      expect(matching).toHaveLength(1)
      const button = matching[0]
      expect(button).toContain(copy[language].useDirectRelation)
      expect(button).toContain(copy[language].useGroupRelation)
      expect(button).toContain(names.group)
      for (const equipment of destination.equipment) {
        expect(button).toContain(equipment)
      }
      expect(button.indexOf(copy[language].useDirectRelation)).toBeLessThan(
        button.indexOf(copy[language].useGroupRelation),
      )
    }
  }
})

test('T-216: caminhos normais de uso não ganham rótulos extras de relação', async () => {
  const catalog = t216Catalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const directHtml = await renderItem('pickled-pumpkin', language)
    const directUses = section(directHtml, 'sheet-block-uses')
    expect(directUses.match(/class="use-button"/g) ?? []).toHaveLength(1)
    expect(directUses).not.toContain(copy[language].useDirectRelation)
    expect(directUses).not.toContain(copy[language].useGroupRelation)

    const groupHtml = await renderFixtureItem(catalog, 'group-only', language)
    const groupUses = section(groupHtml, 'sheet-block-uses')
    const groupButtons = groupUses.match(/<button[\s\S]*?<\/button>/g) ?? []
    expect(groupButtons.length).toBeGreaterThan(0)
    expect(groupUses).toContain(language === 'pt-BR' ? 'Qualquer material' : 'Any material')
    expect(groupUses).not.toContain(copy[language].useDirectRelation)
    expect(groupUses).not.toContain(copy[language].useGroupRelation)
  }
})

test('T-216: alternativas de ingrediente aparecem com nome, quantidade e ícones sem misturar com outros métodos', async () => {
  const html = await renderItem('scrap', 'pt-BR')
  const production = section(html, 'sheet-block-production')

  expect(production).toContain('Processamento')
  expect(production).toContain('Lixo ou Panfleto · 2')
  expect(production).toContain('/catalog/icons/trash.png')
  expect(production).toContain('/catalog/icons/flyer.png')
  expect(production).toContain('Máquina de reciclagem')
  expect(production).toContain('/catalog/icons/recycling-machine.png')
  expect(production).not.toContain('Pinheiro')
})

test('T-216: homônimos continuam separados na produção e nos usos da ficha', async () => {
  const catalog = t216Catalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const twinA = await renderFixtureItem(catalog, 'twin-a', language)
    const twinB = await renderFixtureItem(catalog, 'twin-b', language)
    const productionA = section(twinA, 'sheet-block-production')
    const productionB = section(twinB, 'sheet-block-production')
    const usesA = section(twinA, 'sheet-block-uses')
    const usesB = section(twinB, 'sheet-block-uses')

    expect(productionA).toContain(language === 'pt-BR' ? 'Criação gêmea' : 'Twin craft')
    expect(productionA).not.toContain(language === 'pt-BR' ? 'Cozinha gêmea' : 'Twin cook')
    expect(productionB).toContain(language === 'pt-BR' ? 'Cozinha gêmea' : 'Twin cook')
    expect(productionB).not.toContain(language === 'pt-BR' ? 'Criação gêmea' : 'Twin craft')
    expect(usesA).toContain(language === 'pt-BR' ? 'Consome A' : 'Consume A')
    expect(usesA).not.toContain(language === 'pt-BR' ? 'Consome B' : 'Consume B')
    expect(usesB).toContain(language === 'pt-BR' ? 'Consome B' : 'Consume B')
    expect(usesB).not.toContain(language === 'pt-BR' ? 'Consome A' : 'Consume A')
  }
})

test('T-216: uso artesanal não informado aparece uma vez em Usos mesmo com receitas conhecidas', async () => {
  const catalog = t216Catalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const html = await renderFixtureItem(catalog, 'wood', language)
    const uses = section(html, 'sheet-block-uses')
    const warning = `${copy[language].artisanTitle}: ${copy[language].artisanMissing}.`

    expect(uses).toContain(warning)
    expect(uses.split(warning)).toHaveLength(2)
    expect(uses).not.toContain(copy[language].noRecipeUse)
    expect(uses.match(/class="use-button"/g)?.length ?? 0).toBeGreaterThan(0)
    expect(uses).toContain(language === 'pt-BR' ? 'Produto misto' : 'Mixed product')
  }
})

test('T-216: Usos sem receita nem fato artesanal distingue uso artesanal não informado na fonte', async () => {
  const catalog = t216Catalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const html = await renderFixtureItem(catalog, 'plain', language)
    const uses = section(html, 'sheet-block-uses')

    expect(uses).toContain(copy[language].noRecipeUse)
    expect(uses).toContain(`${copy[language].artisanTitle}: ${copy[language].artisanMissing}.`)
    expect(uses).not.toContain('artisan-info')
    expect(uses).not.toContain('artisan-row')
    expect(uses).not.toContain('<button')
  }
})

test('T-216: fato artesanal sem receita mostra os avisos de nome pt-BR e ícone indisponível', async () => {
  const catalog = t216Catalog()
  for (const language of ['pt-BR', 'en'] as const) {
    const names = { product: 'Unconfirmed product', machine: 'Unconfirmed machine' }
    const html = await renderFixtureItem(catalog, 'warning-item', language)
    const uses = section(html, 'sheet-block-uses')

    expect(uses.match(/class="body-text artisan-info"/g) ?? []).toHaveLength(1)
    expect(uses).not.toContain('<button')
    expect(uses).toContain(names.product)
    expect(uses).toContain(names.machine)
    expect(uses.split(names.product)).toHaveLength(2)
    expect(uses.split(names.machine)).toHaveLength(2)
    expect(uses.split(copy[language].ptBrUnconfirmed)).toHaveLength(
      language === 'pt-BR' ? 2 : 1,
    )
    expect(uses.split(copy[language].iconMissing)).toHaveLength(2)
  }
})

test('T-216: ficha do item omite equipamento fora do catálogo em produção e Usos', async () => {
  const catalog = t216Catalog()
  const methodA = catalog.recipes.find((recipe) => recipe.id === 'recipe-method-a')
  const mixed = catalog.recipes.find((recipe) => recipe.id === 'recipe-mixed')
  if (!methodA || !mixed) throw new Error('Receitas do fixture ausentes.')
  methodA.machineId = 'ghost-machine'
  mixed.utensilId = 'ghost-utensil'

  const processedHtml = await renderFixtureItem(catalog, 'processed', 'pt-BR')
  expect(processedHtml).not.toContain('ghost-machine')
  expect(section(processedHtml, 'sheet-block-production')).toContain('Máquina B')

  const woodHtml = await renderFixtureItem(catalog, 'wood', 'pt-BR')
  expect(woodHtml).not.toContain('ghost-utensil')
  expect(section(woodHtml, 'sheet-block-uses')).toContain('Produto misto')
})

test('T-216: fato artesanal aparece quando só receita de outro tipo tem referência equivalente', async () => {
  const catalog = t216Catalog()
  const linkedRecipe = catalog.recipes.find((recipe) => recipe.id === 'recipe-linked')
  if (!linkedRecipe) throw new Error('Receita do fixture ausente.')
  linkedRecipe.kind = 'cooking'
  linkedRecipe.utensilId = 'pot'

  const html = await renderFixtureItem(catalog, 'artisan-item', 'pt-BR')
  const uses = section(html, 'sheet-block-uses')
  expect(uses.match(/class="body-text artisan-info"/g) ?? []).toHaveLength(2)
  expect(uses).toContain('Produto ligado · Máquina A')
})

test('T-216: Usos e produção não usam superfícies de cor diferentes no CSS', () => {
  const css = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '..', 'ui', 'index.css'), 'utf8')
  expect(css).not.toMatch(/\.sheet-block-uses\s*\{[^}]*background/)
  expect(css).not.toMatch(/\.sheet-block-production\s*\{[^}]*background/)
})
