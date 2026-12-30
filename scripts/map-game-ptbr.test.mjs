import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { copyFileSync, existsSync, linkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import {
  applyGamePtBr,
  collectGamePtBrReview,
  mapTermFromGameText,
  restorePublishedPtBr,
  REVIEWED_PTBR,
} from './map-game-ptbr.mjs'

const here = dirname(fileURLToPath(import.meta.url))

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
  { ns: 'NPCName', key: 'Lily', en: 'Lily', pt: 'Lily' },
  { ns: 'DT_InventoryItems', key: 'item_snowdrop_name', en: 'Snowdrop', pt: 'Galanthus' },
  { ns: '', key: 'snowdrop-other', en: 'Snowdrop', pt: 'Galanto' },
]

test('confirma o nome do item pelo texto de DT_InventoryItems', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Turnip' }, entries)
  assert.deepEqual(mapped, { namePtBr: 'Nabo', ptBrStatus: 'confirmed' })
})

test('campo pt-BR vazio não vira game-shows-english', () => {
  for (const pt of [null, undefined, '', '   ']) {
    const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Banana' }, [
      { ns: 'DT_InventoryItems', key: 'item_21021_name', en: 'Banana', pt },
    ])
    assert.equal(mapped, null)
  }
})

test('texto pt-BR explícito igual ao inglês mantém o formato game-shows-english', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Banana' }, [
    { ns: 'DT_InventoryItems', key: 'item_21021_name', en: 'Banana', pt: 'Banana' },
  ])
  assert.deepEqual(mapped, { namePtBr: 'Banana', ptBrStatus: 'game-shows-english' })
})

test('NPC Lily não recebe o nome da flor', () => {
  const term = { kind: 'npc', nameEn: 'Lily' }
  assert.deepEqual(mapTermFromGameText(term, entries), { namePtBr: 'Lily', ptBrStatus: 'game-shows-english' })
  assert.equal(mapTermFromGameText(term, entries.filter((entry) => entry.ns !== 'NPCName')), null)
  assert.equal(mapTermFromGameText({ kind: 'item', nameEn: 'Lily' }, entries).namePtBr, 'Lírio')
})

test('Any gem não recebe o nome de uma gema, nem no namespace global', () => {
  const term = { kind: 'ingredient-group', nameEn: 'Any gem' }
  const amber = [
    { ns: 'DT_InventoryItems', key: 'item_amber_name', en: 'Any gem', pt: 'Âmbar' },
    { ns: '', key: 'amber-label', en: 'Any gem', pt: 'Âmbar' },
  ]
  assert.equal(mapTermFromGameText(term, amber), null)
  assert.deepEqual(
    mapTermFromGameText(term, [...amber, { ns: '', key: 'any-gem', en: 'Any gem', pt: 'Qualquer gema' }]),
    { namePtBr: 'Qualquer gema', ptBrStatus: 'confirmed' },
  )
})

test('a chave de descrição não serve de nome, mesmo no namespace do item', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Milk' }, [
    { ns: 'DT_InventoryItems', key: 'item_milk_description', en: 'Milk', pt: 'Leite fresco' },
  ])
  assert.equal(mapped, null)
})

test('item sem nome no inventário não herda texto de outro contexto', () => {
  assert.equal(mapTermFromGameText({ kind: 'item', nameEn: 'Milk' }, [
    { ns: '', key: 'milk-verb', en: 'Milk', pt: 'Ordenhar' },
  ]), null)
})

test('Murex mantém a exceção revisada fora do inventário', () => {
  const term = { kind: 'item', nameEn: 'Murex' }
  assert.deepEqual(mapTermFromGameText(term, [{ ns: 'Other', key: 'murex', en: 'Murex', pt: 'Múrex' }]), {
    namePtBr: 'Múrex', ptBrStatus: 'confirmed',
  })
  assert.equal(mapTermFromGameText(term, [{ ns: 'Other', key: 'murex', en: 'Murex', pt: 'Outro' }]), null)
})

test('NPC com título fica para revisão', () => {
  assert.equal(mapTermFromGameText({ kind: 'npc', nameEn: 'King Example' }, [
    { ns: 'NPCName', key: 'KingExample', en: 'King Example', pt: 'Rei Exemplo' },
  ]), null)
})

