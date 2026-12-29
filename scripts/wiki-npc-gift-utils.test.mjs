import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import {
  collectGiftPreferencesFromGifting,
  giftGradeTermId,
  isSkippableNpcToken,
  resolveNpcId,
} from './wiki-npc-gift-utils.mjs'

test('ignora universal e grau neutro na coleta', () => {
  const itemIds = new Set(['banana'])
  const gifting = {
    love: ['Ben'],
    like: ['universal'],
    neutral: ['Pablo', 'Scott'],
    dislike: ['Leah', 'Macy'],
    hate: [],
  }
  const rows = collectGiftPreferencesFromGifting({
    gifting,
    itemId: 'banana',
    wikiSourceId: 'wiki-banana',
    itemIds,
  })
  assert.deepEqual(rows.find((row) => row.grade === 'love'), {
    npcId: 'ben',
    npcNameEn: 'Ben',
    itemId: 'banana',
    grade: 'love',
    sourceId: 'wiki-banana',
  })
  assert.deepEqual(
    rows
      .filter((row) => row.grade === 'dislike')
      .map((row) => row.npcId)
      .sort(),
    ['leah', 'macy'],
  )
  assert.equal(rows.some((row) => row.npcId === 'pablo'), false)
  assert.equal(rows.some((row) => row.grade === 'like'), false)
})

test('resolve id de NPC com espaço', () => {
  assert.equal(resolveNpcId('Cho Oyu'), 'cho-oyu')
  assert.equal(isSkippableNpcToken('universal'), true)
  assert.equal(giftGradeTermId('love'), 'gift-grade-love')
})

test('não publica item fora do catálogo', () => {
  const rows = collectGiftPreferencesFromGifting({
    gifting: { love: ['Ben'], like: [], dislike: [], hate: [] },
    itemId: 'missing-item',
    wikiSourceId: 'wiki-missing',
    itemIds: new Set(['banana']),
  })
  assert.equal(rows.length, 0)
})

test('resolve os dois nomes sem título para os ids canônicos', () => {
  assert.equal(resolveNpcId('Krakatoa'), resolveNpcId('King Krakatoa'))
  assert.equal(resolveNpcId('Miranjani'), resolveNpcId('Princess Miranjani'))
  assert.equal(resolveNpcId('Jovem Krakatoa'), 'jovem-krakatoa')
})

test('ingestão une grafias da mesma ficha e recusa conflito de grau entre elas', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'coral-npc-gifts-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const dir of ['scripts', 'catalog', '.ingest']) mkdirSync(join(root, dir))
  for (const file of [
    'ingest-npc-gifts.mjs', 'wiki-npc-gift-utils.mjs', 'wiki-item-type-utils.mjs',
    'item-wiki-title-overrides.mjs', 'map-game-ptbr.mjs', 'validate-seed.mjs',
  ]) {
    copyFileSync(new URL(file, import.meta.url), join(root, 'scripts', file))
  }
  const catalogPath = join(root, 'catalog', 'catalog.json')
  writeFileSync(catalogPath, JSON.stringify({ terms: [], items: [{ id: 'cockle' }], sources: [] }))
  const run = (gifting) => {
    writeFileSync(join(root, '.ingest', 'item-wiki-ficha.json'), JSON.stringify({
      items: [{ itemId: 'cockle', wikiTitle: 'Cockle', gifting }],
    }))
    return spawnSync(process.execPath, [join(root, 'scripts', 'ingest-npc-gifts.mjs')], { encoding: 'utf8' })
  }

  const success = run({ love: ['Krakatoa', 'King Krakatoa', 'Miranjani'] })
  assert.equal(success.status, 0, success.stderr)
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
  assert.deepEqual(catalog.giftPreferences.map(({ npcId, grade }) => [npcId, grade]), [
    ['king-krakatoa', 'love'], ['princess-miranjani', 'love'],
  ])
  assert.equal(catalog.terms.find(({ id }) => id === 'princess-miranjani').nameEn, 'Princess Miranjani')

  const conflict = run({ love: ['Miranjani'], like: ['Princess Miranjani'] })
  assert.equal(conflict.status, 1)
  assert.match(conflict.stderr, /Conflito de grau para princess-miranjani e cockle: love versus like/)
})

test('T-49: segunda ingestão conserva ids canônicos e personagem de nome parecido', (t) => {
  const root = mkdtempSync(join(tmpdir(), 'coral-npc-gifts-repeat-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const dir of ['scripts', 'catalog', '.ingest']) mkdirSync(join(root, dir))
  for (const file of [
    'ingest-npc-gifts.mjs', 'wiki-npc-gift-utils.mjs', 'wiki-item-type-utils.mjs',
    'item-wiki-title-overrides.mjs', 'map-game-ptbr.mjs', 'validate-seed.mjs',
  ]) copyFileSync(new URL(file, import.meta.url), join(root, 'scripts', file))
  const catalogPath = join(root, 'catalog', 'catalog.json')
  writeFileSync(catalogPath, JSON.stringify({ terms: [], items: [{ id: 'cockle' }], sources: [] }))
  writeFileSync(join(root, '.ingest', 'item-wiki-ficha.json'), JSON.stringify({
    items: [{ itemId: 'cockle', wikiTitle: 'Cockle', gifting: { love: ['Krakatoa', 'Princess Miranjani', 'Jovem Krakatoa'] } }],
  }))
  const run = () => spawnSync(process.execPath, [join(root, 'scripts', 'ingest-npc-gifts.mjs')], { encoding: 'utf8' })
  assert.equal(run().status, 0)
  const first = JSON.parse(readFileSync(catalogPath, 'utf8'))
  assert.equal(run().status, 0)
  const second = JSON.parse(readFileSync(catalogPath, 'utf8'))
  assert.deepEqual(second.npcs.map(({ id }) => id).sort(), ['jovem-krakatoa', 'king-krakatoa', 'princess-miranjani'])
  assert.deepEqual(second.giftPreferences, first.giftPreferences)
  assert.deepEqual(second.npcs, first.npcs)
})
