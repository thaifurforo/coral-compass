import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { applyIconCandidates, ICON_CANDIDATES, resolveIconCandidates } from './ingest-catalog-icons.mjs'

const png = readFileSync(new URL('../catalog/icons/turnip.png', import.meta.url))
const otherPng = readFileSync(new URL('../catalog/icons/daisy.png', import.meta.url))

function fixture() {
  return {
    sources: [{ id: 'wiki-crafting', name: 'Crafting', kind: 'wiki', url: 'https://coralisland.wiki/wiki/Crafting' }],
    terms: [
      { id: 'glue-trap', kind: 'item', nameEn: 'Glue trap' },
      { id: 'recipe-glue-trap', kind: 'recipe', nameEn: 'Glue trap' },
      { id: 'daisy', kind: 'item', nameEn: 'Daisy' },
      { id: 'any-flower', kind: 'ingredient-group', nameEn: 'Any flower' },
    ],
    items: [
      { id: 'glue-trap', termId: 'glue-trap' },
      { id: 'daisy', termId: 'daisy' },
    ],
    ingredientGroups: [{ id: 'any-flower', termId: 'any-flower' }],
    ingredientGroupMembers: [{ groupId: 'any-flower', itemId: 'daisy' }],
    recipes: [{ id: 'recipe-glue-trap', termId: 'recipe-glue-trap', outputItemId: 'glue-trap' }],
    icons: [
      { termId: 'glue-trap', iconStatus: 'missing', sourceId: 'wiki-crafting' },
      { termId: 'recipe-glue-trap', iconStatus: 'missing', sourceId: 'wiki-crafting' },
      { termId: 'daisy', assetPath: 'icons/daisy.png', iconStatus: 'informed', sourceId: 'wiki-crafting' },
      { termId: 'any-flower', iconStatus: 'missing', sourceId: 'wiki-crafting' },
    ],
  }
}

function candidate(termId, fileTitle, fields = {}) {
  return { termId, origin: 'wiki', reference: `https://coralisland.wiki/wiki/File:${fileTitle}`, bytes: png, ...fields }
}

function iconOf(catalog, termId) {
  return catalog.icons.find((icon) => icon.termId === termId)
}

function reasonOf(result, termId) {
  return result.pending.find((entry) => entry.termId === termId)?.reason
}

test('receita e item produzido geram um só pedido de imagem', () => {
  const catalog = fixture()
  const result = resolveIconCandidates(catalog, [])
  const requestsForSameProduct = result.pending.filter((entry) => ['glue-trap', 'recipe-glue-trap'].includes(entry.termId))

  assert.equal(requestsForSameProduct.length, 1)
  assert.equal(requestsForSameProduct[0].termId, 'glue-trap')
  assert.deepEqual(result.links, [
    { recipeId: 'recipe-glue-trap', recipeTermId: 'recipe-glue-trap', itemId: 'glue-trap', termId: 'glue-trap' },
  ])
})

test('candidatos iguais do item e da receita viram uma imagem e um vínculo comum', () => {
  const catalog = fixture()
  const result = resolveIconCandidates(catalog, [
    candidate('glue-trap', '417Glue_trap.png'),
    candidate('recipe-glue-trap', '417Glue_trap.png'),
  ])
  assert.deepEqual(result.accepted.map((entry) => entry.termId), ['glue-trap'])

  const published = applyIconCandidates(catalog, result)
  const { termId: itemTermId, ...itemIcon } = iconOf(published, 'glue-trap')
  const { termId: recipeTermId, ...recipeIcon } = iconOf(published, 'recipe-glue-trap')
  assert.notEqual(itemTermId, recipeTermId)
  assert.deepEqual(recipeIcon, itemIcon)
  assert.equal(itemIcon.assetPath, 'icons/glue-trap.png')
  assert.equal(published.sources.find((source) => source.id === itemIcon.sourceId).url, 'https://coralisland.wiki/wiki/File:417Glue_trap.png')
})

test('imagens diferentes para o mesmo produto ficam pendentes', () => {
  const result = resolveIconCandidates(fixture(), [
    candidate('glue-trap', 'Glue_trap.png'),
    candidate('recipe-glue-trap', '417Glue_trap.png', { bytes: otherPng }),
  ])
  assert.deepEqual(result.accepted, [])
  assert.equal(reasonOf(result, 'glue-trap'), 'candidatos-divergentes')
})