test('entradas conflitantes na mesma chave não resolvem o nome', () => {
  const turnip = { ns: 'DT_InventoryItems', key: 'item_1_name', en: 'Turnip', pt: 'Nabo' }
  const term = { kind: 'item', nameEn: 'Turnip' }
  assert.equal(mapTermFromGameText(term, [turnip, { ...turnip, pt: 'Rabanete' }]), null)
  assert.equal(mapTermFromGameText(term, [turnip, { ...turnip, en: 'Radish', pt: 'Rabanete' }]), null)
  assert.equal(mapTermFromGameText(term, [turnip, { ...turnip }]).namePtBr, 'Nabo')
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

test('prefere DT_InventoryItems quando outro namespace casa o inglês com a capitalização da wiki', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Ground Beetle' }, [
    { ns: '', key: 'ground-beetle-other', en: 'Ground Beetle', pt: 'Besouro-do-solo' },
    { ns: 'DT_InventoryItems', key: 'item_134003_name', en: 'Ground beetle', pt: 'Carabídeo' },
  ])
  assert.deepEqual(mapped, { namePtBr: 'Carabídeo', ptBrStatus: 'confirmed' })
})

test('completa o altar pelo texto do jogo quando o catálogo omite Altar', () => {
  const crop = mapTermFromGameText({ kind: 'altar', nameEn: 'Crop altar' }, entries)
  const guardian = mapTermFromGameText({ kind: 'altar', nameEn: 'Guardian' }, entries)
  assert.deepEqual(crop, { namePtBr: 'Altar de Plantações', ptBrStatus: 'confirmed' })
  assert.deepEqual(guardian, { namePtBr: 'Altar do Guardião', ptBrStatus: 'confirmed' })
})

test('deixa unconfirmed quando o mesmo inglês tem dois pt-BR no namespace do item', () => {
  const mapped = mapTermFromGameText({ kind: 'item', nameEn: 'Snowdrop' }, [
    { ns: 'DT_InventoryItems', key: 'item_a_name', en: 'Snowdrop', pt: 'Galanthus' },
    { ns: 'DT_InventoryItems', key: 'item_b_name', en: 'Snowdrop', pt: 'Galanto' },
  ])
  assert.equal(mapped, null)
})

test('cada tipo de termo só aceita o texto do próprio contexto', () => {
  const contexts = [
    ['quality', 'SculptureQuality', 'Gold', 'Ouro'],
    ['item-type', 'ItemCategory', 'Fruit', 'Fruta'],
    ['gift-grade', 'DT_GiftReaction', 'Love', 'Adora'],
    ['season', 'ST_Time', 'Fall', 'Outono'],
    ['town-rank', 'TownRank', 'Rank', 'Nível'],
    ['offering', 'Offering', 'Rare Crops', 'Plantações Raras'],
    ['utensil', 'CookingUtensils', 'Pot', 'Panela'],
    ['machine', 'CookingUtensils', 'Dehydrator', 'Desidratador'],
    ['recipe', 'DT_CookingRecipes', 'Fish soup', 'Sopa de peixe'],
  ]
  for (const [kind, ns, en, pt] of contexts) {
    const own = { ns, key: en, en, pt }
    const others = ['', 'NPCName', 'Dialogue'].map((other) => ({ ns: other, key: en, en, pt: 'Outro sentido' }))
    assert.deepEqual(mapTermFromGameText({ kind, nameEn: en }, [...others, own]), { namePtBr: pt, ptBrStatus: 'confirmed' }, kind)
    assert.equal(mapTermFromGameText({ kind, nameEn: en }, others), null, kind)
  }
  assert.equal(mapTermFromGameText({ kind: 'mastery', nameEn: 'Gold' }, entries), null, 'tipo sem contexto conhecido')
})

test('receita prefere o texto de receita e só usa o do inventário na falta dele', () => {
  const term = { kind: 'recipe', nameEn: 'Sauteed chard' }
  const recipe = { ns: 'DT_CookingRecipes', key: 'recipe_1_name', en: 'Sauteed chard', pt: 'Acelga Refogada' }
  const item = { ns: 'DT_InventoryItems', key: 'item_1_name', en: 'Sauteed chard', pt: 'Acelga salteada' }
  assert.equal(mapTermFromGameText(term, [item, recipe]).namePtBr, 'Acelga Refogada')
  assert.equal(mapTermFromGameText(term, [item]).namePtBr, 'Acelga salteada')
  assert.equal(mapTermFromGameText(term, [item, { ...recipe, pt: null }]), null, 'receita vazia não herda o nome do item')
})

