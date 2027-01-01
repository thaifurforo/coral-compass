import assert from 'node:assert/strict'
import fs, { copyFileSync, cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import test from 'node:test'
import { loadCatalog, validateSeed } from './validate-seed.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const catalogRoot = join(here, '..', 'catalog')
const catalogPath = join(catalogRoot, 'catalog.json')

test('aceita o seed com gerais, neutros, bloqueios e grupos exclusivos', () => {
  assert.deepEqual(validateSeed(loadCatalog(catalogPath), catalogRoot), [])
})

test('valida as chaves das variantes de presente e os vínculos dos grupos', () => {
  const original = loadCatalog(catalogPath)
  const scoped = { itemId: 'banana', grade: 'neutral', sourceId: 'wiki-banana', excludedNpcIds: ['gort'] }
  const fact = { npcId: 'ben', itemId: 'banana', grade: 'love', sourceId: 'wiki-banana', kind: 'own' }
  const block = { npcId: 'gort', itemId: 'banana', reason: 'Conflito confirmado' }
  const seed = { ...original, giftUniversalPreferences: [scoped], giftPreferences: [fact, block] }
  assert.deepEqual(validateSeed(seed, catalogRoot), [])
  for (const wrong of [
    { giftUniversalPreferences: [{ ...scoped, excludedNPCIds: ['gort'] }] },
    { giftUniversalPreferences: [{ ...scoped, npcIds: ['ben'] }] },
    { giftPreferences: [{ ...fact, reason: 'Incompatível' }] },
    { giftPreferences: [{ ...fact, kind: undefined }] },
    { giftPreferences: [{ ...block, grade: null }] },
    { giftPreferences: [{ ...block, sourceId: 'wiki-banana' }] },
    { giftPreferences: [{ ...block, kind: 'own' }] },
  ]) {
    assert.notEqual(validateSeed({ ...seed, ...wrong }, catalogRoot).length, 0)
  }
  const { kind, ...legacyFact } = fact
  assert.equal(kind, 'own')
  const legacy = { ...seed, manifest: { ...seed.manifest, catalogVersion: 'mvp-0.8.8' },
    giftUniversalPreferences: undefined, giftPreferences: [legacyFact] }
  assert.notEqual(validateSeed(legacy, catalogRoot).length, 0)
  assert.deepEqual(validateSeed(legacy, catalogRoot, { expectedVersion: 'mvp-0.8.8' }), [])
  for (const groupId of ['gift-jam', 'any-fish']) {
    const member = seed.ingredientGroupMembers.find((row) => row.groupId === groupId)
    for (const row of [member, { groupId, itemId: 'fora-do-catalogo' }]) {
      assert.match(validateSeed({ ...seed, ingredientGroupMembers: [...seed.ingredientGroupMembers, row] }, catalogRoot).join('\n'), /Membro de grupo/)
    }
  }
})

test('recusa geral sobreposta ou com exclusão desconhecida e receita com grupo de presentes', () => {
  const catalog = loadCatalog(catalogPath)
  const original = catalog.giftUniversalPreferences[0]
  catalog.giftUniversalPreferences.push({ ...original }, { ...original, npcIds: undefined, excludedNpcIds: ['fantasma'] })
  catalog.recipeIngredients[0].groupId = 'gift-jam'
  const errors = validateSeed(catalog, catalogRoot)
  assert.match(errors.join('\n'), /Geral sobreposta/)
  assert.match(errors.join('\n'), /Escopo de presente geral inválido/)
  assert.match(errors.join('\n'), /Grupo só de presentes/)
})

test('recusa item vendável sem preço e item de venda proibida com preço', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.items.find((item) => item.id === 'turnip').sellable = false
  catalog.items.find((item) => item.id === 'keg').sellable = true
  const errors = validateSeed(catalog, catalogRoot)
  assert.ok(errors.includes('Item vendável sem preço informado: keg.'))
  assert.ok(errors.includes('Item com preço informado precisa ser vendável: turnip.'))
})

test('recusa nome pt-BR repetido entre itens', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.terms.find((term) => term.id === 'turnip').namePtBr = 'Lírio'
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => /Lírio.+lily.+turnip|Lírio.+turnip.+lily/.test(error)))
})

test('recusa nomes pt-BR equivalentes em NFC, sem espaços externos e sem diferença de caixa', () => {
  const catalog = loadCatalog(catalogPath)
  const term = catalog.terms.find(({ id }) => id === 'turnip')
  const name = `  ${'LÍRIO'.normalize('NFD')}  `
  term.namePtBr = name
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => /Nome pt-BR de item repetido:.*(?:lily.+turnip|turnip.+lily)/.test(error)))
  assert.equal(term.namePtBr, name)
})

