import assert from 'node:assert/strict'
import test from 'node:test'
import {
  parseTypesFromHtml,
  parseTypesFromWikitext,
  typeIdFromLabel,
  usesInfoboxFood,
} from './wiki-item-type-utils.mjs'

test('parseia um ou mais campos type do infobox', () => {
  const wikitext = `{{Infobox crop
|type = Vegetable
|name = Turnip
}}
{{Infobox item
| type = Resource
}}`
  assert.deepEqual(parseTypesFromWikitext(wikitext), ['Vegetable', 'Resource'])
})

test('ignora type ausente no wikitext', () => {
  assert.deepEqual(parseTypesFromWikitext('{{Infobox food\n|sell = 10\n}}'), [])
  assert.equal(usesInfoboxFood('{{Infobox food\n|sell = 10\n}}'), true)
})

test('lê o Type publicado no HTML da ficha', () => {
  const html = `<div class="pi-item pi-data" data-source="type">
    <h3 class="pi-data-label"><p>Type</p></h3>
    <div class="pi-data-value pi-font"><p><a href="/wiki/Consumable">Consumable</a></p></div>
  </div>`
  assert.deepEqual(parseTypesFromHtml(html), ['Consumable'])
})

test('gera id estável para o tipo', () => {
  assert.equal(typeIdFromLabel('Monster essence'), 'monster-essence')
})