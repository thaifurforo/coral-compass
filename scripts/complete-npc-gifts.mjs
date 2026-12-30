import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { excludedFandomPages, giftItems, missingGiftItems } from './gift-completeness-items.mjs'
import { canonicalMergedItemName } from './item-wiki-title-overrides.mjs'
import { ingestNpcGifts } from './ingest-npc-gifts.mjs'
import { parseFirstInfobox } from './wiki-item-ficha-utils.mjs'
import { GIFT_GRADES, giftTitleKey, wikiTableRows, withoutWikiComments } from './wiki-npc-gift-utils.mjs'
import { slug } from './wiki-item-type-utils.mjs'

const inventory = (entries) => entries.filter(({ ns }) => ns === 'DT_InventoryItems')
const inventoryKey = (key) => `item_${key}_name`
const wikiUrl = (page) => `https://coralisland.wiki/wiki/${encodeURIComponent(page.replaceAll(' ', '_'))}`
const positiveInteger = (text) => {
  const amount = Number(text?.trim().match(/^([\d,]+)(?:\s*\{\{g\}\})?$/i)?.[1].replaceAll(',', ''))
  return Number.isSafeInteger(amount) && amount > 0 ? amount : null
}

const museumLists = {
  Artifacts: 'artifacts', Fossil: 'fossils', Gem: 'gems',
  Fish: 'fish', Insect: 'insects', 'Ocean Critters': 'critters',
}

export function museumDonationItems(snapshot, readList) {
  const page = snapshot.pages['Museum Donation']
  if (page?.ns !== 0 || page.redirect || !Number.isSafeInteger(page.revid) || typeof page.wikitext !== 'string') {
    throw new Error('Fonte oficial Museum Donation ausente ou malformada.')
  }
  const counts = new Map()
  for (const { cells, table } of wikiTableRows(withoutWikiComments(page.wikitext))) {
    if (!/^!Activity\s*\n!Amount\s*\n!Pointsper Activity\s*$/mi.test(table[1])) continue
    const category = cells[0].trim().match(/^Museum - (.+)$/i)?.[1]
    if (!Object.hasOwn(museumLists, category)) continue
    const count = positiveInteger(cells[1])
    if (count === null || counts.has(category)) throw new Error(`Contagem inválida em Museum Donation: ${category}.`)
    counts.set(category, count)
  }
  if (counts.size !== Object.keys(museumLists).length) throw new Error('Categorias incompletas em Museum Donation.')
  const ids = new Set()
  for (const [category, list] of Object.entries(museumLists)) {
    const data = readList(list)
    if (data?.count !== counts.get(category) || !Array.isArray(data.rows) || data.rows.length !== data.count) {
      throw new Error(`Lista de doação ausente ou malformada: ${list}.`)
    }
    for (const row of data.rows) {
      const id = typeof row?.name === 'string' && slug(canonicalMergedItemName(row.name))
      if (!id || ids.has(id)) throw new Error(`Nome inválido ou duplicado na lista de doação: ${list}.`)
      ids.add(id)
    }
  }
  return ids
}

function artisanPrice(text, entry) {
  const label = giftTitleKey(entry.label)
  const rows = [...wikiTableRows(text)].filter(({ cells, table }) => {
    const product = cells[0].match(/^\s*\{\{IconNoLink\|([^|]+)\|[^|]+\|([^}]+)\}\}/i)
    return product && giftTitleKey(product[2]) === label
      && (label !== 'fermented cheese wheel' || !/goat/i.test(product[1]))
      && /!\s*Ingredient\s*\n!\s*Processing Time\s*\n!\s*(?:Basic )?Item Price/i.test(table[1])
  })
  if (rows.length !== 1) throw new Error(`Preço sem linha nominal única: ${entry.title}.`)
  const price = positiveInteger(rows[0].cells[3])
  if (price === null) throw new Error(`Preço sem valor nominal: ${entry.title}.`)
  return price
}

