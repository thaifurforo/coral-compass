import { readFileSync, realpathSync, writeFileSync } from 'node:fs'
import { parseArgs } from 'node:util'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { wikiTitleOverrideForItem } from './item-wiki-title-overrides.mjs'
import { parseFirstInfobox, wikiPlainText } from './wiki-item-ficha-utils.mjs'
import { removerComentarios } from './wiki-capture-utils.mjs'

const QUALITIES = ['basic', 'bronze', 'silver', 'gold', 'osmium']
const ITEM_INFOBOXES = new Set(['infobox item', 'infobox food', 'infobox scavenge', 'infobox caught'])
const ARTICLE = 'https://coralisland.wiki/wiki/'

function nameKey(title) {
  return title.replace(/[_\s]+/g, ' ').trim().toLowerCase()
}

function coinAmount(text = '') {
  const raw = text.trim().replace(/\s*\{\{g\}\}$/i, '')
  if (!/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw)) return null
  const value = Number(raw.replaceAll(',', ''))
  return Number.isSafeInteger(value) ? value : null
}

function indexPages(pages) {
  const exact = new Map()
  const folded = new Map()
  for (const page of pages) {
    exact.set(page.title.replaceAll('_', ' ').trim(), page)
    const key = nameKey(page.title)
    const sameName = folded.get(key) ?? []
    sameName.push(page)
    folded.set(key, sameName)
  }
  const find = (title) => {
    const sameName = folded.get(nameKey(title)) ?? []
    return exact.get(title.replaceAll('_', ' ').trim())
      ?? (sameName.length === 1 ? sameName[0] : undefined)
  }
  function resolve(title) {
    const visited = new Set()
    let page = find(title)
    while (page && !visited.has(page.title)) {
      const redirect = removerComentarios(page.wikitext).match(/^\s*#redirect\s*\[\[([^#|\]]+)(?:[#|][^\]]*)?\]\]/i)
      if (!redirect) return page.redirect ? undefined : page
      visited.add(page.title)
      page = find(redirect[1].trim())
    }
    return undefined
  }
  return { find, resolve }
}

function foodFactors(template) {
  const food = removerComentarios(template?.wikitext).split(/^\s*\|Food\s*=/m)[1] ?? ''
  const factors = new Map([...food.matchAll(/\|(Bronze|Silver|Gold|Osmium)\|[BSGO]\s*=\s*\{\{formatnum:\{\{#expr:\{\{\{2\|\}\}\}\*(\d+)(?:\.(\d{1,2}))?\s*round0\b/g)]
    .map(([, quality, whole, fraction = '']) => [quality.toLowerCase(), Number(whole) * 100 + Number(fraction.padEnd(2, '0'))]))
  if (factors.size !== QUALITIES.length - 1) throw new Error('Modelo Template:Sell prices sem a regra Food esperada.')
  return factors
}

function displayedFoodPrice(base, factor) {
  // Preços de venda ingeridos são positivos: somar 50 faz a metade ir para longe de zero.
  const amount = Number((BigInt(base) * BigInt(factor) + 50n) / 100n)
  if (!Number.isSafeInteger(amount)) throw new Error('Preço exibido fora do intervalo de inteiros seguros.')
  return amount
}

function infoboxEvidence(page, foodMultipliers) {
  const { name, params } = parseFirstInfobox(removerComentarios(page.wikitext))
  const kind = name?.toLowerCase()
  if (!kind) return { reason: 'no-infobox' }
  if (!ITEM_INFOBOXES.has(kind)) return { reason: 'other-page-type' }
  const base = coinAmount(params.sell)
  const usesFoodModel = kind === 'infobox food' && base > 0
  const displayedQualities = []
  const upper = QUALITIES.slice(1).flatMap((quality) => {
    const explicit = coinAmount(params[quality])
    if (explicit > 0 || (usesFoodModel && explicit === 0)) return [[quality, explicit]]
    if (!usesFoodModel || params[quality]) return []
    if (!foodMultipliers) throw new Error('A captura precisa conter Template:Sell prices para reproduzir os preços de pratos.')
    displayedQualities.push(quality)
    return [[quality, displayedFoodPrice(base, foodMultipliers.get(quality))]]
  })
  const hasQuality = upper.length > 0 || params.diff_quality === '1' || kind === 'infobox food'
  // Esses dois modelos renderizam o literal sell=0 como Unsellable.
  const unsellable = /^(?:unsellable|cannot be sold|not sellable)$/i.test(params.sell ?? '')
  const zeroMeansUnsellable = ['infobox item', 'infobox caught'].includes(kind) && params.sell === '0'
  const forbidden = (unsellable || zeroMeansUnsellable) && upper.length === 0
  if (forbidden) return { page, kind, hasQuality, sellable: false, prices: [] }
  if (!(base > 0) && !upper.length) {
    return { reason: params.sell?.trim() ? 'non-numeric-price' : 'no-price' }
  }
  const prices = [...(base > 0 ? [[hasQuality ? 'basic' : 'single', base]] : []), ...upper]
  return { page, kind, hasQuality, sellable: true, prices, displayedQualities }
}

// Colunas verificadas por título e cabeçalho; nunca ler preço de compra, insumo ou fórmula de grupo.
const TABLES = [
  { title: 'Forageable', kind: 'tabela Ocean Forageable', header: /!Season\s*\n!Basic Price[\s\S]*StarBronze[\s\S]*StarSilver[\s\S]*StarGold[\s\S]*StarOsmium/, name: 1, start: 3, qualities: QUALITIES },
  { title: 'Monster Loot', kind: 'tabela Monster Loot', header: /!Used in crafting\?\s*\n!'''Sell Price'''/, name: 1, start: 4, qualities: ['single'] },
  { title: 'Recycling Center', kind: 'tabela Recycling Center', header: /!Reward\s*\n!.*\|Sell price/i, name: 1, start: 2, qualities: ['single'] },
  { title: 'Artisan Equipment', kind: 'tabela Artisan Equipment', header: /!\s*Ingredient\s*\n!\s*Processing Time\s*\n!\s*(?:Basic )?Item Price/i, name: 0, start: 3, qualities: ['basic'] },
  { title: 'Insect', kind: 'tabela Insect: insetos', header: /Basic <br> Price[\s\S]*StarBronze[\s\S]*StarSilver[\s\S]*StarGold[\s\S]*StarOsmium/, name: 1, start: 2, qualities: QUALITIES },
  { title: 'Insect', kind: 'tabela Insect: pratos', header: /!Restores\s*\n!.*\|Sell Price[\s\S]*StarBronze[\s\S]*StarSilver[\s\S]*StarGold[\s\S]*StarOsmium/, name: 1, start: 5, qualities: QUALITIES },
]

function tableItemName(cell, title, firstCell) {
  // A linha tem um erro no nome; a imagem da própria linha traz a grafia correta.
  if (title === 'Insect' && nameKey(cell) === 'cecropia catterpillar' &&
      /^\{\{iconNew\|\d*Cecropia Caterpillar\.png\}\}$/i.test(firstCell)) return 'Cecropia caterpillar'
  if (title !== 'Artisan Equipment') return wikiPlainText(cell)
  const icon = cell.match(/^\{\{IconNoLink\|([^|]+)\|[^|]+\|([^}]+)\}\}$/i)
  if (!icon) return ''
  // A linha difere do queijo comum pelo arquivo e pelo insumo Goat Cheese Wheel Good.
  if (nameKey(icon[1]) === 'fermented goat cheese wheel.png') return 'Fermented goat cheese wheel'
  return icon[2].trim().replace(/^\d+x\s+/i, '').replace(/\bostritch\b/i, 'ostrich')
}

function indexTablePrices(index) {
  const byName = new Map()
  for (const { title, kind, header, name, start, qualities } of TABLES) {
    const page = index.find(title)
    if (!page) continue
    for (const [, body] of removerComentarios(page.wikitext).matchAll(/\{\|[^\n]*\n([\s\S]*?)\n\|\}/g)) {
      const [head, ...rows] = body.split(/^\|-.*$/m).filter((part) => part.trim())
      if (!header.test(head)) continue
      for (const row of rows) {
        const cells = [...row.matchAll(/^[|!]+([^\n]*)/gm)].map(([, cell]) =>
          cell.trim().replace(/^style="[^"]*"\s*\|\s*/i, ''))
        const itemName = tableItemName(cells[name] ?? '', title, cells[0])
        const prices = qualities.map((quality, i) => [quality, coinAmount(cells[start + i])])
        if (!itemName || prices.some(([, amount]) => !(amount > 0))) continue
        const key = nameKey(itemName)
        const matches = byName.get(key) ?? []
        matches.push({ page, kind, hasQuality: qualities[0] !== 'single', sellable: true, prices })
        byName.set(key, matches)
      }
    }
  }
  return byName
}

function comparableQuality(quality) {
  return quality === 'single' ? 'basic' : quality
}

function priceDifferences(published, evidence) {
  return evidence.prices.flatMap(([quality, amount]) => {
    const old = published.find((row) => comparableQuality(row.quality) === comparableQuality(quality))
    return old?.amount != null && old.amount !== amount ? [{ quality: old.quality, old: old.amount, wiki: amount }] : []
  })
}

export function ingestItemPrices(input, capture, olderCapture = {}) {
  const catalog = {
    ...input,
    manifest: { ...input.manifest },
    items: input.items.map((item) => ({ ...item })),
    itemPrices: [...input.itemPrices],
    sources: [...input.sources],
    fieldTraces: [...input.fieldTraces],
  }
  if (catalog.manifest.catalogVersion === 'mvp-0.8.6') catalog.manifest.catalogVersion = 'mvp-0.8.7'
  const pages = Object.values(capture.pages)
  const index = indexPages(pages.filter((page) => page.ns === 0))
  const foodTemplate = pages.find((page) => page.ns === 10 && page.title === 'Template:Sell prices')
  const foodMultipliers = foodTemplate && foodFactors(foodTemplate)
  const older = indexPages(Object.values(olderCapture.pages ?? {}).filter((page) => page.officialCaptured)
    .map((page) => ({ ...page, title: page.wikiTitle })))
  const tablePrices = indexTablePrices(index)
  const names = new Map(catalog.terms.map((term) => [term.id, term.nameEn]))
  const publishedByItem = Object.groupBy(input.itemPrices, (row) => row.itemId)
  const sources = new Set(catalog.sources.map((row) => row.id))
  const report = { added: [], missing: [], notSellable: [], divergences: [], tableDivergences: [], publishedFoodExceptions: [], matchedPublished: 0 }

  function registerSource(page, date) {
    const capturedAt = date.slice(0, 10)
    const title = page.title.replaceAll('_', ' ')
    const url = ARTICLE + encodeURIComponent(title.replaceAll(' ', '_')).replaceAll('%3A', ':')
    const reference = page.revid ?? capturedAt
    const sourceId = `wiki-price-${encodeURIComponent(nameKey(title).replaceAll(' ', '-'))}-${reference}`
    if (!sources.has(sourceId)) {
      catalog.sources.push({ id: sourceId, name: title, kind: 'wiki', url, capturedAt })
      sources.add(sourceId)
    }
    return sourceId
  }

  for (const item of catalog.items) {
    const name = names.get(item.termId)
    const title = wikiTitleOverrideForItem(item.id) ?? name
    if (!title) throw new Error(`Item sem nome: ${item.id}.`)
    const currentPage = index.resolve(title)
    const olderPage = currentPage ? undefined : older.resolve(title)
    const page = currentPage ?? olderPage
    const ficha = page ? infoboxEvidence(page, foodMultipliers) : { reason: 'no-page' }
    const table = tablePrices.get(nameKey(name)) ?? []
    const bestTable = table.find((entry) => entry.hasQuality) ?? table[0]
    const tableConflict = bestTable && table.some((entry) => priceDifferences(
      bestTable.prices.map(([quality, amount]) => ({ quality, amount })), entry,
    ).length)
    const evidence = ficha.page ? ficha : tableConflict ? null : bestTable
    const info = { itemId: item.id, name, title: evidence?.page.title ?? page?.title ?? null }
    const published = publishedByItem[item.id] ?? []
    for (const alternate of table) {
      if (alternate === evidence) continue
      const reference = evidence?.prices.map(([quality, amount]) => ({ quality, amount })) ?? published
      const differences = priceDifferences(reference, alternate)
      if (differences.length || evidence?.sellable === false) {
        report.tableDivergences.push({ ...info, table: alternate.page.title, differences })
      }
    }
    // A ficha nominal prevalece sobre tabelas de resumo; comparar o publicado com a melhor evidência.
    if (published.length) {
      if (ficha.kind === 'infobox food') {
        const informed = published.filter((row) => row.amountStatus === 'informed' && row.amount != null)
        const onlyBasic = informed.length === 1 && comparableQuality(informed[0].quality) === 'basic'
        const silver = priceDifferences(published, ficha).find((row) => row.quality === 'silver')
        if (onlyBasic || silver) report.publishedFoodExceptions.push({ ...info, onlyBasic, silver: silver ?? null })
      }
      if (evidence) {
        const differences = priceDifferences(published, evidence)
        if (differences.length || !evidence.sellable) report.divergences.push({ ...info, differences, sellable: evidence.sellable })
        else if (evidence.prices.some(([quality]) => published.some((row) => row.amount != null &&
          comparableQuality(row.quality) === comparableQuality(quality)))) report.matchedPublished++
      }
      continue
    }
    if (!evidence) {
      item.sellable = null
      report.missing.push({ ...info, reason: tableConflict ? 'conflicting-tables' : ficha.reason })
      continue
    }

    const { kind, prices, hasQuality, sellable, displayedQualities = [] } = evidence
    const capturedAt = (evidence.page === olderPage ? olderCapture : capture).capturedAt
    const sourceId = registerSource(evidence.page, capturedAt)
    const url = catalog.sources.find((source) => source.id === sourceId).url
    item.sellable = sellable
    item.hasQuality = hasQuality
    const fieldName = sellable ? 'sellPrice' : 'sellable'
    const trace = { entityKind: 'item', entityId: item.id, fieldName, sourceId }
    const traceIndex = catalog.fieldTraces.findIndex((row) =>
      row.entityKind === 'item' && row.entityId === item.id && row.fieldName === fieldName)
    if (traceIndex < 0) catalog.fieldTraces.push(trace)
    else catalog.fieldTraces[traceIndex] = { ...catalog.fieldTraces[traceIndex], sourceId }
    if (displayedQualities.length) {
      const templateId = registerSource(foodTemplate, capture.capturedAt)
      catalog.fieldTraces.push({ ...trace, fieldName: 'sellPriceFromFoodTemplate', sourceId: templateId })
    }
    for (const [quality, amount] of prices) {
      catalog.itemPrices.push({ itemId: item.id, quality, amount, amountStatus: 'informed', sourceId })
    }
    const outcome = sellable ? report.added : report.notSellable
    outcome.push({ ...info, kind, url, revision: evidence.page.revid ?? null, prices, hasQuality, displayedQualities })
  }
  return { catalog, report }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    catalog: { type: 'string' }, pages: { type: 'string' }, older: { type: 'string' }, report: { type: 'string' },
  } })
  if (!values.catalog || !values.pages || !values.report) {
    throw new Error('Uso: node scripts/ingest-item-prices.mjs --catalog <cópia> --pages <captura> [--older <captura antiga>] --report <relatório JSON>')
  }
  const published = realpathSync(fileURLToPath(new URL('../catalog/catalog.json', import.meta.url)))
  if (realpathSync(values.catalog) === published) throw new Error('Use uma cópia do catálogo publicado.')
  const raw = readFileSync(values.catalog, 'utf8')
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
  const { catalog, report } = ingestItemPrices(JSON.parse(raw), read(values.pages), values.older ? read(values.older) : undefined)
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const output = JSON.stringify(catalog, null, 2).replaceAll('\n', eol) + (raw.endsWith('\n') ? eol : '')
  if (raw !== output) writeFileSync(values.catalog, output)
  writeFileSync(values.report, `${JSON.stringify(report, null, 2)}\n`)
}