test('grupo de flores continua missing quando só há uma flor específica', () => {
  const catalog = fixture()
  for (const fields of [{}, { evidence: 'Daisy é uma flor do grupo.' }]) {
    const result = resolveIconCandidates(catalog, [candidate('any-flower', 'Daisy.png', fields)])
    const flowerGroup = iconOf(applyIconCandidates(catalog, result), 'any-flower')

    assert.equal(flowerGroup.iconStatus, 'missing')
    assert.equal(flowerGroup.assetPath, undefined)
    assert.equal(reasonOf(result, 'any-flower'), 'imagem-de-outro-termo')
  }
})

test('grupo aceita a imagem que a fonte dá ao próprio grupo', () => {
  const result = resolveIconCandidates(fixture(), [candidate('any-flower', 'Any_flower.png')])
  assert.deepEqual(result.accepted.map((entry) => entry.termId), ['any-flower'])
})

test('imagem ilegível, ausente ou ligada ao ID errado é rejeitada', () => {
  const broken = Buffer.from(png)
  broken[60] ^= 0xff
  const cases = [
    [{ bytes: Buffer.from('<html>403</html>') }, 'Glue_trap.png', 'imagem-ilegivel'],
    [{ bytes: png.subarray(0, png.length - 20) }, 'Glue_trap.png', 'imagem-ilegivel'],
    [{ bytes: broken }, 'Glue_trap.png', 'imagem-ilegivel'],
    [{ bytes: undefined }, 'Glue_trap.png', 'arquivo-ausente'],
    [{}, 'Daisy.png', 'imagem-de-outro-termo'],
    [{}, 'Sticky_thing.png', 'vinculo-nao-comprovado'],
    [{ origin: 'fandom' }, 'Glue_trap.png', 'origem-invalida'],
    [{ reference: 'https://coralisland.fandom.com/wiki/File:Glue_trap.png' }, 'Glue_trap.png', 'origem-invalida'],
  ]
  for (const [fields, title, reason] of cases) {
    const result = resolveIconCandidates(fixture(), [candidate('glue-trap', title, fields)])
    assert.deepEqual(result.accepted, [], reason)
    assert.equal(reasonOf(result, 'glue-trap'), reason)
  }

  const unknown = resolveIconCandidates(fixture(), [candidate('nao-existe', 'Glue_trap.png')])
  assert.deepEqual(unknown.accepted, [])
  assert.equal(reasonOf(unknown, 'nao-existe'), 'termo-desconhecido')
})

test('nome de arquivo diferente só vale com a evidência registrada', () => {
  const result = resolveIconCandidates(fixture(), [
    candidate('glue-trap', 'Sticky_thing.png', { evidence: 'A página Crafting rotula o arquivo como Glue trap.' }),
  ])
  assert.deepEqual(result.accepted.map((entry) => entry.termId), ['glue-trap'])
})

test('resolver não altera a entrada e aplicar duas vezes dá o mesmo catálogo', () => {
  const catalog = fixture()
  const before = structuredClone(catalog)
  const candidates = [candidate('glue-trap', '417Glue_trap.png')]
  const once = applyIconCandidates(catalog, resolveIconCandidates(catalog, candidates))
  const twice = applyIconCandidates(once, resolveIconCandidates(once, candidates))

  assert.deepEqual(catalog, before)
  assert.deepEqual(twice, once)
})

test('catálogo publicado já contém o resultado da ingestão', () => {
  const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url), 'utf8'))
  const candidates = ICON_CANDIDATES.map((entry) => {
    const icon = iconOf(catalog, entry.termId)
    return { ...entry, bytes: icon.iconStatus === 'informed' ? readFileSync(new URL(`../catalog/${icon.assetPath}`, import.meta.url)) : undefined }
  })
  const result = resolveIconCandidates(catalog, candidates)

  assert.deepEqual(applyIconCandidates(catalog, result), catalog)
  const missing = new Set(catalog.icons.filter((icon) => icon.iconStatus === 'missing').map((icon) => icon.termId))
  const explained = new Set([...result.pending.map((entry) => entry.termId), ...result.links.map((link) => link.recipeTermId)])
  assert.deepEqual([...missing].filter((termId) => !explained.has(termId)), [])
  assert.equal(result.pending.length + result.links.length, missing.size)
})
