import { readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { basename, dirname, join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { wikiTitleOverrideForItem } from './item-wiki-title-overrides.mjs'
import { parseFirstInfobox, wikiPlainText } from './wiki-item-ficha-utils.mjs'
import { removerComentarios } from './wiki-capture-utils.mjs'

const QUALITIES = ['basic', 'bronze', 'silver', 'gold', 'osmium']
const ITEM_INFOBOXES = new Set(['infobox item', 'infobox food', 'infobox scavenge', 'infobox caught'])
const ARTICLE = 'https://coralisland.wiki/wiki/'

function capturePages(capture, label) {
  const date = capture?.capturedAt
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(date) || !Number.isFinite(Date.parse(date)) ||
      !capture.pages || typeof capture.pages !== 'object') {
    throw new Error(`${label} inválida: falta data ou conjunto de páginas.`)
  }
  const pages = Object.values(capture.pages)
  if (!pages.length || pages.some((page) => !page || typeof page !== 'object' || Array.isArray(page))) {
    throw new Error(`${label} vazia ou malformada.`)
  }
  return pages
}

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

function priceFactors(template, branch) {
  const text = removerComentarios(template?.wikitext)
    .split(/^\s*\|(?=Food\s*=|#default\s*=)/m).find((block) => block.startsWith(branch)) ?? ''
  return new Map([...text.matchAll(/\|(Bronze|Silver|Gold|Osmium)\|[BSGO]\s*=\s*\{\{formatnum:\{\{#expr:\{\{\{2\|\}\}\}\*(\d+)(?:\.(\d{1,2}))?\s*round0\b/g)]
    .map(([, quality, whole, fraction = '']) => [quality.toLowerCase(), Number(whole) * 100 + Number(fraction.padEnd(2, '0'))]))
}

function displayedPrice(base, factor) {
  // Preços de venda ingeridos são positivos: somar 50 faz a metade ir para longe de zero.
  const amount = Number((BigInt(base) * BigInt(factor) + 50n) / 100n)
  if (!Number.isSafeInteger(amount)) throw new Error('Preço exibido fora do intervalo de inteiros seguros.')
  return amount
}

function infoboxEvidence(page, foodMultipliers, standardModels) {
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
    return [[quality, displayedPrice(base, foodMultipliers.get(quality))]]
  })
  const renderedPrices = base > 0 && (kind === 'infobox scavenge' || params.diff_quality === '1')
    ? (standardModels.get(kind) ?? []).flatMap(([quality, factor]) =>
      params[quality] ? [] : [[quality, displayedPrice(base, factor)]])
    : []
  const hasQuality = upper.length > 0 || renderedPrices.length > 0 || params.diff_quality === '1' || kind === 'infobox food'
  // Esses dois modelos renderizam o literal sell=0 como Unsellable.
  const unsellable = /^(?:unsellable|cannot be sold|not sellable)$/i.test(params.sell ?? '')
  const zeroMeansUnsellable = ['infobox item', 'infobox caught'].includes(kind) && params.sell === '0'
  const forbidden = (unsellable || zeroMeansUnsellable) && upper.length === 0
  if (forbidden) return { page, kind, hasQuality, sellable: false, prices: [] }
  if (!(base > 0) && !upper.length) {
    return { reason: params.sell?.trim() ? 'non-numeric-price' : 'no-price', qualityInformed: params.diff_quality === '1' }
  }
  const prices = [...(base > 0 ? [[hasQuality ? 'basic' : 'single', base]] : []), ...upper]
  return { page, kind, hasQuality, sellable: true, prices, displayedQualities, renderedPrices }
}

// Colunas verificadas por título e cabeçalho; nunca ler preço de compra, insumo ou fórmula de grupo.
const TABLES = [
  { title: 'Forageable', kind: 'tabela Ocean Forageable', header: /!Season\s*\n!Basic Price[\s\S]*StarBronze[\s\S]*StarSilver[\s\S]*StarGold[\s\S]*StarOsmium/, name: 1, start: 3, qualities: QUALITIES },
  { title: 'Monster Loot', kind: 'tabela Monster Loot', header: /!Used in crafting\?\s*\n!'''Sell Price'''/, name: 1, start: 4, qualities: ['single'] },
  { title: 'Recycling Center', kind: 'tabela Recycling Center', header: /!Reward\s*\n!.*\|Sell price/i, name: 1, start: 2, qualities: ['single'] },
  { title: 'Artisan Equipment', kind: 'tabela Artisan Equipment', header: /!\s*Ingredient\s*\n!\s*Processing Time\s*\n!\s*(?:Basic )?Item Price/i, name: 0, start: 3, qualities: ['single'],
    // Variantes -a a -d no texto do jogo: item_41355, 41178, 41359, 41337, 41028 e 42011, na ordem abaixo.
    qualityNames: new Set(['fermented buffalo cheese wheel', 'fermented goat cheese wheel', 'large century ostrich egg',
      'large ostrich mayonnaise', 'syrup', 'wool cloth']),
  },
  { title: 'Insect', kind: 'tabela Insect: insetos', header: /Basic <br> Price[\s\S]*StarBronze[\s\S]*StarSilver[\s\S]*StarGold[\s\S]*StarOsmium/, name: 1, start: 2, qualities: QUALITIES },
  { title: 'Insect', kind: 'tabela Insect: pratos', header: /!Restores\s*\n!.*\|Sell Price[\s\S]*StarBronze[\s\S]*StarSilver[\s\S]*StarGold[\s\S]*StarOsmium/, name: 1, start: 5, qualities: QUALITIES },
]

function tableItemName(cell, title, firstCell, ingredient) {
  // A linha tem um erro no nome; a imagem da própria linha traz a grafia correta.
  if (title === 'Insect' && nameKey(cell) === 'cecropia catterpillar' &&
      /^\{\{iconNew\|\d*Cecropia Caterpillar\.png\}\}$/i.test(firstCell)) return 'Cecropia caterpillar'
  if (title !== 'Artisan Equipment') return wikiPlainText(cell)
  const icon = cell.match(/^\{\{IconNoLink\|([^|]+)\|[^|]+\|([^}]+)\}\}$/i)
  if (!icon) return ''
  // A linha difere do queijo comum pelo arquivo e pelo insumo Goat Cheese Wheel Good.
  if (nameKey(icon[1]) === 'fermented goat cheese wheel.png') return 'Fermented goat cheese wheel'
  // A ficha Cotton cloth identifica Cotton como insumo do Loom; a mesma linha chama o produto de Cloth.
  if (nameKey(icon[2]) === 'cloth' && nameKey(icon[1]) === 'cloth.png' && /^\{\{cost\|cotton=cotton\}\}$/i.test(ingredient)) {
    return 'Cotton cloth'
  }
  return icon[2].trim().replace(/^\d+x\s+/i, '').replace(/\bostritch\b/i, 'ostrich')
}

function indexTablePrices(index) {
  const byName = new Map()
  for (const { title, kind, header, name, start, qualities, qualityNames } of TABLES) {
    const page = index.find(title)
    if (!page) continue
    for (const [, body] of removerComentarios(page.wikitext).matchAll(/\{\|[^\n]*\n([\s\S]*?)\n\|\}/g)) {
      const [head, ...rows] = body.split(/^\|-.*$/m).filter((part) => part.trim())
      if (!header.test(head)) continue
      const basicColumn = qualities.length > 1 || /^!\s*Basic Item Price\s*$/im.test(head)
      for (const row of rows) {
        const cells = [...row.matchAll(/^[|!]+([^\n]*)/gm)].map(([, cell]) =>
          cell.trim().replace(/^style="[^"]*"\s*\|\s*/i, ''))
        const itemName = tableItemName(cells[name] ?? '', title, cells[0], cells[1])
        if (!itemName) continue
        const key = nameKey(itemName)
        const declaresBasic = basicColumn || Boolean(qualityNames?.has(key))
        const prices = (declaresBasic && qualities[0] === 'single' ? ['basic'] : qualities)
          .map((quality, i) => [quality, coinAmount(cells[start + i])])
          .filter(([, amount]) => amount > 0)
        if (!prices.length) continue
        const matches = byName.get(key) ?? []
        matches.push({ page, kind, hasQuality: declaresBasic, sellable: true, prices })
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

function priceEvidence(ficha, tables) {
  const single = ficha.prices?.find(([quality]) => quality === 'single')?.[1]
  const confirmedBasic = tables.find((table) => table.hasQuality &&
    table.prices.some(([quality, amount]) => quality === 'basic' && amount === single))
  const hasQuality = Boolean(ficha.hasQuality || ficha.qualityInformed || confirmedBasic ||
    (single === undefined && tables.some((table) => table.hasQuality)))
  const primary = confirmedBasic ?? (ficha.page ? ficha : tables.find((table) => table.hasQuality === hasQuality))
  const articlePrices = new Map((ficha.prices ?? []).map(([quality, amount]) => [
    confirmedBasic ? 'basic' : quality, { amount, source: confirmedBasic ?? ficha },
  ]))
  const reference = new Map([...articlePrices].map(([quality, price]) => [comparableQuality(quality), price]))
  const rendered = new Map(ficha.renderedPrices)
  for (const [quality, amount] of rendered) reference.set(quality, { amount, source: ficha })
  const tablePrices = new Map()
  const conflicts = new Set()
  const tableDivergences = []

  for (const table of tables) {
    const differences = []
    for (const [quality, amount] of table.prices) {
      const candidate = tablePrices.get(quality)
      const prior = reference.get(comparableQuality(quality)) ?? candidate
      if (prior && prior.amount !== amount) {
        differences.push({ quality, old: prior.amount, wiki: amount, source: prior.source.page.title })
      }

      if (!candidate) tablePrices.set(quality, { amount, source: table })
      else if (candidate.amount !== amount) conflicts.add(quality)
    }
    if (differences.length || ficha.sellable === false) tableDivergences.push({ table: table.page.title, differences })
  }

  if (ficha.sellable === false) return { evidence: ficha, hasQuality: ficha.hasQuality, tableDivergences }
  const selected = (hasQuality ? QUALITIES : ['single']).flatMap((quality) => {
    const price = articlePrices.get(quality) ?? (rendered.has(quality) || conflicts.has(quality) ? undefined : tablePrices.get(quality))
    return price ? [[quality, price]] : []
  })
  const missingReason = conflicts.size ? 'conflicting-tables'
    : hasQuality && tablePrices.has('single') ? 'quality-not-specified' : ficha.reason
  if (!selected.length) return { hasQuality, tableDivergences, missingReason }

  return {
    evidence: { ...primary, hasQuality, prices: selected.map(([quality, { amount }]) => [quality, amount]),
      priceSources: new Map(selected.map(([quality, { source }]) => [quality, source])) },
    hasQuality, confirmedBasic, tableDivergences,
  }
}

export function ingestItemPrices(input, capture, olderCapture) {
  const pages = capturePages(capture, 'Captura principal')
  if (pages.some((page) => !Number.isInteger(page.ns) || typeof page.title !== 'string' || !page.title.trim() ||
      typeof page.wikitext !== 'string') || !pages.some((page) => page.ns === 0 && page.wikitext.trim())) {
    throw new Error('Captura principal inválida: são necessárias páginas válidas e ao menos um artigo com texto.')
  }
  const olderPages = olderCapture === undefined ? [] : capturePages(olderCapture, 'Captura antiga')
  const capturedOlderPages = olderPages.filter((page) => page.officialCaptured === true)
  if (olderCapture !== undefined && (!capturedOlderPages.some((page) => typeof page.wikitext === 'string' && page.wikitext.trim()) ||
      capturedOlderPages.some((page) => typeof page.wikiTitle !== 'string' || !page.wikiTitle.trim() || typeof page.wikitext !== 'string'))) {
    throw new Error('Captura antiga inválida: são necessárias páginas oficiais com título e texto.')
  }

  const catalog = {
    ...input,
    manifest: { ...input.manifest },
    items: input.items.map((item) => ({ ...item })),
    itemPrices: [...input.itemPrices],
    sources: [...input.sources],
    fieldTraces: [...input.fieldTraces],
  }
  if (catalog.manifest.catalogVersion === 'mvp-0.8.6') catalog.manifest.catalogVersion = 'mvp-0.8.7'
  const index = indexPages(pages.filter((page) => page.ns === 0))
  const templates = new Map(pages.filter((page) => page.ns === 10).map((page) => [page.title.toLowerCase(), page]))
  const foodTemplate = templates.get('template:sell prices')
  const foodMultipliers = foodTemplate && priceFactors(foodTemplate, 'Food')
  if (foodMultipliers && foodMultipliers.size !== QUALITIES.length - 1) {
    throw new Error('Modelo Template:Sell prices sem a regra Food esperada.')
  }
  const standardFactors = priceFactors(foodTemplate, '#default')
  const standardModels = new Map()
  // Quando o modelo oficial coincide com a RF-02, a ficha já representa essas qualidades via cálculo no Service.
  for (const kind of ['infobox item', 'infobox scavenge']) {
    const text = removerComentarios(templates.get(`template:${kind}`)?.wikitext)
    const prices = [['bronze', 115, 'B'], ['silver', 130, 'S'], ['gold', 150, 'G'], ['osmium', 200, 'O']]
      .filter(([quality, factor, key]) => standardFactors.get(quality) === factor &&
        text.includes(`{{Sell prices|${key}|{{{sell|}}}}}`))
    standardModels.set(kind, prices)
  }
  const older = indexPages(capturedOlderPages.map((page) => ({ ...page, title: page.wikiTitle })))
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

  function recordTrace(entityId, fieldName, sourceId) {
    const trace = { entityKind: 'item', entityId, fieldName, sourceId }
    const index = catalog.fieldTraces.findIndex((row) =>
      row.entityKind === 'item' && row.entityId === entityId && row.fieldName === fieldName)
    if (index < 0) catalog.fieldTraces.push(trace)
    else catalog.fieldTraces[index] = { ...catalog.fieldTraces[index], sourceId }
  }

  for (const item of catalog.items) {
    const name = names.get(item.termId)
    const title = wikiTitleOverrideForItem(item.id) ?? name
    if (!title) throw new Error(`Item sem nome: ${item.id}.`)
    const currentPage = index.resolve(title)
    const olderPage = currentPage ? undefined : older.resolve(title)
    const page = currentPage ?? olderPage
    const ficha = page ? infoboxEvidence(page, foodMultipliers, standardModels) : { reason: 'no-page' }
    const table = tablePrices.get(nameKey(name)) ?? []
    const { evidence, confirmedBasic, hasQuality, tableDivergences, missingReason } = priceEvidence(ficha, table)
    const info = { itemId: item.id, name, title: evidence?.page.title ?? page?.title ?? null }
    const published = publishedByItem[item.id] ?? []
    report.tableDivergences.push(...tableDivergences.map((entry) => ({ ...info, ...entry })))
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
      if (hasQuality) item.hasQuality = true
      if (ficha.qualityInformed) {
        recordTrace(item.id, 'hasQuality', registerSource(page, (olderPage ? olderCapture : capture).capturedAt))
      }
      report.missing.push({ ...info, reason: missingReason })
      continue
    }

    const { kind, prices, sellable, displayedQualities = [], priceSources } = evidence
    const capturedAt = (evidence.page === olderPage ? olderCapture : capture).capturedAt
    const sourceId = registerSource(evidence.page, capturedAt)
    const url = catalog.sources.find((source) => source.id === sourceId).url
    item.sellable = sellable
    item.hasQuality = hasQuality
    recordTrace(item.id, sellable ? 'sellPrice' : 'sellable', sourceId)
    if (confirmedBasic) recordTrace(item.id, 'hasQuality', sourceId)
    if (ficha.qualityInformed) {
      recordTrace(item.id, 'hasQuality', registerSource(page, (olderPage ? olderCapture : capture).capturedAt))
    }
    if (displayedQualities.length) {
      const templateId = registerSource(foodTemplate, capture.capturedAt)
      recordTrace(item.id, 'sellPriceFromFoodTemplate', templateId)
    }
    for (const [quality, amount] of prices) {
      const pricePage = priceSources.get(quality).page
      const priceSourceId = pricePage === evidence.page ? sourceId
        : registerSource(pricePage, (pricePage === olderPage ? olderCapture : capture).capturedAt)
      catalog.itemPrices.push({ itemId: item.id, quality, amount, amountStatus: 'informed', sourceId: priceSourceId })
    }
    const outcome = sellable ? report.added : report.notSellable
    outcome.push({ ...info, kind, url, revision: evidence.page.revid ?? null, prices, hasQuality, displayedQualities })
  }
  return { catalog, report }
}

function destination(path) {
  const absolute = resolve(path)
  const info = statSync(absolute, { bigint: true, throwIfNoEntry: false })
  const resolved = info ? realpathSync(absolute) : join(realpathSync(dirname(absolute)), basename(absolute))
  return { resolved, info }
}

function sameFile(left, right) {
  return left.resolved === right.resolved || (left.info && right.info &&
    left.info.dev === right.info.dev && left.info.ino === right.info.ino)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { values } = parseArgs({ options: {
    catalog: { type: 'string' }, pages: { type: 'string' }, older: { type: 'string' }, report: { type: 'string' },
  } })
  if (!values.catalog || !values.pages || !values.report) {
    throw new Error('Uso: node scripts/ingest-item-prices.mjs --catalog <cópia> --pages <captura> [--older <captura antiga>] --report <relatório JSON>')
  }
  const published = destination(fileURLToPath(new URL('../catalog/catalog.json', import.meta.url)))
  const copy = destination(values.catalog)
  const captures = [values.pages, values.older].filter(Boolean).map(destination)
  const reportFile = destination(values.report)
  if ([published, copy, ...captures].some((file) => sameFile(file, reportFile))) {
    throw new Error('O destino do relatório precisa ser distinto do catálogo e das capturas.')
  }
  if ([published, ...captures].some((file) => sameFile(file, copy))) {
    throw new Error('Use uma cópia do catálogo distinta do catálogo publicado e das capturas.')
  }
  const raw = readFileSync(copy.resolved, 'utf8')
  const read = (file) => JSON.parse(readFileSync(file, 'utf8'))
  const { catalog, report } = ingestItemPrices(JSON.parse(raw), read(values.pages), values.older ? read(values.older) : undefined)
  const eol = raw.includes('\r\n') ? '\r\n' : '\n'
  const output = JSON.stringify(catalog, null, 2).replaceAll('\n', eol) + (raw.endsWith('\n') ? eol : '')
  if (raw !== output) writeFileSync(copy.resolved, output)
  writeFileSync(reportFile.resolved, `${JSON.stringify(report, null, 2)}\n`)
}