test('recusa ícone de item cuja fonte é a página de um NPC', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.sources = catalog.sources.filter((source) => source.id !== 'wiki-lily')
  catalog.sources.push({ id: 'wiki-lily', kind: 'wiki', url: 'https://coralisland.wiki/wiki/Lily' })
  catalog.icons.find((icon) => icon.termId === 'lily').sourceId = 'wiki-lily'
  assert.ok(validateSeed(catalog, catalogRoot).includes('O ícone do item lily não pode vir da página de um NPC.'))
})

test('distingue páginas de NPC, ficha da flor e domínio que imita o caminho da wiki', () => {
  const catalog = loadCatalog(catalogPath)
  const icon = catalog.icons.find(({ termId }) => termId === 'lily')
  const source = { id: 'wiki-teste-t61', kind: 'wiki' }
  catalog.sources.push(source)
  icon.sourceId = source.id
  for (const [url, expected] of [
    ['https://coralisland.wiki/wiki/Lily?oldid=123#Gifts', 'O ícone do item lily não pode vir da página de um NPC.'],
    ['https://coralisland.wiki/wiki/lily', 'O ícone do item lily não pode vir da página de um NPC.'],
    ['https://coralisland.wiki/wiki/lily_(flower)', null],
    ['https://coralisland.wiki/wiki/King%20Krakatoa', 'O ícone do item lily não pode vir da página de um NPC.'],
    ['https://coralisland.wiki/wiki/Lily_%28flower%29?oldid=123', null],
    ['https://example.test/coralisland.wiki/wiki/Lily', 'A fonte wiki do ícone do item lily precisa apontar para coralisland.wiki.'],
  ]) {
    source.url = url
    assert.deepEqual(validateSeed(catalog, catalogRoot), expected ? [expected] : [], url)
  }
})

test('o semente publicado tem versão, termos obrigatórios, fonte e arquivo de ícone', () => {
  const catalog = loadCatalog(catalogPath)
  const errors = validateSeed(catalog, catalogRoot)
  assert.deepEqual(errors, [])
})

test('os fatos do catálogo apontam para as fontes admitidas para cada campo', () => {
  const catalog = loadCatalog(catalogPath)
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const traces = catalog.fieldTraces.filter((trace) => trace.fieldName !== 'namePtBr')
  const gameGiftTraces = traces.filter(({ fieldName, sourceId }) => fieldName === 'giftPreference' && sourceId === 'gift-jogo-t52')
  assert.ok(gameGiftTraces.length > 0)
  assert.equal(sources.get('gift-jogo-t52')?.kind, 'game-gift')
  const wikiIds = [
    ...catalog.terms.filter((term) => term.ptBrStatus === 'unconfirmed').map((term) => term.sourceId),
    ...catalog.itemPrices.map((price) => price.sourceId),
    ...catalog.plantingFacts.map((fact) => fact.sourceId),
    ...traces.filter((trace) => !gameGiftTraces.includes(trace)).map((trace) => trace.sourceId),
  ]
  for (const sourceId of wikiIds) {
    const source = sources.get(sourceId)
    assert.equal(Boolean(source), true, `fonte ausente: ${sourceId}`)
    assert.equal(
      source.url.startsWith('https://coralisland.wiki/') ||
        source.url.startsWith('https://coralisland.fandom.com/'),
      true,
      `fonte ${sourceId} precisa vir de coralisland.wiki ou da conferência Fandom`,
    )
  }
  for (const icon of catalog.icons.filter((entry) => entry.iconStatus === 'informed')) {
    const source = sources.get(icon.sourceId)
    assert.equal(Boolean(source), true, `fonte ausente: ${icon.sourceId}`)
    if (source.kind === 'game-icon' || source.kind === 'manual-icon') {
      assert.equal(source.url, undefined, `fonte ${source.id} de ${source.kind} não pode ter URL`)
      continue
    }
    assert.equal(source.kind, 'wiki', `fonte ${source.id} precisa ser wiki, game-icon ou manual-icon`)
    assert.equal(
      source.url.startsWith('https://coralisland.wiki/') ||
        source.url.startsWith('https://coralisland.fandom.com/'),
      true,
      `fonte ${source.id} precisa vir de coralisland.wiki ou da conferência Fandom`,
    )
  }
})

