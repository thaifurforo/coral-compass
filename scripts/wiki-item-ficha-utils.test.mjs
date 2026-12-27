import assert from 'node:assert/strict'
import test from 'node:test'
import { extractOfficialFicha, parseFirstInfobox, parseGifting, wikiSection } from './wiki-item-ficha-utils.mjs'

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

test('usa Consumable quando a ficha de comida não informa type no wikitext', () => {
  const ficha = extractOfficialFicha({
    wikitext: '{{Infobox food\n|sell = 260\n|health = 270\n|energy = 285\n}}\n==How to obtain==\nCook it.\n',
    html: '',
  })
  assert.deepEqual(ficha.types, ['Consumable'])
  assert.equal(ficha.sellPrices.basic, 260)
})