test('todo título conhecido fica para revisão, sem confundir nome que só começa igual', () => {
  const map = (nameEn) =>
    mapTermFromGameText({ kind: 'npc', nameEn }, [{ ns: 'NPCName', key: nameEn, en: nameEn, pt: `${nameEn} pt` }])
  for (const nameEn of ['Chieftain', 'King Example', 'Princess Miranjani', 'Queen Nanda Devi']) {
    assert.equal(map(nameEn), null, nameEn)
  }
  assert.equal(map('Kingsley').namePtBr, 'Kingsley pt')
})

test('captura divergente preserva nomes aprovados e lista só os novos presentes para revisão', () => {
  const catalog = JSON.parse(readFileSync(join(here, '..', 'catalog', 'catalog.json'), 'utf8'))
  const namespaces = {
    recipe: 'DT_CookingRecipes', npc: 'NPCName', 'item-type': 'ItemCategory', 'gift-grade': 'DT_GiftReaction',
    quality: 'SculptureQuality', 'town-rank': 'TownRank', 'ingredient-group': '',
  }
  const divergent = catalog.terms.map(({ kind, nameEn }) => ({
    ns: namespaces[kind] ?? 'DT_InventoryItems', key: `${kind}_${nameEn}_name`, en: nameEn, pt: `Qualquer outro ${nameEn}`,
  }))
  const firstPass = applyGamePtBr(catalog, divergent, '2030-01-01')
  assert.deepEqual(firstPass, catalog)
  assert.deepEqual(applyGamePtBr(firstPass, divergent, '2030-01-01'), firstPass)

  const report = collectGamePtBrReview(catalog, divergent)
  assert.deepEqual(
    report.candidates.map(({ termId }) => termId),
    catalog.terms.filter((term) => term.sourceId?.startsWith('wiki-presente-')).map(({ id }) => id),
  )
  assert.deepEqual(report.review, [])
})

test('a lista de nomes revisados permanece íntegra', () => {
  assert.equal(Object.keys(REVIEWED_PTBR).length, 52)
  assert.equal(REVIEWED_PTBR['ocean-scavengables'], 'Espólios do Oceano')
  assert.equal(REVIEWED_PTBR['any-egg'], 'Qualquer Ovo')
  assert.equal(REVIEWED_PTBR['recipe-sauteed-chard'], 'Acelga Refogada')
  assert.equal(REVIEWED_PTBR['sauteed-chard'], 'Acelga salteada')
})

function term(id, kind, nameEn, extra = {}) {
  return { id, kind, nameEn, namePtBr: null, ptBrStatus: 'unconfirmed', sourceId: 'wiki', ...extra }
}

function sampleCatalog() {
  return {
    manifest: { catalogVersion: 'mvp-9.9.9', generatedAt: '2025-01-01', notes: 'Nota mantida' },
    sources: [
      { id: 'wiki', name: 'Wiki', kind: 'wiki', capturedAt: '2025-01-01' },
      { id: 'game-text-coral-island', name: 'Jogo', kind: 'game-text', capturedAt: '2025-01-02' },
      { id: 'tela', name: 'Tela', kind: 'game-text', capturedAt: '2025-01-03' },
      { id: 'editorial', name: 'Editorial', kind: 'editorial', capturedAt: '2025-01-04' },
      { id: 'preservado', name: 'Preservado', kind: 'preserved-name', capturedAt: '2025-01-05' },
    ],
    terms: [
      term('turnip', 'item', 'Turnip'),
      term('any-egg', 'ingredient-group', 'Any egg'),
      term('banana', 'item', 'Banana', { namePtBr: 'Banana', ptBrStatus: 'game-shows-english', ptBrSourceId: 'tela' }),
      term('milk', 'item', 'Milk', { namePtBr: 'Leite antigo', ptBrStatus: 'confirmed', sourceId: 'game-text-coral-island', note: 'manter' }),
      term('fruit', 'item-type', 'Fruit', { namePtBr: 'Fruta', ptBrStatus: 'editorial-approved', ptBrSourceId: 'editorial', ptBrReference: 'decisão' }),
      term('ben', 'npc', 'Ben', { namePtBr: 'Ben', ptBrStatus: 'preserved-name', ptBrSourceId: 'preservado', ptBrReference: 'decisão' }),
    ],
    items: [{ id: 'turnip', termId: 'turnip' }],
    fieldTraces: [{ entityKind: 'term', entityId: 'milk', fieldName: 'namePtBr', sourceId: 'game-text-coral-island' }],
  }
}