test('o catálogo publica itens de consulta e crafting com fonte, ícone e texto do jogo', () => {
  const catalog = loadCatalog(catalogPath)
  const items = new Set(catalog.items.map((item) => item.id))
  const terms = new Map(catalog.terms.map((term) => [term.id, term]))
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const required = [
    'bronze-ore',
    'coal',
    'scrap',
    'trash',
    'hardwood',
    'hay',
    'glass',
    'battery',
    'furnace',
    'kiln',
    'dehydrator',
    'sprinkler-i',
    'bee-house',
    'aging-barrel',
  ]

  assert.equal(catalog.manifest.catalogVersion, 'mvp-0.9.0')
  assert.equal(catalog.items.length, 1164)
  for (const id of required) {
    assert.equal(items.has(id), true, id)
    const term = terms.get(id)
    assert.equal(Boolean(term), true, id)
    assert.equal(term.ptBrStatus === 'confirmed' || term.ptBrStatus === 'game-shows-english', true, id)
    assert.equal(sources.get(term.sourceId)?.kind, 'game-text', id)
  }

  assert.equal(terms.get('bronze-ore')?.namePtBr, 'Minério de bronze')
  assert.equal(terms.get('furnace')?.namePtBr, 'Fornalha')
  assert.equal(terms.get('dehydrator')?.namePtBr, 'Desidratador')
  assert.equal(terms.get('sprinkler-i')?.namePtBr, 'Aspersor I')
  assert.equal(terms.get('kiln')?.namePtBr, 'Forno')
  assert.equal(terms.get('oven')?.namePtBr, 'Forno')
  assert.equal(terms.get('farming')?.namePtBr, 'Agricultura')
  assert.equal(items.has('cockle'), true)
  assert.equal(terms.get('cockle')?.namePtBr, 'Berbigão')
  assert.equal(terms.get('cockle')?.ptBrStatus, 'confirmed')
  assert.equal(terms.get('ground-beetle')?.namePtBr, 'Carabídeo')
  assert.equal(terms.get('ground-beetle')?.ptBrStatus, 'confirmed')
  assert.equal(catalog.items.length < 2000, true)
})

test('o catálogo publica receitas do menu Criação com rendimento, fonte e desbloqueio', () => {
  const catalog = loadCatalog(catalogPath)
  const recipes = catalog.recipes.filter((recipe) => recipe.kind === 'crafting')
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]))

  assert.equal(recipes.length, 108)
  for (const recipe of recipes) {
    assert.equal(Number.isInteger(recipe.outputQuantity) && recipe.outputQuantity > 0, true, recipe.id)
    assert.equal(typeof recipe.unlockKind, 'string', recipe.id)
    assert.equal(typeof recipe.unlockText === 'string' && recipe.unlockText.trim() !== '', true, recipe.id)
    const traces = catalog.fieldTraces.filter(
      (trace) => trace.entityId === recipe.id && (trace.fieldName === 'ingredients' || trace.fieldName === 'unlock'),
    )
    assert.equal(traces.length > 0, true, recipe.id)
    for (const trace of traces) {
      assert.equal(sources.get(trace.sourceId)?.url?.startsWith('https://coralisland.wiki/'), true, recipe.id)
    }
  }

  assert.equal(byId.get('recipe-makeshift-fence')?.unlockKind, 'initially')
  assert.equal(byId.get('recipe-bee-house')?.unlockMasteryId, 'catching')
  assert.equal(byId.get('recipe-bee-house')?.unlockLevel, 3)
  assert.equal(byId.get('recipe-auto-fertilizer')?.unlockKind, 'lab')
  assert.equal(byId.get('recipe-lumina-sprinkler-i')?.unlockKind, 'ocean-farm')
  assert.equal(byId.get('recipe-small-fish-bait')?.outputQuantity, 2)
  assert.equal(byId.get('recipe-aging-barrel')?.unlockLevel, 10)
  assert.equal(recipes.some((recipe) => recipe.outputItemId === 'yogurt-machine'), false)
})

test('o catálogo publica receitas de processamento com máquina, rendimento e fonte', () => {
  const catalog = loadCatalog(catalogPath)
  const recipes = catalog.recipes.filter((recipe) => recipe.kind === 'processing')
  const machines = new Set((catalog.machines ?? []).map((machine) => machine.id))
  const byId = new Map(recipes.map((recipe) => [recipe.id, recipe]))

  assert.equal(recipes.length, 302)
  assert.equal(catalog.artisanUses.length, 649)
  for (const recipe of recipes) {
    assert.equal(Number.isInteger(recipe.outputQuantity) && recipe.outputQuantity > 0, true, recipe.id)
    assert.equal(typeof recipe.machineId === 'string' && machines.has(recipe.machineId), true, recipe.id)
    assert.equal(recipe.utensilId, null, recipe.id)
  }

  const furnace = byId.get('recipe-bronze-bar-furnace-bronze-ore')
  assert.equal(furnace?.machineId, 'furnace')
  assert.equal(furnace?.outputQuantity, 1)
  assert.equal(furnace?.processingTime, '1h')

  const mason = recipes.find(
    (recipe) => recipe.machineId === 'mason-jar' && recipe.outputItemId === 'pickled-turnip',
  )
  assert.equal(Boolean(mason), true)
  assert.equal(mason?.outputQuantity, 1)

  const dehydrator = byId.get('recipe-arame-chips-dehydrator-arame')
  assert.equal(dehydrator?.machineId, 'dehydrator')
  assert.equal(dehydrator?.processingTime, '10h')

  const hay = byId.get('recipe-hay-dehydrator-fiber')
  assert.equal(hay?.outputItemId, 'hay')
  assert.equal(hay?.processingTime, '2h')

  assert.equal(recipes.some((recipe) => recipe.machineId === 'slime-of-replication'), false)
  assert.equal(catalog.artisanUses.some((use) => use.machineTermId === 'slime-of-replication'), false)
  assert.equal(catalog.machines.some(({ id }) => id === 'slime-of-replication'), true)
  assert.equal(catalog.recipes.some(({ id, kind }) => id === 'recipe-slime-of-replication' && kind === 'crafting'), true)
  assert.equal(
    catalog.artisanUses.some((use) => use.itemId === 'bronze-ore'
      && use.machineTermId === 'furnace' && use.productItemId === 'bronze-bar'),
    true,
  )
  assert.equal(recipes.some((recipe) => recipe.machineId === 'yogurt-machine'), false)
  assert.equal(recipes.some((recipe) => recipe.machineId === 'seed-maker'), false)
})