export function addGiftItems(catalog, snapshot, locres, museumItems, additions = giftItems) {
  const output = structuredClone(catalog)
  const entries = inventory(locres)
  const existing = new Map(output.items.map((item) => [item.id, item]))
  for (const entry of additions) {
    const id = slug(entry.title)
    const museumDonatable = museumItems.has(id)
    if (existing.has(id)) {
      if (existing.get(id).museumDonatable !== museumDonatable) throw new Error(`Doação divergente para ${entry.title}.`)
      continue
    }
    const matches = entries.filter(({ en, key }) => /^item_\d+_name$/.test(key)
      && (!entry.itemKey || key === inventoryKey(entry.itemKey))
      && giftTitleKey(en) === giftTitleKey(entry.inventoryName ?? entry.title))
    if (matches.length !== 1 || output.terms.some((term) => term.id === id)) {
      throw new Error(`Identidade de inventário sem chave única: ${entry.title}.`)
    }
    const page = snapshot.pages[entry.page]
    if (!page || page.ns !== 0 || page.redirect) throw new Error(`Fonte oficial ausente: ${entry.page}.`)
    const text = withoutWikiComments(page.wikitext)
    const { params } = parseFirstInfobox(text)
    const name = giftTitleKey(entry.needle ?? entry.title)
    if (!entry.infobox && !entry.label && !giftTitleKey(text).includes(name)) {
      throw new Error(`Nome sem evidência na fonte oficial: ${entry.title}.`)
    }
    if (entry.type && giftTitleKey(params.type ?? '') !== entry.type.replaceAll('-', ' ')) {
      throw new Error(`Tipo sem evidência na ficha: ${entry.title}.`)
    }
    const price = entry.infobox ? positiveInteger(params.sell) : entry.label ? artisanPrice(text, entry) : null
    if (entry.infobox && price === null) throw new Error(`Preço sem evidência na ficha: ${entry.title}.`)
    const variant = matches[0].key.replace('_name', '-a_name')
    const hasQuality = !entry.baseOnly && (params.diff_quality === '1' || entries.some(({ key }) => key === variant))
    const sourceId = `wiki-presente-${id}`
    output.sources.push({
      id: sourceId, name: entry.page, kind: 'wiki', url: wikiUrl(entry.page),
      capturedAt: snapshot.capturedAt.slice(0, 10), revision: page.revid,
    })
    output.terms.push({ id, kind: 'item', nameEn: entry.title, namePtBr: null, ptBrStatus: 'unconfirmed', sourceId })
    const item = { id, termId: id, sellable: price === null ? null : true, hasQuality, museumDonatable }
    output.items.push(item)
    output.icons.push({ termId: id, iconStatus: 'missing' })
    existing.set(id, item)
    const trace = (fieldName) => output.fieldTraces.push({ entityKind: 'item', entityId: id, fieldName, sourceId })
    if (price !== null) {
      output.itemPrices.push({ itemId: id, quality: hasQuality ? 'basic' : 'single', amount: price, amountStatus: 'informed', sourceId })
      trace('sellPrice')
    }
    if (entry.type) {
      output.itemTypeMembers.push({ itemId: id, typeId: entry.type })
      trace('itemType')
    }
    for (const groupId of entry.groups ?? []) output.ingredientGroupMembers.push({ groupId, itemId: id })
  }
  return output
}

const count = () => ({ capture: 0, published: 0, missing: 0 })
const emptyTotals = () => Object.fromEntries(['items', ...GIFT_GRADES, 'neutral', 'unknown'].map((key) => [key, count()]))

export function giftCoverage(items, pairs, aliases = new Map()) {
  const eligible = new Map(items.filter(({ discarded }) => !discarded).map((item) => [item.id, item]))
  const byItem = new Map()
  for (const pair of pairs) {
    const id = aliases.get(pair.itemId) ?? pair.itemId
    if (!eligible.has(id) || !pair.grade) continue
    if (!byItem.has(id)) byItem.set(id, new Map())
    const grades = byItem.get(id)
    if (!grades.has(pair.grade)) grades.set(pair.grade, [])
    grades.get(pair.grade).push(pair)
  }
  const totals = emptyTotals()
  const byType = {}
  for (const { id, published, types } of eligible.values()) {
    const grades = [...(byItem.get(id)?.keys() ?? ['unknown'])]
    const categories = types.length ? [...new Set(types)] : ['sem-tipo']
    const subtotals = categories.map((type) => byType[type] ??= emptyTotals())
    for (const group of [totals, ...subtotals]) {
      for (const grade of ['items', ...grades]) {
        group[grade].capture++
        group[grade][published ? 'published' : 'missing']++
      }
    }
  }
  return { totals, byType, byItem }
}

const csv = (rows) => `${rows.map((row) => row.map((value) => `"${String(value ?? '').replaceAll('"', '""')}"`).join(',')).join('\n')}\n`
const tableCells = (row) => [...row.matchAll(/"((?:[^"]|"")*)"(?:,|$)/g)].map(([, cell]) => cell.replaceAll('""', '"'))