const editorialUnlock = term('unlock-lings-lab', 'unlock', 'Lings Lab', {
  namePtBr: 'Laboratório da Ling',
  ptBrStatus: 'editorial-approved',
  ptBrSourceId: 'editorial',
  ptBrReference: 'Decisão da mantenedora em 28/12/2026',
})
const editorialUnlockTrace = {
  entityKind: 'term', entityId: editorialUnlock.id, fieldName: 'namePtBr', sourceId: editorialUnlock.ptBrSourceId,
}

test('applyGamePtBr preserva fatos, fontes, notas e aprovações e não promove pendentes', () => {
  const input = sampleCatalog()
  const before = structuredClone(input)
  const firstPass = applyGamePtBr(input, entries, '2026-12-28')
  assert.deepEqual(firstPass, before)
  assert.deepEqual(input, before, 'a entrada não pode ser alterada')
  assert.deepEqual(applyGamePtBr(firstPass, entries, '2026-12-28'), firstPass)
})

test('applyGamePtBr devolve a pendente o inglês presumido sem fonte do jogo e o relatório guarda o texto', () => {
  const input = sampleCatalog()
  input.terms.push(term('soka', 'item', 'Soka', { namePtBr: 'Soka', ptBrStatus: 'game-shows-english', note: 'fato' }))
  input.fieldTraces.push(
    { entityKind: 'term', entityId: 'soka', fieldName: 'namePtBr', sourceId: 'wiki' },
    { entityKind: 'term', entityId: 'soka', fieldName: 'nameEn', sourceId: 'wiki' },
  )
  const firstPass = applyGamePtBr(input, [{ ns: 'DT_InventoryItems', key: 'item_soka_name', en: 'Soka', pt: '' }], '2026-12-28')
  assert.deepEqual(firstPass.terms.at(-1), term('soka', 'item', 'Soka', { note: 'fato' }))
  assert.deepEqual(firstPass.fieldTraces.filter((trace) => trace.entityId === 'soka').map((trace) => trace.fieldName), ['nameEn'])
  assert.deepEqual(applyGamePtBr(firstPass, [], '2026-12-28'), firstPass)

  const row = collectGamePtBrReview(input, []).review.find((entry) => entry.termId === 'soka')
  assert.equal(row.reason, 'evidencia-insuficiente')
  assert.equal(row.published.namePtBr, 'Soka')
})

test('o relatório separa candidatos, conflitos, ambiguidades, títulos e apelidos', () => {
  const catalog = {
    sources: [{ id: 'wiki', kind: 'wiki' }],
    terms: [
      term('turnip', 'item', 'Turnip'),
      term('snowdrop', 'item', 'Snowdrop'),
      term('radish', 'item', 'Radish'),
      term('banana', 'item', 'Banana'),
      term('milk', 'item', 'Milk'),
      term('nada', 'item', 'Nothing'),
      term('alice', 'npc', 'Alice'),
      term('example', 'npc', 'Example'),
      term('king-example', 'npc', 'King Example'),
      term('any-egg', 'ingredient-group', 'Any egg'),
    ],
  }
  const radish = { ns: 'DT_InventoryItems', key: 'item_radish_name', en: 'Radish', pt: 'Rabanete' }
  const captured = [
    ...entries.filter((entry) => entry.key !== 'item_milk_name'),
    { ns: 'DT_InventoryItems', key: 'item_snow_name', en: 'Snowdrop', pt: 'Galanto' },
    radish,
    { ...radish, pt: 'Nabo-redondo' },
    { ns: 'NPCName', key: 'Alice', en: 'Alice', pt: null },
    { ns: 'NPCName', key: 'Example', en: 'Example', pt: 'Example' },
    { ns: 'NPCName', key: 'KingExample', en: 'King Example', pt: 'Rei Exemplo' },
  ]
  assert.deepEqual(applyGamePtBr(catalog, captured, '2026-12-28').terms, catalog.terms, 'o conflito não impede a aplicação')
  const report = collectGamePtBrReview(catalog, captured)

  assert.deepEqual(report.candidates.map((row) => [row.termId, row.suggestion]), [
    ['turnip', { namePtBr: 'Nabo', ptBrStatus: 'confirmed' }],
    ['alice', { namePtBr: 'Alice', ptBrStatus: 'preserved-name' }],
  ])
  assert.deepEqual(Object.fromEntries(report.review.map((row) => [row.termId, row.reason])), {
    snowdrop: 'ambiguo',
    radish: 'conflito-de-captura',
    banana: 'campo-vazio',
    milk: 'outro-contexto',
    nada: 'sem-ocorrencia',
    example: 'apelido',
    'king-example': 'titulo',
    'any-egg': 'sem-ocorrencia',
  })
  assert.deepEqual(report.review.find((row) => row.termId === 'radish').occurrences.map((row) => row.pt), ['Rabanete', 'Nabo-redondo'])
  assert.equal(report.review.find((row) => row.termId === 'any-egg').reviewedPtBr, 'Qualquer Ovo')
  assert.deepEqual(report.captureConflicts.map(({ ns, key, versions }) => [ns, key, versions.length]), [
    ['DT_InventoryItems', 'item_radish_name', 2],
  ])
})