test('o catálogo publica tipos de item com fonte e preserva grupos de ingrediente do semente', () => {
  const catalog = loadCatalog(catalogPath)
  const itemTypes = new Map((catalog.itemTypes ?? []).map((entry) => [entry.id, entry]))
  const members = catalog.itemTypeMembers ?? []

  assert.equal(itemTypes.has('vegetable'), true)
  assert.deepEqual(
    members.filter((member) => member.itemId === 'turnip').map((member) => member.typeId),
    ['vegetable'],
  )
  assert.deepEqual(
    members.filter((member) => member.itemId === 'fish-soup').map((member) => member.typeId),
    ['consumable'],
  )
  assert.equal(members.some((member) => member.itemId === 'explosive-i'), false)
  assert.deepEqual(
    members.filter((member) => member.itemId === 'sake').map((member) => member.typeId),
    ['artisan-product'],
  )
  assert.deepEqual(
    members.filter((member) => member.itemId === 'shrimp').map((member) => member.typeId),
    ['fish'],
  )
  assert.deepEqual(
    members.filter((member) => member.itemId === 'hay').map((member) => member.typeId),
    ['ranch'],
  )
  assert.deepEqual(
    members.filter((member) => member.itemId === 'lily').map((member) => member.typeId),
    ['flower'],
  )
  const hayDivergence = (catalog.wikiDivergences ?? []).find(
    (entry) => entry.itemId === 'hay' && entry.fieldName === 'itemType',
  )
  assert.equal(Boolean(hayDivergence), true)

  for (const member of members) {
    const traces = catalog.fieldTraces.filter(
      (trace) => trace.entityId === member.itemId && trace.fieldName === 'itemType',
    )
    assert.equal(traces.length > 0, true, member.itemId)
    const source = catalog.sources.find((entry) => entry.id === traces[0].sourceId)
    assert.equal(source?.url?.startsWith('https://coralisland.wiki/'), true, member.itemId)
  }

  const recipeGroupIds = new Set(catalog.ingredientGroups.filter((group) => !group.giftOnly).map(({ id }) => id))
  for (const id of ['turnip', 'banana', 'shrimp']) {
    assert.deepEqual(
      catalog.ingredientGroupMembers
        .filter((member) => member.itemId === id && recipeGroupIds.has(member.groupId))
        .map((member) => member.groupId)
        .sort(),
      id === 'turnip'
        ? ['any-organic', 'any-vegetable']
        : id === 'banana'
          ? ['any-fruit', 'any-organic']
          : ['any-fish', 'any-organic'],
    )
  }
})