function historicalRows(history, catalog, evidence, coverage) {
  const terms = new Map(catalog.terms.map((term) => [term.id, term]))
  const items = new Map(catalog.items.map((item) => [item.id, item]))
  const itemByName = new Map(catalog.items.map(({ termId, id }) => [giftTitleKey(terms.get(termId).nameEn), id]))
  return history.trimEnd().split(/\r?\n/).slice(1).map((line) => {
    const [oldId, name, , , result, page, section, text] = tableCells(line)
    const id = items.has(oldId) ? oldId : itemByName.get(giftTitleKey(canonicalMergedItemName(name)))
    const currentPages = [...evidence.officialPages].filter(([, ids]) => ids.length === 1 && ids[0] === id).map(([title]) => title)
    return [oldId, name, id, !id ? 'fora do catálogo' : id !== oldId ? 'ID incorporado com identidade comprovada' : 'já publicado',
      result, [page, section, text].filter(Boolean).join(' § '), currentPages.join('; '),
      [...(coverage.byItem.get(id)?.keys() ?? [])].sort().join('; ')]
  })
}

function fandomType(categories) {
  for (const [category, type] of Object.entries({
    'Aging barrel': 'artisan-product', 'Artisan products': 'artisan-product', 'Animal products': 'animal-product',
    'Cooked dishes': 'food', Food: 'food', Critters: 'ocean-critter', Mussels: 'scavengeable',
    Artifacts: 'artifact', Caterpillars: 'insect',
  })) {
    if (categories.includes(category)) return type
  }
  return 'sem-tipo'
}

function fandomGap(title, categories, hasInventoryName) {
  const type = fandomType(categories)
  if (/^(Small|Medium|Large|Water|Mysterious) node$/i.test(title)) return {
    type: 'fossil-node', reason: 'Fossil § Fossil Node identifica a variante pelo ícone; as cinco chaves do jogo usam Fossil node. Falta cruzar a chave com a variante para publicar.',
  }
  if (type === 'food') return {
    type, reason: 'Falta ficha ou linha nominal da receita na captura oficial que confirme a disponibilidade do prato.',
  }
  if (type === 'artisan-product') return {
    type, reason: 'Falta na oficial a linha nominal do produto com seu insumo, máquina ou modo de obtenção; a regra de processamento do grupo não confirma o produto individual.',
  }
  return {
    type,
    reason: hasInventoryName
      ? 'Há nome de inventário; falta fato oficial que vincule o item e a sua disponibilidade ou categoria no jogo.'
      : 'Falta identificar a entrada no inventário atual e confirmar o item ou um alias em fonte oficial.',
  }
}

const unresolvedLabels = {
  'all human clothing': 'Vestuário fora do recorte; a linha não identifica peças.',
  'dinosaur bones': 'A lista Fossil inclui outros animais; falta delimitar os ossos.',
  'kombucha': 'Falta comprovar disponibilidade na versão atual do jogo.',
  'all yogurt': 'Os ícones variam por NPC; falta delimitar as variantes. O par Ben × Goat yogurt já foi conferido.',
  'all garbage': 'Recycling Center contém entradas e prêmios; falta delimitar apenas os presentes.',
  'all seeds': 'Sem expansão a sementes pela política P-REF2.',
  'seeds': 'Sem expansão a sementes pela política P-REF2.',
  'all traps': 'Crafting separa armadilhas de captura e combate; falta delimitar a linha.',
  'all alcohols': 'Drinks contém produtos sem álcool; falta delimitar a linha.',
  'black honey': 'Ícone genérico; falta distinguir méis de Rafflesia e Titan arum.',
  'all shells': 'Ícone de mexilhão e listas divergentes. Os dois pares da #194 permanecem.',
  'any water creature': 'Falta distinguir peixes, coletáveis e Critter.',
  'all geode': 'A linha ilustra quatro geodos, mas há cinco nomes de inventário; falta esclarecer o alcance da regra.',
  'all food': 'Food e Cooked dishes não provam todo o alcance da linha.',
  kiracha: 'A #194 rejeitou esse vínculo com Kiracha sauce; falta identificar a linha.',
  minerals: 'Sem ícone; falta delimitar minérios e gemas. Os pares da #194 permanecem.',
  'black rose': 'Falta comprovar uma entrada de inventário correspondente.',
  peppers: 'Falta delimitar as pimentas. Os pares da #194 permanecem.',
  'pickled (item) green': 'A categoria Pickles não delimita a condição green.',
  nodes: 'A lista Fossil distingue cinco nós com ícones; o nome de inventário é compartilhado e a linha não individualiza.',
  'all fruit trees': 'Falta esclarecer se inclui o fruto, a árvore ou a muda.',
  'floating critter trap': 'A linha não tem ícone, descrição nem receita que comprove Float trap.',
  'all dried snacks': 'Dehydrator distingue chips de petiscos marinhos; falta delimitar o grupo.',
}

