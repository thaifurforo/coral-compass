import assert from 'node:assert/strict'
import test from 'node:test'
import * as ingestion from './ingest-item-prices.mjs'

const page = (title, wikitext) => ({ ns: 0, title, wikitext, revid: 123 })

function ingest(pages, published = []) {
  const items = ['lily', 'keg', 'amber', 'axe', 'bone'].map((id) => ({
    id, termId: id, sellable: published.some((row) => row.itemId === id), hasQuality: false,
  }))
  return ingestion.ingestItemPrices({
    manifest: { catalogVersion: 'mvp-0.8.6' },
    terms: items.map(({ id }) => ({ id, nameEn: id })), items,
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