test('o semente confirma Turnip, utensílios e Fish soup pelo texto do jogo', () => {
  const catalog = loadCatalog(catalogPath)
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const terms = new Map(catalog.terms.map((term) => [term.id, term]))
  const expected = {
    turnip: 'Nabo',
    'fish-soup': 'Sopa de peixe',
    'recipe-fish-soup': 'Sopa de peixe',
    pot: 'Panela',
    'seasoning-set': 'Conjunto de Temperos',
    'chef-knife': 'Faca de Chef',
    'ceramic-bowl': 'Tigela de Cerâmica',
    grill: 'Grelha',
    blender: 'Liquidificador',
    skillet: 'Frigideira de ferro',
    oven: 'Forno',
    'frying-pan': 'Frigideira',
  }

  for (const [id, namePtBr] of Object.entries(expected)) {
    const term = terms.get(id)
    assert.equal(term?.namePtBr, namePtBr, id)
    assert.equal(term?.ptBrStatus, 'confirmed', id)
    assert.equal(sources.get(term.sourceId)?.kind, 'game-text', id)
  }

  const banana = terms.get('banana')
  assert.equal(banana?.ptBrStatus, 'game-shows-english')
  assert.equal(sources.get(banana.sourceId)?.kind, 'game-text')

  const reviewed = {
    'any-egg': 'Qualquer Ovo',
    seaweed: 'Alga marinha',
    'ocean-scavengables': 'Espólios do Oceano',
  }
  for (const [id, namePtBr] of Object.entries(reviewed)) {
    const term = terms.get(id)
    assert.equal(term?.namePtBr, namePtBr, id)
    assert.equal(term?.ptBrStatus, 'confirmed', id)
    assert.equal(sources.get(term.sourceId)?.kind, 'game-text', id)
  }
  const chard = terms.get('recipe-sauteed-chard')
  assert.equal(chard?.namePtBr, 'Acelga salteada')
  assert.equal(chard?.ptBrStatus, 'editorial-approved')
  assert.equal(sources.get(chard?.sourceId)?.kind, 'game-text')
  assert.equal(sources.get(chard?.ptBrSourceId)?.kind, 'editorial')
})

test('grupo pode ser ingrediente, mas não resultado nem nome de receita', () => {
  const catalog = loadCatalog(catalogPath)
  const sushi = catalog.recipes.find(({ id }) => id === 'recipe-sushi')
  assert.ok(catalog.recipeIngredients.some(({ recipeId, groupId }) => recipeId === sushi.id && groupId === 'any-fish'))
  assert.deepEqual(validateSeed(catalog, catalogRoot), [])

  sushi.outputGroupId = 'any-fish'
  assert.deepEqual(validateSeed(catalog, catalogRoot), [
    'A receita recipe-sushi não pode produzir um grupo de ingrediente.',
  ])

  delete sushi.outputGroupId
  const term = catalog.terms.find(({ id }) => id === sushi.termId)
  const group = catalog.terms.find(({ id }) => id === 'any-fish')
  term.ptBrStatus = 'confirmed'
  term.nameEn = group.nameEn.toUpperCase()
  assert.deepEqual(validateSeed(catalog, catalogRoot), [
    'A receita recipe-sushi não pode usar o nome de um grupo de ingrediente.',
  ])
  term.nameEn = 'Sushi'
  term.namePtBr = group.namePtBr.toLowerCase()
  assert.deepEqual(validateSeed(catalog, catalogRoot), [
    'A receita recipe-sushi não pode usar o nome de um grupo de ingrediente.',
  ])
})

test('receita com o nome do próprio produto passa mesmo se um grupo tiver o mesmo nome', () => {
  for (const field of ['nameEn', 'namePtBr']) {
    const catalog = loadCatalog(catalogPath)
    const terms = new Map(catalog.terms.map((term) => [term.id, term]))
    const sushi = catalog.recipes.find(({ id }) => id === 'recipe-sushi')
    const product = catalog.items.find(({ id }) => id === sushi.outputItemId)
    terms.get('any-fish')[field] = terms.get(product.termId)[field]
    assert.equal(terms.get(sushi.termId)[field], terms.get('any-fish')[field])
    assert.deepEqual(validateSeed(catalog, catalogRoot).filter((error) => error.includes('recipe-sushi')), [], field)
  }
})

test('os nomes conferidos na tela têm o texto, a fonte e os totais por categoria da conferência', () => {
  const catalog = loadCatalog(catalogPath)
  const source = catalog.sources.find((entry) => entry.id === 'game-screen-1-4-1252-2026-12-28')
  assert.equal(source?.kind, 'game-text')
  assert.equal(source.name.includes('1.4-1252'), true)
  const checked = catalog.terms.filter((term) => term.ptBrSourceId === source.id)

  const english = checked.filter((term) => term.ptBrStatus === 'game-shows-english')
  const totals = {}
  for (const { kind } of english) totals[kind] = (totals[kind] ?? 0) + 1
  assert.deepEqual(totals, { item: 38, recipe: 28, 'town-rank': 5, quality: 1 })
  assert.equal(catalog.terms.filter((term) => term.ptBrStatus === 'game-shows-english').length, english.length)

  const translated = checked.filter((term) => term.ptBrStatus !== 'game-shows-english')
  assert.equal(translated.every((term) => term.ptBrStatus === 'confirmed'), true)
  assert.deepEqual(Object.fromEntries(translated.map((term) => [term.id, term.namePtBr])), {
    'any-gem': 'Qualquer gema',
    'any-bar': 'Qualquer barra',
    'any-kelp': 'Qualquer alga',
    'any-kelp-essence': 'Qualquer essência de alga',
    'artisan-equipment': 'Equipamento artesanal',
    'artisan-product': 'Produto artesanal',
    'animal-product': 'Produto de Origem Animal',
    'resource-processing': 'Equipamento de recursos',
    consumable: 'Consumível',
    fish: 'Peixe',
    flower: 'Flor',
    fruit: 'Fruta',
    grain: 'Grão',
    herb: 'Erva',
    ranch: 'Rancho',
    resource: 'Recurso',
    scavengeable: 'Coletável',
    vegetable: 'Vegetal',
    'gift-grade-love': 'Adora',
    'gift-grade-like': 'Gosta',
    'gift-grade-dislike': 'Não gosta',
    'gift-grade-hate': 'Odeia',
    chieftain: 'Chefe',
    'king-krakatoa': 'Rei Krakatoa',
    'princess-miranjani': 'Princesa Miranjani',
    'queen-nanda-devi': 'Rainha Nanda Devi',
  })

  const pending = catalog.terms.filter((term) => term.ptBrStatus === 'unconfirmed')
  const newItemTerms = catalog.terms.filter((term) => term.sourceId?.startsWith('wiki-presente-'))
  assert.equal(newItemTerms.length, 69)
  assert.deepEqual(pending, newItemTerms)
  assert.equal(pending.every((term) => term.kind === 'item' && term.namePtBr === null), true)
})

