import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import * as gifts from './wiki-npc-gift-utils.mjs'

const official = (grade) => ({ grade, source: 'official' })
const fandom = (grade) => ({ grade, source: 'fandom' })
const confirmed = (grade) => ({ grade, source: 'jogo' })
const resolve = (input) => {
  const { step, grade, kind, source } = gifts.resolveGiftPair(input)
  return [step, grade, kind, source]
}

test('a: Gort usa apenas a Fandom, com próprio antes do geral', () => {
  assert.deepEqual(resolve({ gort: true, officialGeneral: official('love') }), ['a', null, null, null])
  assert.deepEqual(resolve({ gort: true, fandomOwn: [fandom('like')], fandomGeneral: [fandom('dislike')] }), ['a', 'like', 'own', 'fandom'])
  assert.deepEqual(resolve({ gort: true, fandomOwn: [fandom('like')], fandomGeneral: [fandom('like')] }), ['a', 'like', 'general', 'fandom'])
})

test('b: nominal da oficial antes de grupo e neutro encerra a busca', () => {
  assert.deepEqual(resolve({ officialOwn: [official('neutral')], officialGroups: [official('love')] }), ['b', 'neutral', 'own', 'official'])
  assert.deepEqual(resolve({ officialGroups: [official('like')], officialGeneral: official('like') }), ['b', 'like', 'own', 'official'])
})

test('b: conflito entre graus oficiais confirmados não cai na geral', () => {
  for (const input of [
    { officialOwn: [official('neutral'), official('hate')] },
    { officialGroups: [official('love'), official('like')] },
  ]) {
    assert.deepEqual(resolve({ ...input, officialGeneral: official('like') }), ['b', null, null, null])
  }
})

test('conferência nominal neutra fecha o par, mas Gort continua exclusivo da Fandom', () => {
  const input = {
    confirmedOwn: confirmed('neutral'),
    officialOwn: [official('like'), official('hate')],
    fandomOwn: [fandom('love')],
    confirmedGeneral: confirmed('hate'),
  }
  assert.deepEqual(resolve(input).slice(1), ['neutral', 'own', 'jogo'])
  assert.deepEqual(resolve({ ...input, gort: true }), ['a', 'love', 'own', 'fandom'])
})

test('conferência geral só vale quando o par chega à geral', () => {
  const input = { officialGeneral: official('like'), confirmedGeneral: confirmed('dislike'), fandomGeneral: [fandom('dislike')] }
  assert.deepEqual(resolve(input), ['d', 'dislike', 'general', 'jogo'])
  assert.deepEqual(resolve({ ...input, officialOwn: [official('like')] }), ['b', 'like', 'own', 'official'])
  assert.deepEqual(resolve({ ...input, fandomOwn: [fandom('like')] }), ['c', 'like', 'own', 'fandom'])
  assert.deepEqual(resolve({ ...input, fandomOwn: [fandom('dislike')] }), ['d', 'dislike', 'general', 'jogo'])
  assert.deepEqual(resolve({ ...input, gort: true }), ['a', 'dislike', 'general', 'fandom'])
})

test('linha oficial incerta não veta os passos c–e', () => {
  const uncertainRows = [{ page: 'Archie' }]
  assert.deepEqual(resolve({ uncertainRows, fandomOwn: [fandom('hate')], fandomGeneral: [fandom('like')] }),
    ['c', 'hate', 'own', 'fandom'])
  assert.deepEqual(resolve({ uncertainRows, officialGeneral: official('neutral') }), ['d', 'neutral', 'general', 'official'])
  assert.deepEqual(resolve({ uncertainRows, fandomGeneral: [fandom('like')] }), ['e', 'like', 'general', 'fandom'])
})

test('c–f: categoria própria da Fandom, conflitos, gerais e ausência', () => {
  assert.deepEqual(resolve({ fandomOwn: [fandom('like')], fandomGeneral: [fandom('dislike')], officialGeneral: official('like') }), ['c', 'like', 'own', 'fandom'])
  assert.deepEqual(resolve({ fandomOwn: [fandom('like'), fandom('love')], officialGeneral: official('like') }), ['c', null, null, null])
  assert.deepEqual(resolve({ fandomOwn: [fandom('like')], fandomGeneral: [fandom('like')], officialGeneral: official('hate') }), ['d', 'hate', 'general', 'official'])
  assert.deepEqual(resolve({ fandomGeneral: [fandom('dislike')] }), ['e', 'dislike', 'general', 'fandom'])
  assert.deepEqual(resolve({}), ['f', null, null, null])
})

test('parser separa geral e próprio de mesma nota e ignora Gifts comentado e coluna de ingredientes', () => {
  const npcFor = (name) => name === 'ben' ? name : null
  const text = gifts.withoutWikiComments('<!-- {{Gifted item|love=Ben}} -->{{Gifted item|like=universal; Ben}}')
  const facts = gifts.itemGiftFacts(text, npcFor, 'item', ['love', 'like', 'neutral', 'dislike', 'hate'])
  assert.deepEqual(facts.own.get('ben'), [{ grade: 'like', source: 'item' }])
  assert.deepEqual(facts.general, { grade: 'like', source: 'item' })
  const rows = gifts.characterGiftRows(`{{Infobox character}}
<!-- ==Gifts==
===Hate===
{| class="wikitable"
{{TableGift}}
|-
|icon
|[[Beer]]
|}
-->
==Gifts==
===Loved===
{| class="wikitable"
{{TableGift}}
|-
|icon
|[[Bok choy|Bok coy]]
|description
|machine
|[[Beer]]
|}
==Other==
`)
  assert.equal(rows.length, 1)
  assert.equal(rows[0].label, 'Bok coy')
  assert.equal(rows[0].grade, 'love')
})

