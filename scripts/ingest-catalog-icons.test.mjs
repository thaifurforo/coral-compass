import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { syncBuiltinESMExports } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import zlib, { crc32, deflateSync } from 'node:zlib'
import { hasPngStructure } from './audit-catalog.mjs'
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

function pngChunk(type, data) {
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const length = Buffer.alloc(4)
  const checksum = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  checksum.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, checksum])
}

function syntheticPng(size, imageData, { width = size, height = size, depth = 8, color = 6 } = {}) {
  const header = Buffer.from([0, 0, 0, 0, 0, 0, 0, 0, depth, color, 0, 0, 0])
  header.writeUInt32BE(width, 0)
  header.writeUInt32BE(height, 4)
  return Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    pngChunk('IHDR', header),
    ...(color === 3 ? [pngChunk('PLTE', Buffer.alloc(3))] : []),
    pngChunk('IDAT', imageData),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
}

function runIngestion(t, { captured, published } = {}) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'coral-icons-')))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  for (const dir of ['scripts', 'catalog/icons']) mkdirSync(join(root, dir), { recursive: true })
  for (const name of ['ingest-catalog-icons.mjs', 'audit-catalog.mjs', 'validate-seed.mjs', 'wiki-item-type-utils.mjs']) {
    copyFileSync(fileURLToPath(new URL(name, import.meta.url)), join(root, 'scripts', name))
  }

  const catalogPath = join(root, 'catalog', 'catalog.json')
  const iconPath = join(root, 'catalog', 'icons', 'glue-trap.png')
  const catalog = published
    ? applyIconCandidates(fixture(), resolveIconCandidates(fixture(), [candidate('glue-trap', '417Glue_trap.png')]))
    : fixture()
  writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`)
  if (published) writeFileSync(iconPath, published)
  if (captured) {
    mkdirSync(join(root, '.ingest', 'icons'), { recursive: true })
    writeFileSync(join(root, '.ingest', 'icons', 'glue-trap.png'), captured)
  }

  const run = () => execFileSync(process.execPath, [join(root, 'scripts', 'ingest-catalog-icons.mjs')], { stdio: 'pipe' })
  const before = readFileSync(catalogPath, 'utf8')
  run()
  return {
    root,
    run,
    before,
    iconPath,
    readCatalog: () => readFileSync(catalogPath, 'utf8'),
    pending: () => JSON.parse(readFileSync(join(root, '.ingest', 'icon-pending.json'), 'utf8')),
  }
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

test('receita que produz um grupo não herda a imagem do item de referência', () => {
  const catalog = fixture()
  catalog.terms.push({ id: 'recipe-any-flower', kind: 'recipe', nameEn: 'Any flower' })
  catalog.recipes.push({
    id: 'recipe-any-flower', termId: 'recipe-any-flower', outputItemId: 'daisy', outputGroupId: 'any-flower',
  })
  catalog.icons.push({ termId: 'recipe-any-flower', iconStatus: 'missing', sourceId: 'wiki-crafting' })
  const result = resolveIconCandidates(catalog, [])

  assert.equal(result.links.some((link) => link.recipeId === 'recipe-any-flower'), false)
  assert.equal(iconOf(applyIconCandidates(catalog, result), 'recipe-any-flower').iconStatus, 'missing')
})

test('origem do jogo registra a fonte game-icon sem URL', () => {
  const evidence = 'Anexo do lote revisado em 2026-12-29: extraído do jogo.'
  const result = resolveIconCandidates(fixture(), [
    { termId: 'glue-trap', origin: 'game', reference: evidence, evidence, capturedAt: '2026-12-29', bytes: png },
  ])
  const published = applyIconCandidates(fixture(), result)

  assert.deepEqual(iconOf(published, 'glue-trap'), {
    termId: 'glue-trap', assetPath: 'icons/glue-trap.png', iconStatus: 'informed', sourceId: 'game-icon-glue-trap',
  })
  assert.deepEqual(iconOf(published, 'recipe-glue-trap'), {
    termId: 'recipe-glue-trap', assetPath: 'icons/glue-trap.png', iconStatus: 'informed', sourceId: 'game-icon-glue-trap',
  })
  assert.deepEqual(published.sources.find((source) => source.id === 'game-icon-glue-trap'), {
    id: 'game-icon-glue-trap', name: 'Glue trap (extraído do jogo)', kind: 'game-icon', capturedAt: '2026-12-29',
  })
})

test('composição manual registra a fonte manual-icon como exceção', () => {
  const catalog = fixture()
  catalog.terms.push({ id: 'any-bar', kind: 'ingredient-group', nameEn: 'Any bar' })
  catalog.ingredientGroups.push({ id: 'any-bar', termId: 'any-bar' })
  catalog.icons.push({ termId: 'any-bar', iconStatus: 'missing', sourceId: 'wiki-compost-bin' })
  const evidence = 'Agrupamento de ícones reais do jogo em uma imagem só, feito com auxílio de IA como conveniência de edição.'
  const result = resolveIconCandidates(catalog, [
    { termId: 'any-bar', origin: 'manual', reference: evidence, evidence, capturedAt: '2026-12-29', bytes: otherPng },
  ])
  const published = applyIconCandidates(catalog, result)

  assert.deepEqual(iconOf(published, 'any-bar'), {
    termId: 'any-bar', assetPath: 'icons/any-bar.png', iconStatus: 'informed', sourceId: 'manual-icon-any-bar',
  })
  assert.deepEqual(published.sources.find((source) => source.id === 'manual-icon-any-bar'), {
    id: 'manual-icon-any-bar',
    name: 'Any bar (composição manual de ícones do jogo)',
    kind: 'manual-icon',
    capturedAt: '2026-12-29',
  })
})

test('composição manual fora dos cinco grupos aprovados é rejeitada', () => {
  const evidence = 'Agrupamento de ícones reais do jogo em uma imagem só.'
  const result = resolveIconCandidates(fixture(), [
    { termId: 'any-flower', origin: 'manual', reference: evidence, evidence, capturedAt: '2026-12-29', bytes: otherPng },
  ])
  assert.deepEqual(result.accepted, [])
  assert.equal(reasonOf(result, 'any-flower'), 'origem-invalida')
})

test('reuso usa arquivo e fonte do ícone já publicado', () => {
  const catalog = fixture()
  catalog.terms.push({ id: 'maple-tree', kind: 'item', nameEn: 'Maple tree' })
  catalog.icons.push({ termId: 'maple-tree', iconStatus: 'missing', sourceId: 'wiki-maple-tree' })
  const evidence = 'A mantenedora aprovou usar o ícone da semente.'
  const result = resolveIconCandidates(catalog, [
    { termId: 'maple-tree', origin: 'reuse', targetTermId: 'daisy', reference: evidence, evidence },
  ])
  const published = applyIconCandidates(catalog, result)

  assert.deepEqual(iconOf(published, 'maple-tree'), {
    termId: 'maple-tree', assetPath: 'icons/daisy.png', iconStatus: 'informed', sourceId: 'wiki-crafting',
  })
  assert.equal(published.sources.length, catalog.sources.length)
})

test('reuso não copia fonte manual-icon para termo fora dos cinco grupos', () => {
  const catalog = fixture()
  catalog.terms.push(
    { id: 'maple-tree', kind: 'item', nameEn: 'Maple tree' },
    { id: 'any-bar', kind: 'ingredient-group', nameEn: 'Any bar' },
  )
  catalog.ingredientGroups.push({ id: 'any-bar', termId: 'any-bar' })
  catalog.icons.push(
    { termId: 'maple-tree', iconStatus: 'missing', sourceId: 'wiki-maple-tree' },
    { termId: 'any-bar', assetPath: 'icons/any-bar.png', iconStatus: 'informed', sourceId: 'composicao-any-bar' },
  )
  catalog.sources.push({ id: 'composicao-any-bar', name: 'Any bar', kind: 'manual-icon' })
  const evidence = 'A mantenedora aprovou usar o ícone.'
  const result = resolveIconCandidates(catalog, [
    { termId: 'maple-tree', origin: 'reuse', targetTermId: 'any-bar', reference: evidence, evidence },
  ])
  assert.deepEqual(result.accepted, [])
  assert.equal(reasonOf(result, 'maple-tree'), 'origem-invalida')
})

test('reuso de ícone ainda ausente fica pendente', () => {
  const catalog = fixture()
  catalog.terms.push({ id: 'maple-tree', kind: 'item', nameEn: 'Maple tree' })
  catalog.icons.push({ termId: 'maple-tree', iconStatus: 'missing', sourceId: 'wiki-maple-tree' })
  const evidence = 'A mantenedora aprovou usar o ícone da semente.'
  const result = resolveIconCandidates(catalog, [
    { termId: 'maple-tree', origin: 'reuse', targetTermId: 'glue-trap', reference: evidence, evidence },
  ])

  assert.deepEqual(result.accepted, [])
  assert.equal(reasonOf(result, 'maple-tree'), 'imagem-reaproveitada-ausente')
})

test('reuso com fonte ausente fica pendente', () => {
  const catalog = fixture()
  catalog.terms.push({ id: 'maple-tree', kind: 'item', nameEn: 'Maple tree' })
  catalog.icons.push({ termId: 'maple-tree', iconStatus: 'missing', sourceId: 'wiki-maple-tree' })
  catalog.icons.find((icon) => icon.termId === 'daisy').sourceId = 'fonte-ausente'
  const evidence = 'A mantenedora aprovou usar o ícone da semente.'
  const result = resolveIconCandidates(catalog, [
    { termId: 'maple-tree', origin: 'reuse', targetTermId: 'daisy', reference: evidence, evidence },
  ])

  assert.deepEqual(result.accepted, [])
  assert.equal(reasonOf(result, 'maple-tree'), 'fonte-reaproveitada-ausente')
})

test('origem game, manual e reuso exigem evidência', () => {
  const cases = [
    { termId: 'glue-trap', origin: 'game', reference: 'sem evidência', bytes: png },
    { termId: 'glue-trap', origin: 'manual', reference: 'sem evidência', bytes: png },
    { termId: 'glue-trap', origin: 'reuse', targetTermId: 'daisy', reference: 'sem evidência' },
  ]
  for (const fields of cases) {
    const result = resolveIconCandidates(fixture(), [fields])
    assert.deepEqual(result.accepted, [])
    assert.equal(reasonOf(result, 'glue-trap'), 'vinculo-nao-comprovado')
  }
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

test('imagem de dimensão zero é rejeitada e a menor imagem legível é aceita', () => {
  const pixel = deflateSync(Buffer.alloc(5))
  const empty = resolveIconCandidates(fixture(), [candidate('glue-trap', 'Glue_trap.png', { bytes: syntheticPng(0, pixel) })])
  const smallest = resolveIconCandidates(fixture(), [candidate('glue-trap', 'Glue_trap.png', { bytes: syntheticPng(1, pixel) })])

  assert.deepEqual(empty.accepted, [])
  assert.equal(reasonOf(empty, 'glue-trap'), 'imagem-ilegivel')
  assert.deepEqual(smallest.accepted.map((entry) => entry.termId), ['glue-trap'])
})

test('recusa dimensões, cor e profundidade inválidas antes de tentar descomprimir', (t) => {
  const inflate = t.mock.method(zlib, 'inflateSync')
  syncBuiltinESMExports()
  try {
    for (const header of [
      { width: 1025 }, { height: 1025 }, { color: 5 }, { depth: 3, color: 0 },
      { depth: 4, color: 6 }, { depth: 16, color: 3 },
    ]) {
      const bytes = syntheticPng(1, deflateSync(Buffer.alloc(1 + 1025 * 4)), header)
      assert.equal(hasPngStructure(bytes), false, JSON.stringify(header))
      assert.equal(inflate.mock.callCount(), 0, JSON.stringify(header))
    }
    const atLimit = syntheticPng(1, deflateSync(Buffer.alloc(1 + 1024 * 4)), { width: 1024 })
    assert.equal(hasPngStructure(atLimit), true)
    assert.equal(inflate.mock.callCount(), 1)
  } finally {
    t.mock.restoreAll()
    syncBuiltinESMExports()
  }
})

test('a ingestão registra cabeçalho PNG truncado com motivo específico', () => {
  const result = resolveIconCandidates(fixture(), [candidate('glue-trap', 'Glue_trap.png', { bytes: png.subarray(0, 24) })])
  assert.deepEqual(result.accepted, [])
  assert.equal(reasonOf(result, 'glue-trap'), 'cabecalho-png-truncado')
})

test('aceita 1024 e recusa 1025 em cada dimensão antes da descompressão', (t) => {
  const inflate = t.mock.method(zlib, 'inflateSync')
  syncBuiltinESMExports()
  try {
    for (const [width, height] of [[1024, 1], [1, 1024]]) {
      const pixels = deflateSync(Buffer.alloc(height * (1 + width * 4)))
      const before = inflate.mock.callCount()
      assert.equal(hasPngStructure(syntheticPng(1, pixels, { width, height })), true, `${width}x${height}`)
      assert.equal(inflate.mock.callCount(), before + 1)
    }
    for (const [width, height] of [[1025, 1], [1, 1025]]) {
      const pixels = deflateSync(Buffer.alloc(height * (1 + width * 4)))
      const before = inflate.mock.callCount()
      assert.equal(hasPngStructure(syntheticPng(1, pixels, { width, height })), false, `${width}x${height}`)
      assert.equal(inflate.mock.callCount(), before)
    }
  } finally {
    t.mock.restoreAll()
    syncBuiltinESMExports()
  }
})

test('confere todas as combinações de bytes de cor e profundidade antes de descomprimir', (t) => {
  const valid = new Map([[0, [1, 2, 4, 8, 16]], [2, [8, 16]], [3, [1, 2, 4, 8]], [4, [8, 16]], [6, [8, 16]]])
  const channels = new Map([[0, 1], [2, 3], [3, 1], [4, 2], [6, 4]])
  const inflate = t.mock.method(zlib, 'inflateSync')
  syncBuiltinESMExports()
  try {
    for (let color = 0; color <= 255; color++) {
      for (let depth = 0; depth <= 255; depth++) {
        const allowed = valid.get(color)?.includes(depth) ?? false
        const pixels = deflateSync(Buffer.alloc(1 + Math.ceil(depth * (channels.get(color) ?? 1) / 8)))
        const before = inflate.mock.callCount()
        assert.equal(hasPngStructure(syntheticPng(1, pixels, { color, depth })), allowed, `cor ${color}, profundidade ${depth}`)
        assert.equal(inflate.mock.callCount(), before + Number(allowed), `descompressão: cor ${color}, profundidade ${depth}`)
      }
    }
  } finally {
    t.mock.restoreAll()
    syncBuiltinESMExports()
  }
})

test('aceita todos os PNG publicados no catálogo', () => {
  const root = fileURLToPath(new URL('../catalog/icons/', import.meta.url))
  const files = readdirSync(root).filter((file) => file.toLowerCase().endsWith('.png'))
  assert.ok(files.length > 0)
  for (const file of files) assert.equal(hasPngStructure(readFileSync(join(root, file))), true, file)
})

test('imagem com blocos íntegros e pixels que não decodificam é rejeitada', () => {
  const pixels = deflateSync(Buffer.alloc(128 * (1 + 128 * 4)))
  for (const imageData of [Buffer.from('sem pixels'), pixels.subarray(0, pixels.length >> 1)]) {
    const result = resolveIconCandidates(fixture(), [
      candidate('glue-trap', 'Glue_trap.png', { bytes: syntheticPng(128, imageData) }),
    ])
    assert.deepEqual(result.accepted, [])
    assert.equal(reasonOf(result, 'glue-trap'), 'imagem-ilegivel')
  }
})

test('imagem com mais ou menos pixels do que o cabeçalho declara é rejeitada e a entrelaçada é aceita', () => {
  for (const extra of [-1, 1]) {
    assert.equal(hasPngStructure(syntheticPng(128, deflateSync(Buffer.alloc(128 * (1 + 128 * 4) + extra)))), false)
  }

  const interlaced = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    pngChunk('IHDR', Buffer.from([0, 0, 0, 2, 0, 0, 0, 2, 8, 6, 0, 0, 1])),
    pngChunk('IDAT', deflateSync(Buffer.alloc((1 + 4) + (1 + 4) + (1 + 8)))),
    pngChunk('IEND', Buffer.alloc(0)),
  ])
  assert.equal(hasPngStructure(interlaced), true)
})

test('referência malformada vira pendência com motivo, sem exceção', () => {
  for (const title of ['Any%ZZ.png', '']) {
    const result = resolveIconCandidates(fixture(), [candidate('any-flower', title)])
    assert.deepEqual(result.accepted, [])
    assert.equal(reasonOf(result, 'any-flower'), 'referencia-invalida')
  }
})

test('trocar a referência do candidato atualiza a fonte junto com a imagem', () => {
  const resolve = (catalog, fields) => applyIconCandidates(catalog, resolveIconCandidates(catalog, [candidate('glue-trap', ...fields)]))
  const first = resolve(fixture(), ['Glue_trap.png'])
  const second = resolve(first, ['417Glue_trap.png', { bytes: otherPng }])
  const sources = second.sources.filter((source) => source.id === iconOf(second, 'glue-trap').sourceId)

  assert.deepEqual(sources.map((source) => source.url), ['https://coralisland.wiki/wiki/File:417Glue_trap.png'])
  assert.equal(second.sources.length, first.sources.length)
})

test('termos com o mesmo desenho dividem arquivo e fonte', () => {
  const shared = { image: { id: 'shared', name: 'Shared' }, evidence: 'O jogo usa o mesmo desenho.' }
  const catalog = applyIconCandidates(fixture(), resolveIconCandidates(fixture(), [
    candidate('glue-trap', 'Shared.png', shared),
    candidate('any-flower', 'Shared.png', shared),
  ]))
  for (const termId of ['glue-trap', 'recipe-glue-trap', 'any-flower']) {
    assert.deepEqual(iconOf(catalog, termId), {
      termId, assetPath: 'icons/shared.png', iconStatus: 'informed', sourceId: 'wiki-shared-file',
    })
  }
  assert.equal(catalog.sources.filter((source) => source.id === 'wiki-shared-file').length, 1)
})

test('os 42 produtos do Dehydrator e suas receitas usam um só arquivo e uma só fonte', () => {
  const catalog = JSON.parse(readFileSync(new URL('../catalog/catalog.json', import.meta.url), 'utf8'))
  const recipes = catalog.recipes.filter((recipe) => recipe.machineId === 'dehydrator' && recipe.outputItemId !== 'hay')
  const termIds = recipes.flatMap((recipe) => [recipe.termId, recipe.outputItemId])

  assert.equal(new Set(termIds).size, 84)
  for (const termId of termIds) {
    assert.deepEqual(iconOf(catalog, termId), {
      termId, assetPath: 'icons/seafood-jerky.png', iconStatus: 'informed', sourceId: 'wiki-seafood-jerky-file',
    })
  }
  assert.equal(iconOf(catalog, 'hay').assetPath, 'icons/hay.png')
  assert.equal(iconOf(catalog, 'any-dried-scavengeable').assetPath, 'icons/any-dried-scavengeable.png')
})

test('todos os PNG publicados decodificam', () => {
  const dir = new URL('../catalog/icons/', import.meta.url)
  assert.deepEqual(readdirSync(dir).filter((name) => !hasPngStructure(readFileSync(new URL(name, dir)))), [])
})

test('entre dois candidatos do mesmo termo, só o válido é publicado, em qualquer ordem', () => {
  const valid = candidate('glue-trap', '417Glue_trap.png')
  const rejected = [
    candidate('glue-trap', 'Daisy.png', { bytes: otherPng }),
    candidate('glue-trap', 'Glue_trap.png', { bytes: Buffer.from('<html>403</html>') }),
  ]
  for (const other of rejected) {
    for (const candidates of [[valid, other], [other, valid]]) {
      const result = resolveIconCandidates(fixture(), candidates)
      assert.equal(result.accepted.length, 1)
      assert.equal(result.accepted[0].reference, valid.reference)
      assert.ok(result.accepted[0].bytes.equals(png))
      assert.equal(reasonOf(result, 'glue-trap'), undefined)
    }
  }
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

test('comando publica a captura e, sem .ingest/, repetir não muda nada', (t) => {
  const ingestion = runIngestion(t, { captured: png })
  const published = ingestion.readCatalog()
  const catalog = JSON.parse(published)

  assert.ok(readFileSync(ingestion.iconPath).equals(png))
  assert.equal(iconOf(catalog, 'glue-trap').iconStatus, 'informed')
  assert.equal(iconOf(catalog, 'recipe-glue-trap').assetPath, 'icons/glue-trap.png')

  rmSync(join(ingestion.root, '.ingest'), { recursive: true })
  ingestion.run()
  assert.equal(ingestion.readCatalog(), published)
  assert.equal(reasonOf(ingestion.pending(), 'glue-trap'), undefined)
  assert.ok(readFileSync(ingestion.iconPath).equals(png))
})

test('comando sem captura nem imagem publicada mantém o catálogo e registra a pendência', (t) => {
  const ingestion = runIngestion(t)

  assert.equal(ingestion.readCatalog(), ingestion.before)
  assert.equal(existsSync(ingestion.iconPath), false)
  assert.equal(reasonOf(ingestion.pending(), 'glue-trap'), 'arquivo-ausente')
  assert.equal(reasonOf(ingestion.pending(), 'any-flower'), 'arquivo-ausente')
  assert.equal(reasonOf(ingestion.pending(), 'decoy'), 'termo-desconhecido')
})

test('captura corrompida não substitui a imagem já publicada', (t) => {
  const ingestion = runIngestion(t, { captured: Buffer.from('<html>403</html>'), published: png })

  assert.equal(ingestion.readCatalog(), ingestion.before)
  assert.ok(readFileSync(ingestion.iconPath).equals(png))
  assert.equal(reasonOf(ingestion.pending(), 'glue-trap'), 'imagem-ilegivel')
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