test('os 7 desbloqueios compartilhados têm aprovação editorial, preservam a fonte original e cobrem 22 receitas', () => {
  const catalog = loadCatalog(catalogPath)
  const unlocks = catalog.terms.filter((term) => term.kind === 'unlock')
  const linked = catalog.recipes.filter((recipe) => recipe.unlockTermId)
  assert.equal(unlocks.length, 7)
  assert.equal(linked.length, 22)
  assert.deepEqual(
    new Set(linked.map((recipe) => recipe.id)),
    new Set(catalog.recipes.filter((recipe) => recipe.kind === 'crafting' && recipe.unlockKind !== 'mastery').map((recipe) => recipe.id)),
  )
  for (const term of unlocks) {
    assert.equal(term.ptBrStatus, 'editorial-approved', term.id)
    assert.equal(term.sourceId, 'wiki-crafting', term.id)
    assert.equal(catalog.sources.find((source) => source.id === term.ptBrSourceId)?.kind, 'editorial', term.id)
    assert.match(term.ptBrReference, /mantenedora.*28\/12\/2026/)
    assert.equal(linked.some((recipe) => recipe.unlockTermId === term.id), true, term.id)
  }
})

test('falha quando o termo do desbloqueio não existe, é de outro tipo, diverge do original ou está em Domínio', () => {
  for (const [recipeId, change] of [
    ['recipe-furnace', { unlockTermId: 'unlock-inexistente' }],
    ['recipe-furnace', { unlockTermId: 'turnip' }],
    ['recipe-furnace', { unlockText: 'Outro texto' }],
    ['recipe-bee-house', { unlockTermId: 'unlock-lings-lab', unlockText: 'Lings Lab' }],
  ]) {
    const catalog = loadCatalog(catalogPath)
    Object.assign(catalog.recipes.find((recipe) => recipe.id === recipeId), change)
    const errors = validateSeed(catalog, catalogRoot)
    assert.equal(errors.length, 1, JSON.stringify(change))
    assert.match(errors[0], new RegExp(`desbloqueio de ${recipeId}`))
  }
})

test('nome com fonte específica em pt-BR tem um só rastro, com a fonte efetiva', () => {
  const catalog = loadCatalog(catalogPath)
  const traces = Map.groupBy(
    catalog.fieldTraces.filter((trace) => trace.entityKind === 'term' && trace.fieldName === 'namePtBr'),
    (trace) => trace.entityId,
  )
  const terms = catalog.terms.filter((term) => term.ptBrSourceId)
  assert.equal(terms.length > 0, true)
  for (const term of terms) {
    assert.deepEqual(traces.get(term.id)?.map((trace) => trace.sourceId), [term.ptBrSourceId], term.id)
  }
})

test('falha quando o manifesto não tem versão', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.manifest.catalogVersion = ''
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('catalogVersion')), true)
})

test('falha quando um termo publicado não tem fonte', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.terms[0].sourceId = ''
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('precisa de fonte')), true)
})

test('falha quando um ícone informado não tem arquivo', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.icons[0].assetPath = 'icons/arquivo-ausente.webp'
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('arquivo local')), true)
})

test('falha quando a receita fica sem o ícone do item que produz', () => {
  const catalog = loadCatalog(catalogPath)
  const icon = catalog.icons.find((entry) => entry.termId === 'recipe-glue-trap')
  icon.iconStatus = 'missing'
  delete icon.assetPath
  const errors = validateSeed(catalog, catalogRoot)
  assert.deepEqual(errors, ['A receita recipe-glue-trap precisa do mesmo ícone do item que produz.'])
})