export function rowCause(row) {
  const label = giftTitleKey(row.label)
  if (label.includes('wine')) return 'O barril lista a regra de processamento, mas a captura não comprova os membros deste recorte.'
  if (row.npcId === 'archie' && ['coconut', 'beer'].includes(label)) return 'A #194 confirma o par nominal; a divergência entre nome e ícone continua registrada.'
  if (row.npcId === 'jack' && label === 'kimchi') return 'A #194 confirma Black truffle oil; a linha não permite aplicar o grau aos kimchis.'
  return unresolvedLabels[label] ?? 'Falta confirmar o vínculo individual.'
}

export function analyze(catalog, snapshot, fandom, locres, history, result) {
  const entries = inventory(locres).filter(({ key }) => /^item_\d+_name$/.test(key))
  const namedCandidates = new Map(missingGiftItems.map((entry) => {
    const name = giftTitleKey(entry.title)
    const matches = entry.itemKey ? entries.filter(({ key }) => key === inventoryKey(entry.itemKey)) : []
    if (entry.itemKey && (matches.length !== 1 || giftTitleKey(matches[0].en) !== name)) {
      throw new Error(`Lacuna com identidade de inventário divergente: ${entry.title}.`)
    }
    return [name, { ...entry, hasInventoryName: Boolean(entry.itemKey) }]
  }))
  const localNames = new Set(entries.map(({ en }) => giftTitleKey(en)))
  for (const title of result.report.unlinkedFandomPages) {
    if (excludedFandomPages.has(title) || namedCandidates.has(giftTitleKey(title))) continue
    const hasInventoryName = localNames.has(giftTitleKey(title))
    namedCandidates.set(giftTitleKey(title), { title, ...fandomGap(title, fandom[title], hasInventoryName), hasInventoryName })
  }
  const shadows = [...namedCandidates.values()].map((entry, index) => ({ ...entry, id: `lacuna-${index + 1}` }))
  const auditCatalog = {
    ...catalog,
    items: [...catalog.items, ...shadows.map(({ id }) => ({ id, termId: id }))],
    terms: [...catalog.terms, ...shadows.map(({ id, title }) => ({ id, nameEn: title }))],
  }
  // O segundo passe usa a mesma regra, apenas para medir as lacunas; o seed é a saída do primeiro.
  const audit = ingestNpcGifts(auditCatalog, snapshot, fandom)
  const additions = new Map(giftItems.map((item) => [slug(item.title), item]))
  const idsWithFacts = new Set([
    ...result.itemEvidence.officialGiftItems, ...result.itemEvidence.fandomGiftItems,
    ...result.pairs.filter(({ grade, reason }) => grade || reason).map(({ itemId }) => itemId),
  ])
  const published = catalog.items.filter(({ id }) => idsWithFacts.has(id)).map(({ id }) => {
    const types = catalog.itemTypeMembers.filter(({ itemId }) => itemId === id).map(({ typeId }) => typeId)
    return { id, published: true, types: types.length ? types : [additions.get(id)?.reportType ?? 'sem-tipo'] }
  })
  const items = [...published, ...shadows.map(({ id, type }) => ({ id, published: false, types: [type] }))]
  const coverage = giftCoverage(items, [...result.pairs, ...audit.pairs.filter(({ itemId }) => itemId.startsWith('lacuna-'))])
  const fandomTitle = new Map(Object.keys(fandom).map((title) => [giftTitleKey(title), title]))
  const missing = shadows.flatMap(({ id, title, type, reason, hasInventoryName }) => {
    const grades = coverage.byItem.get(id) ?? new Map([['unknown', []]])
    return [...grades].map(([grade, pairs]) => {
      const sources = new Map()
      for (const pair of pairs) {
        const page = `${pair.source.wiki}: ${pair.source.page}${pair.source.revision ? ` (rev. ${pair.source.revision})` : ''}`
        const key = `${pair.kind === 'general' ? 'geral' : 'NPC'} · ${page}`
        if (!sources.has(key)) sources.set(key, [])
        if (pair.kind !== 'general') sources.get(key).push(pair.npcId)
      }
      const origin = [...sources].map(([source, npcs]) => `${source}${npcs.length ? `: ${npcs.join(', ')}` : ''}`)
      const fan = fandomTitle.get(giftTitleKey(title))
      if (fan && !origin.length) origin.push(`fandom: ${fan}`)
      return [title, type, grade, hasInventoryName ? 'nome no inventário' : 'identidade a conferir',
        origin.join('; '), reason]
    })
  })
  const discarded = [...Object.entries(snapshot.pages)
    .filter(([title, page]) => /^Fish Test\//i.test(title) && /\{\{Gifted item/i.test(page.wikitext))
    .map(([title, page]) => [title, `oficial (rev. ${page.revid})`, 'página de teste']),
  ...[...excludedFandomPages].filter(([title]) => fandom[title]).map(([title, cause]) => [title, 'fandom', cause])]
  return { ...coverage, missing, discarded, history: historicalRows(history, catalog, result.itemEvidence, coverage) }
}

function run() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const data = join(root, '.catalog', 'data')
  const { values } = parseArgs({ options: {
    capture: { type: 'string', default: join(root, '.ingest') },
    catalog: { type: 'string', default: join(root, 'catalog', 'catalog.json') },
    report: { type: 'string', default: join(root, '.ingest', 'completude-presentes') },
  } })
  const read = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  const wiki = read(join(values.capture, 'wiki-pages.json'))
  const fandom = read(join(values.capture, 'fandom-gift-categories.json'))
  const locres = read(join(values.capture, 'game-locres', 'entries.json'))
  const museumItems = museumDonationItems(wiki, (list) => read(join(values.capture, `${list}.clean.json`)))
  const catalog = addGiftItems(read(values.catalog), wiki, locres, museumItems)
  const result = ingestNpcGifts(catalog, wiki, fandom)
  const history = readFileSync(join(data, 'scrape-previo-itens.csv'), 'utf8')
  const coverage = analyze(result.output, wiki, fandom, locres, history, result)
  mkdirSync(values.report, { recursive: true })
  const write = (name, content) => writeFileSync(join(values.report, name), content)
  const { totals, byType, missing, discarded } = coverage
  write('por-tipo-e-grau.csv', csv([['Tipo', 'Grau', 'Captura', 'Publicados', 'Faltantes'],
    ...Object.entries({ total: totals, ...byType }).sort().flatMap(([type, grades]) =>
      Object.entries(grades).map(([grade, counts]) => [type, grade, counts.capture, counts.published, counts.missing]))]))
  write('faltantes.csv', csv([['Item', 'Tipo', 'Grau', 'Identidade', 'Fonte e NPC ou geral', 'Causa'], ...missing]))
  write('descartes.csv', csv([['Página', 'Fonte', 'Causa'], ...discarded]))
  write('historico.csv', csv([['ID histórico', 'Nome', 'ID atual', 'Situação', 'Evidência histórica', 'Local', 'Ficha atual', 'Graus'], ...coverage.history]))
  write('inclusoes.csv', csv([['ID', 'Nome em inglês', 'Página oficial', 'Revisão', 'Evidência nominal', 'Tipo publicado'],
    ...giftItems.map((item) => [slug(item.title), item.title, item.page, wiki.pages[item.page].revid,
      item.label ?? item.needle ?? (item.infobox ? 'ficha do item' : item.title), item.type])]))
  write('linhas-sem-vinculo.csv', csv([['NPC', 'Grau', 'Linha', 'Fonte', 'Ícone', 'Descrição', 'Causa'],
    ...[...result.report.unlinkedRows, ...result.report.ambiguousRows].map((row) =>
      [row.npcId, row.grade, row.label, `${row.source.page} § Gifts (rev. ${row.source.revision})`,
        row.cells[0], row.cells[2], rowCause(row)])]))
  write('linhas-em-conferencia.json', `${JSON.stringify(result.report, null, 2)}\n`)
  writeFileSync(values.catalog, `${JSON.stringify(result.output, null, 2)}\n`)
  console.log(JSON.stringify({ coverage: totals, discarded: discarded.length, ...result.summary }, null, 2))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run()
