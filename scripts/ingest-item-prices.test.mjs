import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { cpSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import * as ingestion from './ingest-item-prices.mjs'

const page = (title, wikitext) => ({ ns: 0, title, wikitext, revid: 123 })

function ingest(pages, published = [], names = {}) {
  const items = ['lily', 'keg', 'amber', 'axe', 'bone', ...Object.keys(names)].map((id) => ({
    id, termId: id, sellable: published.some((row) => row.itemId === id), hasQuality: false,
  }))
  return ingestion.ingestItemPrices({
    manifest: { catalogVersion: 'mvp-0.8.6' },
    terms: items.map(({ id }) => ({ id, nameEn: names[id] ?? id })), items,
    itemPrices: published, sources: [], fieldTraces: [],
  }, { pages, capturedAt: '2026-12-29' })
}

test('usa o override de título, preços explícitos e fonte da página do item', () => {
  const { catalog } = ingest([
    page('Lily', '{{Infobox character|sell=999}}'),
    page('Lily (flower)', '{{Infobox item|sell=50|gold=77}}'),
  ])
  assert.deepEqual(catalog.itemPrices.map(({ itemId, quality, amount }) => [itemId, quality, amount]), [
    ['lily', 'basic', 50], ['lily', 'gold', 77],
  ])
  assert.equal(catalog.items[0].hasQuality, true)
  assert.equal(catalog.items[0].sellable, true)
  assert.match(catalog.sources[0].url, /Lily_\(flower\)$/)
  assert.ok(catalog.fieldTraces.some((trace) => trace.fieldName === 'sellPrice'))
})

test('ausência e página de outro tipo não provam que o item não pode ser vendido', () => {
  const { catalog, report } = ingest([
    page('Keg', '{{Infobox item|sell=?}}'),
    page('Amber', '{{Infobox character|sell=900}}'),
    page('Axe', '{{Infobox item|sell=0}}'),
  ])
  assert.deepEqual(catalog.items.map(({ sellable }) => sellable), [null, null, null, false, null])
  assert.deepEqual(catalog.itemPrices, [])
  assert.ok(report.missing.some(({ itemId, reason }) => itemId === 'amber' && reason === 'other-page-type'))
})

test('preço antigo permanece mesmo quando a captura nova diverge', () => {
  const published = [{ itemId: 'amber', quality: 'single', amount: 125, amountStatus: 'informed', sourceId: 'old' }]
  const { catalog, report } = ingest([page('Amber', '{{Infobox item|sell=140}}')], published)
  assert.deepEqual(catalog.itemPrices, published)
  assert.equal(report.divergences[0].itemId, 'amber')
  assert.deepEqual(report.divergences[0].differences, [{ quality: 'single', old: 125, wiki: 140 }])
})

test('segue redirecionamento, ignora preço comentado e reexecuta sem alterar o catálogo', () => {
  const capture = { capturedAt: '2026-12-29', pages: [
    page('Bone', '#REDIRECT [[Strong bone]]'),
    page('Strong bone', '{{Infobox item|sell= <!-- 999 -->|sell=15}}'),
    page('Keg', '{{Infobox item<!-- |sell=999 -->}}'),
  ] }
  const { catalog } = ingest(capture.pages)
  assert.deepEqual(catalog.itemPrices.map(({ itemId, amount }) => [itemId, amount]), [['bone', 15]])
  assert.deepEqual(ingestion.ingestItemPrices(catalog, capture).catalog, catalog)
})

test('usa a coluna de venda da linha que nomeia o item na tabela oficial', () => {
  const { catalog } = ingest([page('Monster Loot', `{| class="wikitable"
|-
!'''Image'''
!'''Name'''
!'''Dropped by'''
!Used in crafting?
!'''Sell Price'''
!'''Description'''
|-
|[[File:Bone.png|center|40x40px]]
|Bone
|Ombuto
|Yes
|15 {{g}}
|Dropped by a monster
|}`)])
  assert.deepEqual(catalog.itemPrices.map(({ itemId, quality, amount }) => [itemId, quality, amount]), [
    ['bone', 'single', 15],
  ])
  assert.equal(catalog.sources[0].url, 'https://coralisland.wiki/wiki/Monster_Loot')
})

test('grava os preços exibidos pelo modelo Food, preservando valor explícito e fonte da ficha', () => {
  const { catalog } = ingest([
    { ...page('Template:Sell prices', `|Food = {{#switch:{{{1|}}}<!--
-->|Bronze|B = {{formatnum:{{#expr:{{{2|}}}*1.15round0}}}}<!--
-->|Silver|S = {{formatnum:{{#expr:{{{2|}}}*1.25round0}}}}<!--
-->|Gold|G = {{formatnum:{{#expr:{{{2|}}}*1.5round0}}}}
|Osmium|O = {{formatnum:{{#expr:{{{2|}}}*2.0round0}}}}
}}`), ns: 10 },
    page('Bone', '{{Infobox food|sell=15|bronze=18|osmium=0}}'),
    page('Insect', `{| class="wikitable"
|-
!Icon
!Name
!Ingredients
!Utensil
!Restores
! data-sort-type="number" |Sell Price
! data-sort-type="number" |[[File:StarBronze.png]]Sell Price
! data-sort-type="number" |[[File:StarSilver.png]]Sell Price
! data-sort-type="number" |[[File:StarGold.png]]Sell Price
! data-sort-type="number" |[[File:StarOsmium.png]]Sell Price
|-
|{{iconNew|Bone.png}}
| style="text-align:center;" |Bone
|Ingredients
|Pot
|20
|15 {{g}}
|17 {{g}}
|19 {{g}}
|23 {{g}}
|30 {{g}}
|}`),
  ])
  assert.deepEqual(catalog.itemPrices.map(({ quality, amount }) => [quality, amount]), [
    ['basic', 15], ['bronze', 18], ['silver', 19], ['gold', 23], ['osmium', 0],
  ])
  assert.ok(catalog.itemPrices.every((row) => row.amountStatus === 'informed'))
  const article = catalog.sources.find((source) => source.id === catalog.itemPrices[0].sourceId)
  assert.equal(article.url, 'https://coralisland.wiki/wiki/Bone')
  const trace = catalog.fieldTraces.find((row) => row.fieldName === 'sellPriceFromFoodTemplate')
  const template = catalog.sources.find((source) => source.id === trace.sourceId)
  assert.match(template.url, /Template:Sell_prices$/)
})

test('aceita milhar e rejeita preço não numérico, interrogação, comentário e página ausente', () => {
  const { catalog, report } = ingest([
    page('Lily (flower)', '{{Infobox item|sell=1,234}}'),
    page('Keg', '{{Infobox item|sell=?}}'),
    page('Amber', '{{Infobox item|sell=indisponível}}'),
    page('Axe', '{{Infobox item|sell=<!-- 999 -->}}'),
  ])
  assert.deepEqual(catalog.itemPrices.map(({ itemId, quality, amount }) => [itemId, quality, amount]), [
    ['lily', 'single', 1234],
  ])
  assert.deepEqual(catalog.items.map(({ sellable }) => sellable), [true, null, null, null, null])
  assert.deepEqual(report.missing.map(({ itemId, reason }) => [itemId, reason]), [
    ['keg', 'non-numeric-price'], ['amber', 'non-numeric-price'],
    ['axe', 'no-price'], ['bone', 'no-page'],
  ])
})

test('recusa calcular preço Food quando falta captura do modelo', () => {
  assert.throws(
    () => ingest([page('Bone', '{{Infobox food|sell=15}}')]),
    /captura precisa conter Template:Sell prices/,
  )
})

test('preserva qualidade informada pela ficha mesmo quando o preço não é informado', () => {
  const { catalog, report } = ingest([page('Bone', '{{Infobox item|diff_quality=1|sell=?}}')])
  const bone = catalog.items.find((item) => item.id === 'bone')
  assert.equal(bone.hasQuality, true)
  assert.equal(bone.sellable, null)
  assert.deepEqual(catalog.itemPrices, [])
  assert.ok(report.missing.some(({ itemId, reason }) => itemId === 'bone' && reason === 'non-numeric-price'))
})

test('reexecuta com preço, ausência e título ambíguo sem mudar catálogo nem rastro', () => {
  const capture = { capturedAt: '2026-12-29', pages: [
    page('Lily', '{{Infobox character|sell=999}}'),
    page('Lily (flower)', '{{Infobox item|sell=50}}'),
    page('Keg', '{{Infobox item|sell=?}}'),
  ] }
  const first = ingest(capture.pages).catalog
  const second = ingestion.ingestItemPrices(first, capture).catalog
  assert.deepEqual(first.itemPrices.map(({ itemId, quality, amount }) => [itemId, quality, amount]), [['lily', 'single', 50]])
  assert.equal(first.items.find(({ id }) => id === 'keg').sellable, null)
  assert.equal(first.sources.length, 1)
  assert.match(first.sources[0].url, /Lily_\(flower\)$/)
  assert.deepEqual(second, first)
})

test('coluna de preço básico com valor igual complementa a ficha, mas preço divergente não prova qualidade', () => {
  const { catalog } = ingest([
    page('Bone', '{{Infobox item|sell=15}}'),
    page('Keg', '{{Infobox item|sell=20}}'),
    page('Amber', '{{Infobox item|sell=10}}'),
    page('Artisan Equipment', `{| class="wikitable"
!Image
!Ingredient
!Processing Time
!Basic Item Price
|-
|{{IconNoLink|Bone.png|40px|Bone}}
|{{cost|stone=Stone}}
|12 Hours
|15 {{g}}
|-
|{{IconNoLink|Keg.png|40px|Keg}}
|{{cost|stone=Stone}}
|12 Hours
|25 {{g}}
|}
{| class="wikitable"
!Image
!Ingredient
!Processing Time
!Item Price
|-
|{{IconNoLink|Amber.png|40px|Amber}}
|{{cost|stone=Stone}}
|12 Hours
|10 {{g}}
|}`),
  ])
  assert.deepEqual(catalog.itemPrices.map(({ itemId, quality, amount }) => [itemId, quality, amount]), [
    ['keg', 'single', 20], ['amber', 'single', 10], ['bone', 'basic', 15],
  ])
  assert.equal(catalog.items.find(({ id }) => id === 'bone').hasQuality, true)
  const trace = catalog.fieldTraces.find((row) => row.entityId === 'bone' && row.fieldName === 'hasQuality')
  assert.equal(catalog.sources.find((source) => source.id === trace.sourceId).name, 'Artisan Equipment')
  assert.equal(catalog.itemPrices.find(({ itemId }) => itemId === 'bone').sourceId, trace.sourceId)
})

test('preserva diff_quality explícito com sell vazio', () => {
  const { catalog } = ingest([page('Bone', '{{Infobox item|diff_quality=1|sell=}}')])
  assert.equal(catalog.items.find(({ id }) => id === 'bone').hasQuality, true)
  assert.deepEqual(catalog.itemPrices, [])
})

function cliFixture(context) {
  const dir = mkdtempSync(join(tmpdir(), 't64-precos-'))
  context.after(() => rmSync(dir, { recursive: true, force: true }))
  cpSync(new URL('./', import.meta.url), join(dir, 'scripts'), { recursive: true })
  mkdirSync(join(dir, 'catalog'))
  const published = join(dir, 'catalog', 'catalog.json')
  const catalog = join(dir, 'copy.json')
  const pages = join(dir, 'pages.json')
  const older = join(dir, 'older.json')
  const catalogData = JSON.stringify({
    manifest: { catalogVersion: 'mvp-0.8.6' }, terms: [{ id: 'bone', nameEn: 'Bone' }],
    items: [{ id: 'bone', termId: 'bone', sellable: false, hasQuality: false }], itemPrices: [], sources: [], fieldTraces: [],
  })
  writeFileSync(published, catalogData)
  writeFileSync(catalog, catalogData)
  writeFileSync(pages, JSON.stringify({ capturedAt: '2026-12-29', pages: [page('Bone', '{{Infobox item|sell=15}}')] }))
  writeFileSync(older, JSON.stringify({ capturedAt: '2026-12-27', pages: [{
    wikiTitle: 'Bone', officialCaptured: true, wikitext: '{{Infobox item|sell=15}}',
  }] }))
  function run(report) {
    return spawnSync(process.execPath, [join(dir, 'scripts', 'ingest-item-prices.mjs'),
      '--catalog', catalog, '--pages', pages, '--older', older, '--report', report], { encoding: 'utf8' })
  }
  return { dir, published, catalog, pages, older, run }
}

test('CLI recusa destino do relatório que seja catálogo ou captura, inclusive por hard link', (context) => {
  const { dir, published, catalog, pages, older, run } = cliFixture(context)
  const alias = join(dir, 'alias.json')
  linkSync(published, alias)
  const paths = [catalog, published, pages, older, alias]
  const before = paths.map((path) => readFileSync(path))
  for (const path of paths) {
    const result = run(path)
    assert.notEqual(result.status, 0, path)
    assert.match(result.stderr, /destino do relatório/i)
    assert.deepEqual(paths.map((file) => readFileSync(file)), before)
  }
})

test('CLI recusa captura vazia ou malformada sem mudar o catálogo nem o relatório', (context) => {
  const { dir, catalog, pages, older, run } = cliFixture(context)
  const report = join(dir, 'report.json')
  writeFileSync(report, '{}')
  const valid = readFileSync(pages)
  const before = readFileSync(catalog)
  for (const malformed of [
    { pages: {} },
    { capturedAt: '2026-12-29', pages: {} },
    { capturedAt: '2026-12-29', pages: [null] },
    { capturedAt: '2026-12-29', pages: [{ ns: 0, title: 'Bone' }] },
    { capturedAt: '2026-12-29', pages: [page('Bone', '')] },
    { capturedAt: '2026-12-29', pages: [{ ...page('Template:Example', 'Example'), ns: 10 }] },
  ]) {
    writeFileSync(pages, JSON.stringify(malformed))
    const result = run(report)
    assert.notEqual(result.status, 0, JSON.stringify(malformed))
    assert.match(result.stderr, /captura/i)
    assert.deepEqual(readFileSync(catalog), before)
    assert.equal(readFileSync(report, 'utf8'), '{}')
  }
  writeFileSync(pages, valid)
  writeFileSync(older, JSON.stringify({ capturedAt: '2026-12-27', pages: {} }))
  const result = run(report)
  assert.notEqual(result.status, 0)
  assert.match(result.stderr, /captura antiga/i)
  assert.deepEqual(readFileSync(catalog), before)
  assert.equal(readFileSync(report, 'utf8'), '{}')
})

const foragePrices = (values) => page('Forageable', `{| class="wikitable"
!Image
!Name
!Season
!Basic Price
![[File:StarBronze.png]]Price
![[File:StarSilver.png]]Price
![[File:StarGold.png]]Price
![[File:StarOsmium.png]]Price
|-
|[[File:Bone.png]]
|Bone
|All Season
${values.map((amount) => amount === null ? '|?' : `|${amount} {{g}}`).join('\n')}
|}`)

const insectPrices = (values) => page('Insect', `{| class="wikitable"
!Image
!Name
!Basic <br> Price
![[File:StarBronze.png]]Price
![[File:StarSilver.png]]Price
![[File:StarGold.png]]Price
![[File:StarOsmium.png]]Price
|-
|[[File:Bone.png]]
|Bone
${values.map((amount) => `|${amount} {{g}}`).join('\n')}
|}`)

test('preço básico confirmado pela tabela conserva também as quatro qualidades explícitas', () => {
  const { catalog } = ingest([page('Bone', '{{Infobox item|sell=15}}'), foragePrices([15, 31, 42, 52, 62])])
  assert.deepEqual(catalog.itemPrices.map(({ quality, amount }) => [quality, amount]), [
    ['basic', 15], ['bronze', 31], ['silver', 42], ['gold', 52], ['osmium', 62],
  ])
  assert.ok(catalog.itemPrices.every((row) => row.sourceId === 'wiki-price-forageable-123'))
})

test('ficha prevalece por qualidade; tabelas em conflito não completam o valor em disputa', () => {
  const { catalog, report } = ingest([
    page('Bone', '{{Infobox item|diff_quality=1|sell=15|gold=77}}'),
    foragePrices([15, 31, 42, 52, null]), insectPrices([15, 32, 42, 53, 62]),
  ])
  assert.deepEqual(catalog.itemPrices.map(({ quality, amount, sourceId }) => [quality, amount, sourceId]), [
    ['basic', 15, 'wiki-price-bone-123'], ['silver', 42, 'wiki-price-forageable-123'],
    ['gold', 77, 'wiki-price-bone-123'], ['osmium', 62, 'wiki-price-insect-123'],
  ])
  assert.ok(report.tableDivergences.some((row) => row.table === 'Forageable' &&
    row.differences.some(({ quality, old, wiki }) => quality === 'gold' && old === 77 && wiki === 52)))
  assert.ok(report.tableDivergences.some((row) => row.table === 'Insect' &&
    row.differences.some(({ quality, old, wiki }) => quality === 'bronze' && old === 31 && wiki === 32)))
})

test('modelo padrão da ficha já exibe os valores e prevalece sobre a tabela', () => {
  const { catalog, report } = ingest([
    { ...page('Template:Sell prices', `|#default = {{#switch:{{{1|}}}<!--
-->|Bronze|B = {{formatnum:{{#expr:{{{2|}}}*1.15round0}}}}<!--
-->|Silver|S = {{formatnum:{{#expr:{{{2|}}}*1.3round0}}}}<!--
-->|Gold|G = {{formatnum:{{#expr:{{{2|}}}*1.5round0}}}}<!--
-->|Osmium|O = {{formatnum:{{#expr:{{{2|}}}*2.0round0}}}}}}
|Food = {{#switch:{{{1|}}}<!--
-->|Bronze|B = {{formatnum:{{#expr:{{{2|}}}*1.15round0}}}}<!--
-->|Silver|S = {{formatnum:{{#expr:{{{2|}}}*1.25round0}}}}<!--
-->|Gold|G = {{formatnum:{{#expr:{{{2|}}}*1.5round0}}}}<!--
-->|Osmium|O = {{formatnum:{{#expr:{{{2|}}}*2.0round0}}}}}}`), ns: 10 },
    { ...page('Template:Infobox scavenge', '{{Sell prices|B|{{{sell|}}}}} {{Sell prices|S|{{{sell|}}}}} {{Sell prices|G|{{{sell|}}}}} {{Sell prices|O|{{{sell|}}}}}'), ns: 10 },
    page('Bone', '{{Infobox scavenge|sell=15}}'), foragePrices([15, 17, 42, 23, 30]),
  ])
  assert.deepEqual(catalog.itemPrices.map(({ quality, amount }) => [quality, amount]), [['basic', 15]])
  assert.ok(report.tableDivergences.some((row) => row.table === 'Forageable' &&
    row.differences.some(({ quality, old, wiki }) => quality === 'silver' && old === 20 && wiki === 42)))
})

const artisanPrices = (header, entries) => page('Artisan Equipment', `{| class="wikitable"
!Image
!Ingredient
!Processing Time
!${header}
|-
${entries.map(([name, amount]) => `|{{IconNoLink|${name}.png|40px|${name}}}
|{{cost|stone=Stone}}
|12 Hours
|${amount} {{g}}`).join('\n|-\n')}
|}`)

test('diff_quality sem preço conserva a qualidade e só aceita básico identificado pela tabela', () => {
  for (const sell of ['', '?']) {
    const ficha = page('Bone', `{{Infobox item|diff_quality=1|sell=${sell}}}`)
    const unknown = ingest([ficha, artisanPrices('Item Price', [['Bone', 15]])])
    const bone = unknown.catalog.items.find(({ id }) => id === 'bone')
    assert.equal(bone.hasQuality, true)
    assert.equal(bone.sellable, null)
    assert.deepEqual(unknown.catalog.itemPrices, [])
    assert.ok(unknown.report.missing.some(({ itemId, reason }) => itemId === 'bone' && reason === 'quality-not-specified'))
    const known = ingest([ficha, artisanPrices('Basic Item Price', [['Bone', 15]])]).catalog
    assert.equal(known.items.find(({ id }) => id === 'bone').hasQuality, true)
    assert.deepEqual(known.itemPrices.map(({ quality, amount }) => [quality, amount]), [['basic', 15]])
  }
})

test('divergência entre tabelas cita a fonte da mesma qualidade, não a coluna genérica', () => {
  const { catalog, report } = ingest([
    artisanPrices('Item Price', [['Bone', 15]]),
    page('Insect', `${insectPrices([15, 31, 42, 52, 62]).wikitext}\n${insectPrices([16, 31, 42, 52, 62]).wikitext}`),
  ])
  assert.deepEqual(catalog.itemPrices.map(({ quality }) => quality), ['bronze', 'silver', 'gold', 'osmium'])
  assert.deepEqual(report.tableDivergences.find(({ table }) => table === 'Insect').differences, [
    { quality: 'basic', old: 15, wiki: 16, source: 'Insect' },
  ])
})

test('Item Price genérico sem ficha só vira básico quando há evidência nominal de qualidade', () => {
  const names = {
    'fermented-buffalo-cheese-wheel': 'Fermented buffalo cheese wheel',
    'fermented-goat-cheese-wheel': 'Fermented goat cheese wheel',
    'large-century-ostrich-egg': 'Large century ostrich egg',
    'large-ostrich-mayonnaise': 'Large ostrich mayonnaise',
    syrup: 'Syrup', 'wool-cloth': 'Wool cloth',
  }
  const known = Object.values(names).map((name) => [name, 20])
  const { catalog } = ingest([artisanPrices('Item Price', [['Bone', 15], ...known])], [], names)
  assert.deepEqual(catalog.itemPrices.map(({ itemId, quality, amount }) => [itemId, quality, amount]), [
    ['bone', 'single', 15], ...Object.keys(names).map((itemId) => [itemId, 'basic', 20]),
  ])
  assert.equal(catalog.items.find(({ id }) => id === 'bone').hasQuality, false)
  assert.ok(catalog.items.filter(({ id }) => id in names).every(({ hasQuality }) => hasQuality))
})