test('exige registro de ícone da receita quando o produto está sem ícone', () => {
  const catalog = loadCatalog(catalogPath)
  const recipe = catalog.recipes.find(({ outputGroupId }) => !outputGroupId)
  const product = catalog.items.find(({ id }) => id === recipe.outputItemId)
  const productIcon = catalog.icons.find(({ termId }) => termId === product.termId)
  productIcon.iconStatus = 'missing'
  productIcon.assetPath = null
  catalog.icons = catalog.icons.filter(({ termId }) => termId !== recipe.termId)
  assert.ok(validateSeed(catalog, catalogRoot).includes(`A receita ${recipe.id} precisa do mesmo ícone do item que produz.`))
})

test('recusa receita informada quando o ícone do produto está ausente ou sem registro', () => {
  const catalog = loadCatalog(catalogPath)
  const icon = catalog.icons.find((entry) => entry.termId === 'glue-trap')
  const expected = ['A receita recipe-glue-trap precisa do mesmo ícone do item que produz.']
  icon.iconStatus = 'missing'
  delete icon.assetPath
  assert.deepEqual(validateSeed(catalog, catalogRoot), expected)

  catalog.icons = catalog.icons.filter((entry) => entry !== icon)
  assert.deepEqual(validateSeed(catalog, catalogRoot), expected)
})

test('falha quando a receita não tem registro de ícone ou mostra outra imagem', () => {
  const expected = ['A receita recipe-glue-trap precisa do mesmo ícone do item que produz.']
  const absent = loadCatalog(catalogPath)
  absent.icons = absent.icons.filter((entry) => entry.termId !== 'recipe-glue-trap')
  assert.deepEqual(validateSeed(absent, catalogRoot), expected)

  const other = loadCatalog(catalogPath)
  other.icons.find((entry) => entry.termId === 'recipe-glue-trap').assetPath = 'icons/decoy.png'
  assert.deepEqual(validateSeed(other, catalogRoot), expected)
})

test('aceita cópia idêntica em outro caminho', () => {
  const catalog = loadCatalog(catalogPath)
  const iconOf = (termId) => catalog.icons.find((entry) => entry.termId === termId)
  const copy = catalog.recipes.find((recipe) => !recipe.outputGroupId
    && iconOf(recipe.termId).assetPath !== iconOf(recipe.outputItemId).assetPath)
  assert.ok(copy)
  assert.deepEqual(validateSeed(catalog, catalogRoot), [])
})

test('lê cada arquivo comparado uma só vez, mesmo quando receitas usam os mesmos PNGs', (t) => {
  const catalog = loadCatalog(catalogPath)
  const recipe = catalog.recipes.find(({ id }) => id === 'recipe-burrito')
  catalog.recipes.push({ ...recipe, id: 'outra-receita-de-burrito' })
  const readFile = fs.readFileSync
  const counts = new Map()
  t.mock.method(fs, 'readFileSync', (file, ...args) => {
    const bytes = readFile(file, ...args)
    if (typeof file === 'string' && file.endsWith('.png')) {
      counts.set(file, (counts.get(file) ?? 0) + 1)
    }
    return bytes
  })
  syncBuiltinESMExports()
  try {
    assert.deepEqual(validateSeed(catalog, catalogRoot), [])
    assert.equal(counts.get(join(catalogRoot, 'icons', 'recipe-burrito.png')), 1)
    assert.equal(counts.get(join(catalogRoot, 'icons', 'burrito.png')), 1)
    assert.deepEqual(new Set(counts.values()), new Set([1]))
  } finally {
    t.mock.restoreAll()
    syncBuiltinESMExports()
  }
})

test('validações seguidas percebem alteração do arquivo de imagem', (t) => {
  const catalog = loadCatalog(catalogPath)
  const root = mkdtempSync(join(tmpdir(), 'coral-cache-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  cpSync(join(catalogRoot, 'icons'), join(root, 'icons'), { recursive: true })
  const image = join(root, 'icons', 'recipe-burrito.png')

  assert.deepEqual(validateSeed(catalog, root), [])
  const original = fs.readFileSync(image)
  original[original.length - 1] ^= 0xff
  writeFileSync(image, original)
  assert.deepEqual(validateSeed(catalog, root), ['A receita recipe-burrito precisa do mesmo ícone do item que produz.'])
})

test('falha quando um grupo usa uma cópia do ícone de um item em outro caminho', (t) => {
  const catalog = loadCatalog(catalogPath)
  const root = mkdtempSync(join(tmpdir(), 'coral-grupo-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  cpSync(join(catalogRoot, 'icons'), join(root, 'icons'), { recursive: true })
  copyFileSync(join(root, 'icons', 'daisy.png'), join(root, 'icons', 'any-flower.png'))
  assert.deepEqual(validateSeed(catalog, root), ['O grupo any-flower não pode usar o ícone de um item.'])
})

test('falha quando um grupo usa o ícone de um item', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.icons.find((entry) => entry.termId === 'any-flower').assetPath = 'icons/daisy.png'
  const errors = validateSeed(catalog, catalogRoot)
  assert.deepEqual(errors, ['O grupo any-flower não pode usar o ícone de um item.'])
})

test('falha quando um nome pt-BR confirmado não aponta para fonte do jogo', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.terms[0].ptBrStatus = 'confirmed'
  catalog.terms[0].namePtBr = 'Nome inventado'
  catalog.terms[0].sourceId = 'wiki-crop'
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('fonte do jogo')), true)
})

