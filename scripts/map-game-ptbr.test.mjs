import assert from 'node:assert/strict'
import test from 'node:test'
import { applyGamePtBr, mapTermFromGameText } from './map-game-ptbr.mjs'

const entries = [
  { ns: 'DT_InventoryItems', key: 'item_21005_name', en: 'Turnip', pt: 'Nabo' },
  { ns: '', key: 'turnip-dialogue', en: 'Turnip', pt: 'Nabo' },
  { ns: 'DT_InventoryItems', key: 'item_21021_name', en: 'Banana', pt: null },
  { ns: 'DT_InventoryItems', key: 'item_milk_name', en: 'Milk', pt: 'Leite' },
  { ns: '', key: 'milk-verb', en: 'Milk', pt: 'Ordenhar' },
  { ns: 'SculptureQuality', key: 'gold', en: 'Gold', pt: 'Ouro' },
  { ns: '', key: 'gold-coins', en: 'Gold', pt: 'Moedas' },
  { ns: '', key: 'any-fish', en: 'Any Fish', pt: 'Qualquer Peixe' },
  { ns: '', key: 'crop-altar', en: 'Crop Altar', pt: 'Altar de Plantações' },
  { ns: '', key: 'guardian-altar', en: 'Guardian Altar', pt: 'Altar do Guardião' },
  { ns: 'DT_InventoryItems', key: 'item_lily_name', en: 'Lily', pt: 'Lírio' },
  { ns: '', key: 'lily-npc', en: 'Lily', pt: 'Lily' },
  { ns: 'DT_InventoryItems', key: 'item_snowdrop_name', en: 'Snowdrop', pt: 'Galanthus' },
  { ns: '', key: 'snowdrop-other', en: 'Snowdrop', pt: 'Galanto' },
]

test('confirma o nome do item pelo texto de DT_InventoryItems', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Turnip' }, entries)
  assert.deepEqual(mapped, { namePtBr: 'Nabo', ptBrStatus: 'confirmed' })
})

test('marca game-shows-english quando a chave pt-BR falta e o jogo volta ao inglês', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Banana' }, entries)
  assert.deepEqual(mapped, { namePtBr: 'Banana', ptBrStatus: 'game-shows-english' })
})

test('usa o namespace do item quando o inglês também aparece com outro sentido', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Milk' }, entries)
  assert.deepEqual(mapped, { namePtBr: 'Leite', ptBrStatus: 'confirmed' })
})

test('usa SculptureQuality para o nome da qualidade', () => {
  const mapped = mapTermFromGameText({ kind: 'quality', nameEn: 'Gold' }, entries)
  assert.deepEqual(mapped, { namePtBr: 'Ouro', ptBrStatus: 'confirmed' })
})

test('casa o inglês do jogo mesmo com capitalização diferente da wiki', () => {
  const mapped = mapTermFromGameText({ kind: 'ingredient-group', nameEn: 'Any fish' }, entries)
  assert.deepEqual(mapped, { namePtBr: 'Qualquer Peixe', ptBrStatus: 'confirmed' })
})

test('completa o altar pelo texto do jogo quando o catálogo omite Altar', () => {
  const crop = mapTermFromGameText({ kind: 'altar', nameEn: 'Crop altar' }, entries)
  const guardian = mapTermFromGameText({ kind: 'altar', nameEn: 'Guardian' }, entries)
  assert.deepEqual(crop, { namePtBr: 'Altar de Plantações', ptBrStatus: 'confirmed' })
  assert.deepEqual(guardian, { namePtBr: 'Altar do Guardião', ptBrStatus: 'confirmed' })
})

test('deixa unconfirmed quando o mesmo inglês tem dois pt-BR no namespace do item', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Snowdrop' }, [
    { ns: 'DT_InventoryItems', key: 'a', en: 'Snowdrop', pt: 'Galanthus' },
    { ns: 'DT_InventoryItems', key: 'b', en: 'Snowdrop', pt: 'Galanto' },
  ])
  assert.equal(mapped, null)
})

test('aplica a fonte do jogo só nos termos resolvidos e preserva o inglês publicado', () => {
  const catalog = applyGamePtBr(
    {
      sources: [{ id: 'wiki-turnip', name: 'Turnip', kind: 'wiki', url: 'https://coralisland.wiki/wiki/Turnip' }],
      terms: [
        {
          id: 'turnip',
          kind: 'item',
          nameEn: 'Turnip',
          namePtBr: null,
          ptBrStatus: 'unconfirmed',
          sourceId: 'wiki-turnip',
        },
        {
          id: 'snowdrop',
          kind: 'item',
          nameEn: 'Snowdrop',
          namePtBr: null,
          ptBrStatus: 'unconfirmed',
          sourceId: 'wiki-snowdrop',
        },
      ],
      fieldTraces: [],
    },
    [
      ...entries,
      { ns: 'DT_InventoryItems', key: 'snow-a', en: 'Snowdrop', pt: 'Galanthus' },
      { ns: 'DT_InventoryItems', key: 'snow-b', en: 'Snowdrop', pt: 'Galanto' },
    ],
    '2026-12-26',
  )

  const turnip = catalog.terms.find((term) => term.id === 'turnip')
  const snowdrop = catalog.terms.find((term) => term.id === 'snowdrop')
  assert.equal(turnip.nameEn, 'Turnip')
  assert.equal(turnip.namePtBr, 'Nabo')
  assert.equal(turnip.ptBrStatus, 'confirmed')
  assert.equal(turnip.sourceId, 'game-text-coral-island')
  assert.equal(snowdrop.ptBrStatus, 'unconfirmed')
  assert.equal(snowdrop.sourceId, 'wiki-snowdrop')
  assert.equal(catalog.sources.some((source) => source.kind === 'game-text'), true)
})