test('restorePublishedPtBr devolve a decisão só para a mesma identidade', () => {
  const published = sampleCatalog()
  const recreated = {
    ...published,
    terms: [term('ben', 'npc', 'Ben'), term('fruit', 'item-type', 'Fruits'), term('novo', 'npc', 'Novo'), term('milk', 'item', 'Milk')],
    fieldTraces: [],
  }
  const restored = restorePublishedPtBr(recreated, published)
  assert.deepEqual(restored.terms, [published.terms[5], recreated.terms[1], recreated.terms[2], published.terms[3]])
  assert.deepEqual(restored.fieldTraces, published.fieldTraces)
})

function makeProject(t, scripts) {
  const root = mkdtempSync(join(tmpdir(), 'coral-t45-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const dir of ['scripts', 'catalog', '.ingest/game-locres']) mkdirSync(join(root, dir), { recursive: true })
  for (const file of ['map-game-ptbr.mjs', 'validate-seed.mjs', 'wiki-item-type-utils.mjs', 'item-wiki-title-overrides.mjs', ...scripts]) {
    copyFileSync(join(here, file), join(root, 'scripts', file))
  }
  const path = (file) => join(root, file)
  return {
    path,
    write: (file, value) => writeFileSync(path(file), JSON.stringify(value)),
    read: (file) => JSON.parse(readFileSync(path(file), 'utf8')),
    run: (script, ...args) => spawnSync(process.execPath, [path(`scripts/${script}`), ...args], { encoding: 'utf8' }),
  }
}

test('o aplicador grava só na cópia, mantém versão e data e gera o relatório mesmo com conflito', (t) => {
  const project = makeProject(t, ['apply-game-ptbr.mjs'])
  const turnip = { ns: 'DT_InventoryItems', key: 'item_1_name', en: 'Turnip', pt: 'Nabo' }
  project.write('catalog/catalog.json', sampleCatalog())
  const catalog = sampleCatalog()
  catalog.terms.push(editorialUnlock)
  catalog.fieldTraces.push(editorialUnlockTrace)
  project.write('copia.json', catalog)
  project.write('.ingest/game-locres/entries.json', [turnip, { ...turnip, pt: 'Outro' }])
  const args = ['--catalog', project.path('copia.json'), '--captured-at', '2026-12-28']

  const first = project.run('apply-game-ptbr.mjs', ...args)
  assert.equal(first.status, 0, first.stderr)
  const firstPass = readFileSync(project.path('copia.json'), 'utf8')
  assert.deepEqual(JSON.parse(firstPass), catalog)
  assert.deepEqual(project.read('catalog/catalog.json'), sampleCatalog())
  const report = project.read('.ingest/game-ptbr-review.json')
  assert.equal(report.capturedAt, '2026-12-28')
  assert.equal(report.captureConflicts.length, 1)
  assert.equal(report.review.find((row) => row.termId === 'turnip').reason, 'conflito-de-captura')

  assert.equal(project.run('apply-game-ptbr.mjs', ...args).status, 0)
  assert.equal(readFileSync(project.path('copia.json'), 'utf8'), firstPass)
})

test('o aplicador recusa o catálogo publicado, o hard link e a data ausente ou inválida', (t) => {
  const project = makeProject(t, ['apply-game-ptbr.mjs'])
  project.write('catalog/catalog.json', sampleCatalog())
  project.write('copia.json', sampleCatalog())
  project.write('.ingest/game-locres/entries.json', [])
  linkSync(project.path('catalog/catalog.json'), project.path('link.json'))
  const date = ['--captured-at', '2026-12-28']
  for (const args of [
    date,
    ['--catalog', project.path('catalog/catalog.json'), ...date],
    ['--catalog', project.path('link.json'), ...date],
    ['--catalog', project.path('ausente.json'), ...date],
    ['--catalog', project.path('copia.json')],
    ['--catalog', project.path('copia.json'), '--captured-at', '2026-02-30'],
  ]) {
    assert.notEqual(project.run('apply-game-ptbr.mjs', ...args).status, 0, args.join(' '))
  }
  assert.deepEqual(project.read('catalog/catalog.json'), sampleCatalog())
  assert.equal(existsSync(project.path('.ingest/game-ptbr-review.json')), false)
})

const REINGESTIONS = {
  'ingest-consulta-crafting.mjs': {
    helpers: [],
    kept: term('old', 'item', 'Old', { namePtBr: 'Antigo', ptBrStatus: 'confirmed', sourceId: 'game-text-coral-island' }),
  },
  'ingest-item-types.mjs': {
    helpers: [],
    kept: term('fruit', 'item-type', 'Fruit', { namePtBr: 'Fruta', ptBrStatus: 'confirmed', ptBrSourceId: 'tela' }),
  },
  'ingest-npc-gifts.mjs': {
    helpers: ['wiki-npc-gift-utils.mjs', 'wiki-npc-gift-groups.mjs', 't52-gift-confirmations.mjs', 'gift-completeness-items.mjs'],
    kept: term('ben', 'npc', 'Ben', { namePtBr: 'Ben', ptBrStatus: 'preserved-name', ptBrSourceId: 'preservado', ptBrReference: 'decisão' }),
  },
  'ingest-criacao.mjs': {
    helpers: [],
    kept: term('recipe-old', 'recipe', 'Old', { namePtBr: 'Antigo', ptBrStatus: 'confirmed', sourceId: 'game-text-coral-island' }),
  },
}

for (const [script, { helpers, kept }] of Object.entries(REINGESTIONS)) {
  test(`${script} preserva nomes publicados e a tradução editorial do desbloqueio`, (t) => {
    const project = makeProject(t, [script, ...helpers])
    const trace = { entityKind: 'term', entityId: kept.id, fieldName: 'namePtBr', sourceId: kept.ptBrSourceId ?? kept.sourceId }
    const old = term('old', 'item', 'Old', { namePtBr: 'Antigo', ptBrStatus: 'confirmed', sourceId: 'game-text-coral-island' })
    const catalog = {
      ...sampleCatalog(),
      terms: [
        term('banana', 'item', 'Banana'),
        editorialUnlock,
        kept,
        ...(kept.id === old.id ? [] : [old]),
      ],
      items: [{ id: 'old', termId: 'old' }, { id: 'banana', termId: 'banana' }],
      npcs: [{ id: 'ben', termId: 'ben' }], giftPreferences: [], plantingFacts: [],
      icons: [], itemPrices: [], ingredientGroups: [], ingredientGroupMembers: [], recipeIngredients: [],
      recipes: [{ id: 'recipe-old', termId: 'recipe-old', kind: 'crafting', outputItemId: 'old', outputQuantity: 1 }],
      fieldTraces: [trace, editorialUnlockTrace],
    }
    project.write('catalog/catalog.json', catalog)
    project.write('.ingest/game-locres/entries.json', entries)
    project.write('.ingest/item-type-wiki.json', { entries: [{ itemId: 'banana', wikiTitle: 'Banana', officialTypes: ['Fruit'] }] })
    project.write('.ingest/wiki-pages.json', {
      capturedAt: '2026-12-29',
      pages: {
        'Module:Gifted item': { ns: 828, wikitext: "local order = {'love', 'like', 'neutral', 'dislike', 'hate'}" },
        'Module:Gifted item/data': { ns: 828, wikitext: "return {'Ben'}" },
        Banana: { ns: 0, revid: 1, categories: [], wikitext: '{{Gifted item|love=Ben}}' },
      },
    })
    project.write('.ingest/fandom-gift-categories.json', {})
    project.write('.ingest/crafting-wiki.json', {
      recipes: [{ name: 'Old', ingredientText: 'Banana × 1', ingredients: ['Banana'], source: 'Farming level 1' }],
    })
    project.write('.ingest/t17-wiki-scrape.json', [])
    project.write('.ingest/t17-scrape-names.json', ['Old'])

    for (const pass of ['primeira', 'segunda']) {
      const result = project.run(script)
      assert.equal(result.status, 0, result.stderr)
      const output = project.read('catalog/catalog.json')
      assert.deepEqual(output.terms.find((entry) => entry.id === kept.id), kept, pass)
      assert.deepEqual(output.terms.find((entry) => entry.id === editorialUnlock.id), editorialUnlock, pass)
      assert.deepEqual(output.sources.find((source) => source.id === editorialUnlock.ptBrSourceId),
        catalog.sources.find((source) => source.id === editorialUnlock.ptBrSourceId), pass)
      const ptBrTraces = (id) => output.fieldTraces.filter((entry) => entry.entityId === id && entry.fieldName === 'namePtBr')
      assert.deepEqual(ptBrTraces(kept.id), [trace], pass)
      assert.deepEqual(ptBrTraces(editorialUnlock.id), [editorialUnlockTrace], pass)
    }
  })
}

test('ingest-criacao.mjs mantém a tradução editorial e o vínculo enquanto o original for o mesmo', (t) => {
  const project = makeProject(t, ['ingest-criacao.mjs'])
  const unlock = editorialUnlock
  const recipe = (id) => ({
    id: `recipe-${id}`, termId: `recipe-${id}`, kind: 'crafting', outputItemId: id, outputQuantity: 1,
    unlockKind: 'lab', unlockText: 'Lings Lab', unlockTermId: unlock.id,
  })
  project.write('catalog/catalog.json', {
    ...sampleCatalog(),
    terms: [term('same', 'item', 'Same'), term('changed', 'item', 'Changed'), term('banana', 'item', 'Banana'), unlock],
    items: ['same', 'changed', 'banana'].map((id) => ({ id, termId: id })),
    icons: [], itemPrices: [], ingredientGroups: [], ingredientGroupMembers: [], recipeIngredients: [],
    recipes: [recipe('same'), recipe('changed')],
    fieldTraces: [editorialUnlockTrace],
  })
  project.write('.ingest/game-locres/entries.json', [])
  project.write('.ingest/crafting-wiki.json', {
    recipes: [['Same', 'Lings Lab'], ['Changed', 'Farming level 1']].map(([name, source]) => ({
      name, ingredientText: 'Banana × 1', ingredients: ['Banana'], source,
    })),
  })

  for (const pass of ['primeira', 'segunda']) {
    const result = project.run('ingest-criacao.mjs')
    assert.equal(result.status, 0, result.stderr)
    const output = project.read('catalog/catalog.json')
    assert.deepEqual(output.terms.find((entry) => entry.id === unlock.id), unlock, pass)
    assert.deepEqual(output.sources.find((source) => source.id === unlock.ptBrSourceId), sampleCatalog().sources[3], pass)
    assert.deepEqual(output.fieldTraces.filter((trace) => trace.entityId === unlock.id && trace.fieldName === 'namePtBr'), [editorialUnlockTrace], pass)
    assert.deepEqual(output.recipes.map((entry) => [entry.id, entry.unlockText, entry.unlockTermId]), [
      ['recipe-same', 'Lings Lab', unlock.id],
      ['recipe-changed', 'Farming level 1', undefined],
    ], pass)
  }
})

test('ingest-processamento.mjs não cria receita de grupo e mantém nomes e manifesto publicados', (t) => {
  const project = makeProject(t, ['ingest-processamento.mjs'])
  const screenName = (id, kind, nameEn, namePtBr) =>
    term(id, kind, nameEn, { namePtBr, ptBrStatus: 'confirmed', ptBrSourceId: 'tela' })
  const kept = screenName('recipe-silver-bar-slime-of-transmutation-bronze-bar', 'recipe', 'Silver bar', 'Barra de prata')
  const edited = term('recipe-silver-ore-slime-of-transmutation-bronze-ore', 'recipe', 'Silver ore', {
    namePtBr: 'Minério de prata', ptBrStatus: 'editorial-approved', ptBrSourceId: 'editorial', ptBrReference: 'decisão',
  })
  const catalog = {
    ...sampleCatalog(),
    terms: [
      screenName('amber', 'item', 'Amber', 'Âmbar'),
      screenName('bronze-bar', 'item', 'Bronze bar', 'Barra de bronze'),
      screenName('bronze-kelp', 'item', 'Bronze kelp', 'Alga de bronze'),
      screenName('bronze-kelp-essence', 'item', 'Bronze kelp essence', 'Essência de alga de bronze'),
      term('coal', 'item', 'Coal', { namePtBr: 'Carvão', ptBrStatus: 'confirmed', sourceId: 'game-text-coral-island' }),
      screenName('any-gem', 'ingredient-group', 'Any gem', 'Qualquer gema'),
      screenName('any-bar', 'ingredient-group', 'Any bar', 'Qualquer barra'),
      screenName('any-kelp-essence', 'ingredient-group', 'Any kelp essence', 'Qualquer essência de alga'),
      term('any-kelp', 'ingredient-group', 'Any kelp'),
      kept,
      edited,
      editorialUnlock,
    ],
    items: ['amber', 'bronze-bar', 'bronze-kelp', 'bronze-kelp-essence'].map((id) => ({ id, termId: id })),
    ingredientGroups: ['any-gem', 'any-bar', 'any-kelp', 'any-kelp-essence'].map((id) => ({ id, termId: id })),
    recipes: [
      { id: kept.id, termId: kept.id, kind: 'processing', outputItemId: 'silver-bar', outputQuantity: 1 },
      { id: edited.id, termId: edited.id, kind: 'processing', outputItemId: 'silver-ore', outputQuantity: 1 },
    ],
    ingredientGroupMembers: [], recipeIngredients: [], icons: [], plantingFacts: [], artisanUses: [],
    fieldTraces: [
      { entityKind: 'term', entityId: 'recipe-bronze-bar-furnace-bronze-ore', fieldName: 'namePtBr', sourceId: 'game-text-coral-island' },
      { entityKind: 'term', entityId: edited.id, fieldName: 'namePtBr', sourceId: 'editorial' },
      editorialUnlockTrace,
    ],
  }
  project.write('catalog/catalog.json', catalog)
  project.write('.ingest/game-locres/entries.json', [])
  project.write('.ingest/artisan.json', { rows: [] })
  project.write('.ingest/t19-artisan-times.json', {})
  project.write('.ingest/t19-dehydrator.json', [])

  for (const pass of ['primeira', 'segunda']) {
    const result = project.run('ingest-processamento.mjs')
    assert.equal(result.status, 0, result.stderr)
    const output = project.read('catalog/catalog.json')
    const byId = new Map(output.terms.map((entry) => [entry.id, entry]))
    assert.equal(output.recipes.some((recipe) => recipe.outputGroupId || recipe.machineId === 'slime-of-replication'), false, pass)
    assert.ok(output.ingredientGroupMembers.some(({ groupId, itemId }) => groupId === 'any-gem' && itemId === 'amber'), pass)
    assert.deepEqual(output.manifest, catalog.manifest, pass)
    const essence = byId.get('recipe-bronze-kelp-essence-extractor-bronze-kelp')
    assert.deepEqual([essence.namePtBr, essence.ptBrStatus, essence.ptBrSourceId], ['Essência de alga de bronze', 'confirmed', 'tela'], pass)
    assert.equal(byId.get('recipe-gold-kelp-slime-of-transmutation-silver-kelp').ptBrStatus, 'unconfirmed', pass)
    const bar = byId.get('recipe-bronze-bar-furnace-bronze-ore')
    assert.deepEqual([bar.namePtBr, bar.ptBrSourceId], ['Barra de bronze', 'tela'], pass)
    for (const before of catalog.terms) {
      assert.deepEqual(byId.get(before.id), before, `${pass}: ${before.id}`)
    }
    const nameSources = (id) => output.fieldTraces
      .filter((trace) => trace.entityKind === 'term' && trace.entityId === id && trace.fieldName === 'namePtBr')
      .map((trace) => trace.sourceId)
    assert.deepEqual(nameSources('recipe-bronze-bar-furnace-bronze-ore'), ['tela'], pass)
    assert.deepEqual(nameSources(essence.id), ['tela'], pass)
    assert.deepEqual(nameSources(edited.id), ['editorial'], pass)
    assert.deepEqual(nameSources(editorialUnlock.id), ['editorial'], pass)
    assert.deepEqual(output.sources.find((source) => source.id === 'editorial'), catalog.sources[3], pass)
    assert.deepEqual(nameSources('recipe-coal-kiln-wood'), ['game-text-coral-island'], pass)
    assert.deepEqual(nameSources('recipe-gold-kelp-slime-of-transmutation-silver-kelp'), [], pass)
  }
})
