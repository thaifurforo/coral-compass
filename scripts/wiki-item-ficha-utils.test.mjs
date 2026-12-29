import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { extractOfficialFicha, parseFirstInfobox, parseGifting, wikiSection } from './wiki-item-ficha-utils.mjs'

function ingestFixture(t) {
  const tmp = join(tmpdir(), 'opencode')
  mkdirSync(tmp, { recursive: true })
  const root = mkdtempSync(join(tmp, 'catalogo-t61-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  cpSync(fileURLToPath(new URL('.', import.meta.url)), join(root, 'scripts'), { recursive: true })
  mkdirSync(join(root, 'catalog', 'icons'), { recursive: true })
  mkdirSync(join(root, '.ingest', 'game-locres'), { recursive: true })
  const write = (name, data) => writeFileSync(join(root, '.ingest', name), JSON.stringify(data))
  const read = (name) => JSON.parse(readFileSync(join(root, name), 'utf8'))
  const run = (script, ...args) => execFileSync(process.execPath, [join('scripts', script), ...args], { cwd: root })
  return { root, write, read, run }
}

function assertMergedItems(catalog) {
  for (const id of ['lily', 'brussel-sprouts']) {
    assert.equal(catalog.items.filter((item) => item.id === id).length, 1, id)
  }
  assert.ok(catalog.items.every(({ id }) => !['lily-flower', 'brussel-sprout', 'brussels-sprouts'].includes(id)))
  assert.equal(catalog.icons.find(({ termId }) => termId === 'lily').assetPath, 'icons/lily-flower.png')
}

test('capturas antigas de tipo usam a ficha da flor e os itens reunidos', (t) => {
  const { root, write, read, run } = ingestFixture(t)
  const info = (itemId, wikiTitle, types, hate) => ({ itemId, wikiTitle, types, gifting: { hate }, officialCaptured: true })
  write('item-wiki-ficha.json', { items: [
    info('lily', 'Lily', ['Human'], ['Ben']),
    info('lily-flower', 'Lily_(flower)', ['Flower'], ['Charles', 'Yuri']),
    info('brussel-sprouts', 'Brussel_sprouts', ['Scavengeable'], ['Aaliyah']),
    info('brussel-sprout', 'Brussel_sprout', [], []),
  ] })
  copyFileSync(new URL('../catalog/catalog.json', import.meta.url), join(root, 'catalog', 'catalog.json'))
  for (let attempt = 0; attempt < 2; attempt += 1) {
    run('convert-item-wiki-ficha-to-type-scrape.mjs', '.ingest/item-wiki-ficha.json')
    const types = read('.ingest/item-type-wiki.json').entries.map(({ itemId, officialTypes }) => [itemId, officialTypes])
    assert.deepEqual(types, [['lily', ['Flower']], ['brussel-sprouts', ['Scavengeable']]])
    assertMergedItems(read('catalog/catalog.json'))
  }
})

test('T-61: reingestão de tipos antigos mantém os itens reunidos e a ficha da flor', (t) => {
  const { root, write, read, run } = ingestFixture(t)
  copyFileSync(new URL('../catalog/catalog.json', import.meta.url), join(root, 'catalog', 'catalog.json'))
  write('item-type-wiki.json', { entries: [
    { itemId: 'lily', wikiTitle: 'Lily', officialTypes: ['Human'] },
    { itemId: 'lily-flower', wikiTitle: 'Lily_(flower)', officialTypes: ['Flower'] },
    { itemId: 'brussel-sprouts', wikiTitle: 'Brussel_sprouts', officialTypes: ['Scavengeable'] },
  ] })
  for (let attempt = 0; attempt < 2; attempt += 1) {
    run('ingest-item-types.mjs')
    const catalog = read('catalog/catalog.json')
    assert.deepEqual(catalog.itemTypeMembers.map(({ itemId, typeId }) => [itemId, typeId]), [
      ['brussel-sprouts', 'scavengeable'], ['lily', 'flower'],
    ])
    assert.ok(catalog.items.every(({ id }) => !['lily-flower', 'brussel-sprout'].includes(id)))
    assert.equal(catalog.icons.find(({ termId }) => termId === 'lily').assetPath, 'icons/lily-flower.png')
  }
})

test('T-61: resumo da flor sem tipos usa a ficha capturada', (t) => {
  const { write, read, run } = ingestFixture(t)
  write('item-wiki-ficha.json', {
    items: [{ itemId: 'lily', wikiTitle: 'Lily_(flower)', types: [], officialCaptured: false }],
    pages: [{ wikiTitle: 'Lily_(flower)', ficha: { types: ['Flower'] }, officialCaptured: true }],
  })
  run('convert-item-wiki-ficha-to-type-scrape.mjs', '.ingest/item-wiki-ficha.json')
  const entries = read('.ingest/item-type-wiki.json').entries
  assert.equal(entries.length, 1)
  assert.deepEqual(entries[0].officialTypes, ['Flower'])
  assert.equal(entries[0].officialCaptured, true)
})

test('T-61: a ingestão de presentes usa a ficha da flor e não a página da personagem', (t) => {
  const { root, write, read, run } = ingestFixture(t)
  const page = (wikitext) => ({ ns: 0, revid: 1, categories: [], wikitext })
  write('wiki-pages.json', {
    capturedAt: '2026-12-29',
    pages: {
      'Module:Gifted item': { ns: 828, wikitext: "local order = {'love', 'like', 'neutral', 'dislike', 'hate'}" },
      'Module:Gifted item/data': { ns: 828, wikitext: "return {'Aaliyah', 'Ben', 'Charles', 'Yuri'}" },
      Lily: page('{{Infobox character}}\n{{Gifted item|hate=Ben}}'),
      'Lily (flower)': page('{{Infobox item}}\n{{Gifted item|hate=Charles; Yuri}}'),
      'Brussel sprouts': page('{{Infobox item}}\n{{Gifted item|hate=Aaliyah}}'),
    },
  })
  write('fandom-gift-categories.json', {})
  copyFileSync(new URL('../catalog/catalog.json', import.meta.url), join(root, 'catalog', 'catalog.json'))
  run('ingest-npc-gifts.mjs')
  const gifts = read('catalog/catalog.json').giftPreferences
    .filter(({ itemId }) => itemId === 'lily' || itemId === 'brussel-sprouts')
    .map(({ npcId, itemId, grade }) => [npcId, itemId, grade])
  assert.deepEqual(gifts, [['aaliyah', 'brussel-sprouts', 'hate'], ['charles', 'lily', 'hate'], ['yuri', 'lily', 'hate']])
})

test('ingestão de processamento mantém a receita da conserva com o ingrediente reunido', (t) => {
  const { root, write, read, run } = ingestFixture(t)
  copyFileSync(new URL('../catalog/catalog.json', import.meta.url), join(root, 'catalog', 'catalog.json'))
  write('game-locres/entries.json', [])
  write('t19-artisan-times.json', {})
  write('t19-dehydrator.json', [])
  const row = (section, product, input) => ({ section, productLinks: [product], productText: product, ingText: `${input} × 1` })
  write('artisan.json', { rows: [
    row('Mason jar', 'Pickled brussel sprouts', 'Brussel sprout'),
    row('Mason jar', 'Pickled brussel sprouts', 'Brussels sprouts'),
    row('Bee house', 'Lily honey', 'Lily (flower)'),
  ] })
  for (let attempt = 0; attempt < 2; attempt += 1) {
    run('ingest-processamento.mjs')
    const catalog = read('catalog/catalog.json')
    assertMergedItems(catalog)
    const recipes = catalog.recipes.filter(({ machineId, outputItemId }) => machineId === 'mason-jar' && outputItemId === 'pickled-brussel-sprouts')
    assert.deepEqual(recipes.map(({ id }) => id), ['recipe-pickled-brussel-sprouts-mason-jar-brussel-sprout'])
    assert.deepEqual(catalog.recipeIngredients.filter(({ recipeId }) => recipeId === recipes[0].id).map(({ itemId }) => itemId), ['brussel-sprouts'])
  }
})

test('ingestão inicial reúne as grafias de grupo e não usa o arquivo da personagem Lily', (t) => {
  const { root, write, read, run } = ingestFixture(t)
  for (const name of ['fish', 'insects', 'artifacts', 'fossils', 'gems', 'critters']) write(`${name}.clean.json`, { rows: [] })
  for (const name of ['fruit-plants', 'fruit-trees', 'offerings.clean']) write(`${name}.json`, [])
  write('offering-altars.json', {})
  write('guardians.json', { offerings: [] })
  write('groups-and-guardians.json', Object.fromEntries(['Any_egg', 'Any_cheese', 'Any_butter', 'Any_flour', 'Any_oil', 'Any_mayonnaise', 'Any_coconut', 'Any_honey'].map((name) => [name, { names: [] }])))
  write('cooking-cdp.clean.json', { recipes: [] })
  write('groups.json', { vegetables: ['Brussel sprout', 'Brussel sprouts', 'Turnip', 'Turnip'], fruits: [] })
  write('crops.clean.json', { rows: [{ name: 'Lily', season: 'Summer crops', rank: 'D', growth: '9 days', sell: '149' }] })
  write('artisan.json', { rows: [
    { section: 'Bee house', productText: 'Lily honey', ings: ['Lily (flower)'] },
    { section: 'Bee house', productText: 'Lily honey', ings: ['Lily'] },
    { section: 'Mason jar', productText: 'Pickled turnip', ings: ['Turnip'] },
    { section: 'Mason jar', productText: 'Pickled turnip', ings: ['Turnip'] },
  ] })
  writeFileSync(join(root, 'catalog', 'icons', 'lily.png'), 'retrato antigo')
  copyFileSync(new URL('../catalog/icons/lily-flower.png', import.meta.url), join(root, 'catalog', 'icons', 'lily-flower.png'))
  for (let attempt = 0; attempt < 2; attempt += 1) {
    run('ingest-mvp-catalog.mjs')
    const catalog = read('catalog/catalog.json')
    assertMergedItems(catalog)
    const icon = catalog.icons.find(({ termId }) => termId === 'lily')
    assert.equal(catalog.sources.find(({ id }) => id === icon.sourceId).url, 'https://coralisland.wiki/wiki/Lily_(flower)')
    assert.deepEqual(catalog.ingredientGroupMembers, [
      { groupId: 'any-vegetable', itemId: 'brussel-sprouts' },
      { groupId: 'any-vegetable', itemId: 'turnip' },
      { groupId: 'any-vegetable', itemId: 'turnip' },
    ])
    assert.deepEqual(catalog.artisanUses.map(({ itemId }) => itemId), ['lily', 'turnip', 'turnip'])
  }
})

test('ingestões de consulta e Criação preservam o item e as quantidades das grafias antigas', (t) => {
  const { root, write, read, run } = ingestFixture(t)
  copyFileSync(new URL('../catalog/catalog.json', import.meta.url), join(root, 'catalog', 'catalog.json'))
  write('game-locres/entries.json', [])
  write('t17-scrape-names.json', ['Lily (flower)', 'Brussel sprout', 'Brussels sprouts'])
  write('t17-wiki-scrape.json', [
    { name: 'Lily (flower)', missing: false },
    { name: 'Lily', missing: false },
    { name: 'Brussel sprouts', missing: false },
  ])
  write('crafting-wiki.json', { recipes: [{
    name: 'Hay', ingredientText: 'Brussel sprout × 3 Lily (flower) × 2',
    ingredients: ['Brussel sprout', 'Lily (flower)'], source: 'Started with',
  }] })
  for (let attempt = 0; attempt < 2; attempt += 1) {
    run('ingest-consulta-crafting.mjs')
    let catalog = read('catalog/catalog.json')
    assertMergedItems(catalog)
    assert.ok(catalog.sources.every(({ id }) => id !== 'wiki-lily'))
    run('ingest-criacao.mjs')
    catalog = read('catalog/catalog.json')
    assertMergedItems(catalog)
    const ingredients = catalog.recipeIngredients.filter(({ recipeId }) => recipeId === 'recipe-hay')
      .map(({ itemId, quantity }) => [itemId, quantity])
    assert.deepEqual(ingredients, [['brussel-sprouts', 3], ['lily', 2]])
  }
})

const turnipWiki = `{{Infobox item
|type         = Vegetable
|seed         = Turnip seeds
|rank         = F
|growth       = 4
|sell         = 40
|season       = Spring
|health       = 31
|energy       = 33
}}
'''Turnip''' is a crop.

==How to obtain==
Turnip grows from [[Turnip seeds]].

===Shop availability===
Sold by Sam.

==Uses==
===Gifting===
{{Gifted item
|love    =
|like    = Aaliyah; Eva; Scott
|neutral = universal
|dislike = Raj; Sam
|hate    =
}}
`

const turnipHtml = `
<div class="pi-item pi-data pi-item-spacing pi-border-color" data-source="type">
  <h3 class="pi-data-label pi-secondary-font"><p>Type</p></h3>
  <div class="pi-data-value pi-font"><p><a href="/wiki/Vegetable">Vegetable</a></p></div>
</div>
<div class="pi-item pi-data pi-item-spacing pi-border-color" data-source="season">
  <h3 class="pi-data-label pi-secondary-font"><p>Season</p></h3>
  <div class="pi-data-value pi-font"><p>Spring</p></div>
</div>
<div class="pi-item pi-data pi-item-spacing pi-border-color" data-source="growth">
  <h3 class="pi-data-label pi-secondary-font"><p>Growth time</p></h3>
  <div class="pi-data-value pi-font"><p>4 days</p></div>
</div>
<div class="pi-item pi-data pi-item-spacing pi-border-color">
  <h3 class="pi-data-label pi-secondary-font"><p>Unlock requirements</p></h3>
  <div class="pi-data-value pi-font"><p>Town rank F</p></div>
</div>
`

test('lê parâmetros do primeiro infobox', () => {
  const infobox = parseFirstInfobox(turnipWiki)
  assert.equal(infobox.params.sell, '40')
  assert.equal(infobox.params.growth, '4')
  assert.equal(infobox.params.season, 'Spring')
})

test('recorta How to obtain e Gifting', () => {
  assert.match(wikiSection(turnipWiki, 'How to obtain'), /Turnip seeds/)
  assert.deepEqual(parseGifting(turnipWiki).like, ['Aaliyah', 'Eva', 'Scott'])
  assert.deepEqual(parseGifting(turnipWiki).dislike, ['Raj', 'Sam'])
})

test('monta a ficha oficial com preço, restore, unlock, growth, season, obtain e gifting', () => {
  const ficha = extractOfficialFicha({ wikitext: turnipWiki, html: turnipHtml })
  assert.deepEqual(ficha.types, ['Vegetable'])
  assert.equal(ficha.sellPrices.basic, 40)
  assert.equal(ficha.restore.health.basic, 31)
  assert.equal(ficha.restore.energy.basic, 33)
  assert.equal(ficha.unlockRequirements.townRank, 'F')
  assert.equal(ficha.unlockRequirements.rendered, 'Town rank F')
  assert.equal(ficha.growthTime.rendered, '4 days')
  assert.equal(ficha.season.rendered, 'Spring')
  assert.match(ficha.howToObtain.text, /Turnip seeds/)
  assert.deepEqual(ficha.gifting.like, ['Aaliyah', 'Eva', 'Scott'])
})

test('lê preço mesmo com comentário HTML no parâmetro', () => {
  const ficha = extractOfficialFicha({
    wikitext: '{{Infobox item\n|sell = 460\n|osmium = 920\n\n<!--Health-->\n|health_osmium = 65\n}}\n',
    html: '',
  })
  assert.equal(ficha.sellPrices.osmium, 920)
  assert.equal(ficha.restore.health.osmium, 65)
})

test('não inventa Type quando a ficha de comida não informa type', () => {
  const ficha = extractOfficialFicha({
    wikitext: '{{Infobox food\n|sell = 260\n|health = 270\n|energy = 285\n}}\n==How to obtain==\nCook it.\n',
    html: '',
  })
  assert.deepEqual(ficha.types, [])
  assert.equal(ficha.sellPrices.basic, 260)
})
