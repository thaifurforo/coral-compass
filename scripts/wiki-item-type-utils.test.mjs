import assert from 'node:assert/strict'
import test from 'node:test'
import { parseTypesFromWikitext, typeIdFromLabel } from './wiki-item-type-utils.mjs'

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

test('ignora type ausente', () => {
  assert.deepEqual(parseTypesFromWikitext('{{Infobox food\n|sell = 10\n}}'), [])
})

test('gera id estável para o tipo', () => {
  assert.equal(typeIdFromLabel('Monster essence'), 'monster-essence')
})