test('CA-PRE.2: os pares de Decidido conferem no catálogo publicado', () => {
  const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url), 'utf8'))
  const pairs = new Map(catalog.giftPreferences.map((row) => [`${row.npcId}:${row.itemId}`, row]))
  const generals = Map.groupBy(catalog.giftUniversalPreferences, (row) => row.itemId)
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const cases = [
    ['almond-flour', 'ben', 'like', 'general', 'oficial'], ['almond-flour', 'gort', 'like', 'general', 'fandom'],
    ['almond-flour', 'emily', 'hate', 'own', 'oficial'], ['almond-flour', 'sunny', 'dislike', 'own', 'oficial'],
    ['almond-flour', 'olan', 'neutral', 'own', 'oficial'],
    ['artichoke', 'jack', 'love', 'own', 'oficial'], ['artichoke', 'leah', 'dislike', 'own', 'oficial'],
    ['artichoke', 'raj', 'dislike', 'own', 'oficial'], ['artichoke', 'scott', 'dislike', 'own', 'oficial'],
    ['artichoke', 'macy', 'neutral', 'own', 'oficial'], ['artichoke', 'pablo', 'neutral', 'own', 'oficial'],
    ['artichoke', 'ben', 'like', 'own', 'oficial'], ['artichoke', 'gort', 'like', 'general', 'fandom'],
    ['artichoke-kimchi', 'anne', 'love', 'own', 'oficial'], ['artichoke-kimchi', 'jack', 'love', 'own', 'oficial'],
    ['artichoke-kimchi', 'lily-npc', 'love', 'own', 'oficial'], ['artichoke-kimchi', 'aaliyah', 'hate', 'own', 'oficial'],
    ['artichoke-kimchi', 'ben', 'like', 'general', 'fandom'], ['artichoke-kimchi', 'gort', 'like', 'general', 'fandom'],
    ['barley', 'ben', 'dislike', 'general', 'jogo'], ['barley', 'gort', 'dislike', 'general', 'fandom'],
    ['giant-isopod', 'agung', 'hate', 'own', 'oficial'], ['giant-isopod', 'princess-miranjani', 'hate', 'own', 'oficial'],
    ['giant-isopod', 'queen-nanda-devi', 'dislike', 'own', 'oficial'],
    ['giant-isopod', 'ben', 'dislike', 'general', 'fandom'], ['giant-isopod', 'gort', 'dislike', 'general', 'fandom'],
    ['amaranth', 'eva', 'like', 'own', 'fandom'], ['pear-juice', 'ben', 'like', 'general', 'oficial'],
    ['kiracha-sauce', 'king-krakatoa', 'like', 'own', 'jogo'], ['beer', 'archie', 'hate', 'own', 'jogo'],
    ['coconut', 'archie', 'neutral', 'own', 'jogo'], ['coral-tall-coconut', 'archie', 'like', 'general', 'oficial'],
    ['black-truffle-oil', 'jack', 'love', 'own', 'jogo'], ['coconut', 'macy', 'dislike', 'own', 'jogo'],
    ['whole-coconut-drink', 'macy', 'neutral', 'own', 'jogo'], ['coconut-de-mer', 'macy', 'neutral', 'own', 'jogo'],
    ['petalia-honey', 'denali', 'neutral', 'own', 'jogo'], ['tomato', 'raj', 'like', 'own', 'jogo'],
    ['yogurt', 'noah', 'hate', 'own', 'jogo'], ['fairy-rose', 'princess-miranjani', 'like', 'own', 'jogo'],
    ['clam-shell', 'emma', 'love', 'own', 'jogo'], ['flame-scallop', 'emma', 'love', 'own', 'jogo'],
    ['wool-cloth', 'emma', 'like', 'own', 'jogo'], ['goat-yogurt', 'ben', 'dislike', 'own', 'jogo'],
    ['bell-pepper', 'oliver', 'hate', 'own', 'jogo'], ['hot-pepper', 'oliver', 'hate', 'own', 'jogo'],
    ['bronze-ore', 'luke', 'like', 'own', 'jogo'], ['ruby', 'luke', 'like', 'own', 'jogo'],
  ]
  const resolve = (item, npc) => {
    const own = pairs.get(`${npc}:${item}`)
    if (own) return own
    const general = generals.get(item)?.find((row) => row.npcIds ? row.npcIds.includes(npc) : !row.excludedNpcIds?.includes(npc))
    return general && { ...general, kind: 'general' }
  }
  for (const [item, npc, grade, kind, wiki] of cases) {
    const actual = resolve(item, npc)
    assert.equal(actual?.grade, grade, `${npc}:${item}`)
    assert.equal(actual?.kind, kind, `${npc}:${item}`)
    const source = sources.get(actual.sourceId)
    if (wiki === 'jogo') {
      assert.equal(source.kind, 'game-gift')
    } else {
      assert.equal(new URL(source.url).hostname, wiki === 'oficial' ? 'coralisland.wiki' : 'coralisland.fandom.com')
    }
  }
  assert.equal(resolve('pear-juice', 'gort'), undefined)
  assert.ok(catalog.npcs.every(({ id }) => resolve('ball-of-goop', id)?.grade === 'like'))
})