test('falha quando game-shows-english não aponta para fonte do jogo', () => {
  const catalog = loadCatalog(catalogPath)
  catalog.terms[0].ptBrStatus = 'game-shows-english'
  catalog.terms[0].namePtBr = catalog.terms[0].nameEn
  catalog.terms[0].sourceId = 'wiki-crop'
  const errors = validateSeed(catalog, catalogRoot)
  assert.equal(errors.some((error) => error.includes('fonte do jogo')), true)
})

test('valida fontes próprias dos nomes e aceita fallback legado para fontes oficiais', () => {
  const catalog = loadCatalog(catalogPath)
  const official = catalog.terms.find((term) => term.ptBrStatus === 'confirmed')
  assert.ok(official)
  delete official.ptBrSourceId
  assert.deepEqual(validateSeed(catalog, catalogRoot), [])

  official.sourceId = 'missing-original-source'
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes(`termo ${official.id} precisa de fonte`)))
})

test('editorial-approved exige fonte editorial separada e referência não vazia', () => {
  const catalog = loadCatalog(catalogPath)
  const term = { id: 'npc-example', kind: 'npc', nameEn: 'Example NPC', sourceId: 'wiki-official-gifts' }
  catalog.terms.push(term)
  catalog.sources.push({ id: 'test-editorial-source', kind: 'editorial', url: 'https://example.test/reference' })
  term.ptBrStatus = 'editorial-approved'
  term.namePtBr = 'Nome revisado'
  term.ptBrSourceId = 'test-editorial-source'
  term.ptBrReference = 'Revisão editorial'
  assert.deepEqual(validateSeed(catalog, catalogRoot), [])

  term.ptBrSourceId = term.sourceId
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes(`termo ${term.id}`)))
  term.ptBrSourceId = 'test-editorial-source'
  term.ptBrReference = '  '
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes(`termo ${term.id}`)))
  term.ptBrReference = 'Revisão editorial'
  term.namePtBr = '  '
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes(`termo ${term.id}`)))
})

test('preserved-name exige fonte preserved-name, referência e NPC com nome idêntico ao inglês', () => {
  const catalog = loadCatalog(catalogPath)
  const term = catalog.terms.find((entry) => entry.kind === 'npc')
  assert.ok(term)
  catalog.sources.push({ id: 'test-preserved-source', kind: 'preserved-name', url: 'https://example.test/reference' })
  term.ptBrStatus = 'preserved-name'
  term.namePtBr = term.nameEn
  term.ptBrSourceId = 'test-preserved-source'
  term.ptBrReference = 'Nome próprio preservado'
  assert.deepEqual(validateSeed(catalog, catalogRoot), [])

  term.namePtBr = 'Outro nome'
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes(`termo ${term.id}`)))
  const original = term.nameEn
  term.namePtBr = term.nameEn = 'Queen Nanda Devi'
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes('sem título')))
  term.nameEn = original
  term.namePtBr = term.nameEn
  term.ptBrSourceId = term.sourceId
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes(`termo ${term.id}`)))
})

test('unconfirmed exige nome vazio e ptBrResolved não presume tradução', () => {
  const catalog = loadCatalog(catalogPath)
  const term = { id: 'npc-example', kind: 'npc', nameEn: 'Example NPC', ptBrStatus: 'unconfirmed', sourceId: 'wiki-official-gifts' }
  catalog.terms.push(term)
  term.namePtBr = 'Tradução sem confirmação'
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes(`termo ${term.id}`)))
  term.namePtBr = null
  term.ptBrSourceId = 'missing-source'
  assert.ok(validateSeed(catalog, catalogRoot).some((error) => error.includes(`termo ${term.id}`)))
})

test('o validador lê um catálogo temporário sem versão', () => {
  const dir = mkdtempSync(join(tmpdir(), 'coral-seed-'))
  const broken = { manifest: {}, sources: [], terms: [], utensils: [], icons: [] }
  const brokenPath = join(dir, 'catalog.json')
  writeFileSync(brokenPath, JSON.stringify(broken))
  const errors = validateSeed(loadCatalog(brokenPath), dir)
  assert.equal(errors.length > 0, true)
})
