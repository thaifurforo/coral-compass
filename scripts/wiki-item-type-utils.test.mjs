import assert from 'node:assert/strict'
import test from 'node:test'
import {
  parseTypesFromOfficialHtml,
  parseTypesFromWikitext,
  resolveTypeTermId,
  typeIdFromLabel,
} from './wiki-item-type-utils.mjs'

test('parseia um ou mais campos type do infobox', () => {
  const wikitext = `{{Infobox crop
|type = Vegetable
|name = Turnip
}}
{{Infobox item
|type = Resource
}}`
  assert.deepEqual(parseTypesFromWikitext(wikitext), ['Vegetable', 'Resource'])
})

test('lê Type da ficha renderizada da wiki oficial', () => {
  const html = `<div data-source="type">
    <h3 class="pi-data-label"><p>Type</p></h3>
    <div class="pi-data-value"><p><a href="/wiki/Consumable" title="Consumable">Consumable</a></p></div>
  </div>`
  assert.deepEqual(parseTypesFromOfficialHtml(html), ['Consumable'])
})

test('ignora bloco sem Type publicado', () => {
  assert.deepEqual(parseTypesFromWikitext('{{Infobox food\n|sell = 10\n}}'), [])
  assert.deepEqual(parseTypesFromOfficialHtml('<div data-source="sell">x</div>'), [])
})

test('gera id estável para o tipo', () => {
  assert.equal(typeIdFromLabel('Monster essence'), 'monster-essence')
})

test('evita colisão com termo de item ou Domínio', () => {
  const termsById = new Map([
    ['decoy', { id: 'decoy', kind: 'item' }],
    ['farming', { id: 'farming', kind: 'mastery' }],
  ])
  assert.equal(resolveTypeTermId('Decoy', termsById), 'type-decoy')
  assert.equal(resolveTypeTermId('Farming', termsById), 'type-farming')
})