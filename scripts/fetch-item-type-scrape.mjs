import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { extractOfficialFicha, fallbackTypesFromWikitext } from './wiki-item-ficha-utils.mjs'
import { connectOfficialWiki } from './wiki-chrome-session.mjs'
import {
  fold,
  parseTypesFromWikitext,
  wikiTitleFromName,
  wikiTitleFromOfficialUrl,
} from './wiki-item-type-utils.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const catalogPath = join(root, 'catalog', 'catalog.json')
const outDir = join(root, '.ingest')
const outPath = join(outDir, 'item-type-wiki.json')
const fichaPath = join(outDir, 'item-wiki-ficha.json')
const partialPath = join(outDir, 'item-wiki-ficha.partial.json')
const CAPTURED_AT = '2026-12-27'
const BATCH_SIZE = 40
const DELAY_MS = 700

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const sources = new Map(catalog.sources.map((source) => [source.id, source]))
const termsById = new Map(catalog.terms.map((term) => [term.id, term]))

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

function chunk(values, size) {
  const groups = []
  for (let index = 0; index < values.length; index += size) {
    groups.push(values.slice(index, index + size))
  }
  return groups
}

function wikiTitleForApi(title) {
  return String(title).replace(/_/g, ' ').trim()
}

function resolveWikiTitle(item) {
  const term = termsById.get(item.termId)
  if (!term) {
    return wikiTitleFromName(item.id)
  }
  const source = sources.get(term.sourceId)
  const fromUrl = wikiTitleFromOfficialUrl(source?.url)
  if (fromUrl) {
    return fromUrl
  }
  return wikiTitleFromName(term.nameEn)
}

function readWikitext(page) {
  return page?.revisions?.[0]?.slots?.main?.content ?? page?.revisions?.[0]?.slots?.main?.['*'] ?? ''
}

function indexQueryPages(query) {
  const pages = Array.isArray(query?.pages) ? query.pages : Object.values(query?.pages ?? {})
  const byTitle = new Map()
  for (const page of pages) {
    byTitle.set(fold(page.title), page)
  }

  const aliases = new Map()
  for (const entry of query?.normalized ?? []) {
    aliases.set(fold(entry.from), entry.to)
  }
  for (const entry of query?.redirects ?? []) {
    aliases.set(fold(entry.from), entry.to)
  }
  return { byTitle, aliases }
}

function resolveQueryPage(index, requestedTitle) {
  let title = wikiTitleForApi(requestedTitle)
  const seen = new Set()
  while (index.aliases.has(fold(title)) && !seen.has(fold(title))) {
    seen.add(fold(title))
    title = index.aliases.get(fold(title))
  }
  return index.byTitle.get(fold(title)) ?? null
}

function readPartial() {
  if (!existsSync(partialPath)) {
    return { capturedAt: CAPTURED_AT, officialPages: {}, officialHtml: {} }
  }
  const partial = JSON.parse(readFileSync(partialPath, 'utf8'))
  if (partial.capturedAt !== CAPTURED_AT) {
    return { capturedAt: CAPTURED_AT, officialPages: {}, officialHtml: {} }
  }
  return {
    capturedAt: CAPTURED_AT,
    officialPages: partial.officialPages ?? {},
    officialHtml: partial.officialHtml ?? {},
  }
}

function writePartial(partial) {
  mkdirSync(outDir, { recursive: true })
  writeFileSync(partialPath, `${JSON.stringify(partial)}\n`)
}

async function queryWikitextBatch(fetchJson, titles) {
  const params = new URLSearchParams({
    action: 'query',
    prop: 'revisions',
    rvprop: 'content',
    rvslots: 'main',
    redirects: '1',
    format: 'json',
    formatversion: '2',
    titles: titles.map(wikiTitleForApi).join('|'),
  })
  const data = await fetchJson(params)
  if (!data?.query) {
    throw new Error('A wiki não devolveu o lote de páginas pedido.')
  }
  const index = indexQueryPages(data.query)
  const result = new Map()
  for (const title of titles) {
    const page = resolveQueryPage(index, title)
    const missing = !page || page.missing === true || page.missing === ''
    result.set(title, {
      ok: !missing,
      missing,
      wikitext: missing ? '' : readWikitext(page),
    })
  }
  return result
}

async function fetchOfficialJson(page, search) {
  let lastError = null
  for (let attempt = 1; attempt <= 6; attempt += 1) {
    try {
      return await page.evaluate(async (query) => {
        const response = await fetch(`/w/api.php?${query}`, { credentials: 'include' })
        const text = await response.text()
        if (response.status === 403) {
          throw new Error('CLOUDFLARE_403')
        }
        if (!response.ok) {
          throw new Error(`wiki oficial HTTP ${response.status}`)
        }
        try {
          return JSON.parse(text)
        } catch {
          throw new Error(`wiki oficial devolveu HTML em vez de JSON: ${text.slice(0, 80)}`)
        }
      }, search)
    } catch (error) {
      lastError = error
      if (String(error?.message ?? error).includes('CLOUDFLARE_403')) {
        throw new Error('A wiki oficial voltou a bloquear a sessão do Chrome com HTTP 403. Passe pela verificação na janela e rode de novo.')
      }
      await sleep(DELAY_MS * attempt * 2)
    }
  }
  throw lastError
}

async function fetchOfficialBatches(page, titles, partial) {
  const collected = new Map()
  const pending = []
  for (const title of titles) {
    const cached = partial.officialPages[title]
    if (cached) {
      collected.set(title, cached)
    } else {
      pending.push(title)
    }
  }
  if (pending.length < titles.length) {
    console.log(`oficial cache ${titles.length - pending.length}/${titles.length}`)
  }
  const groups = chunk(pending, BATCH_SIZE)
  for (let index = 0; index < groups.length; index += 1) {
    const batch = groups[index]
    const fetched = await queryWikitextBatch((params) => fetchOfficialJson(page, params.toString()), batch)
    for (const [title, value] of fetched) {
      collected.set(title, value)
      partial.officialPages[title] = value
    }
    writePartial(partial)
    console.log(`oficial ${titles.length - pending.length + Math.min((index + 1) * BATCH_SIZE, pending.length)}/${titles.length}`)
    await sleep(DELAY_MS)
  }
  return collected
}

async function fetchOfficialRenderedPages(page, officialPages, titles, partial) {
  const collected = new Map()
  const captured = titles.filter((title) => officialPages.get(title)?.ok)
  for (let index = 0; index < captured.length; index += 1) {
    const title = captured[index]
    if (typeof partial.officialHtml[title] === 'string') {
      collected.set(title, { ok: true, html: partial.officialHtml[title] })
      continue
    }
    const params = new URLSearchParams({
      action: 'parse',
      page: wikiTitleForApi(title),
      prop: 'text',
      redirects: '1',
      format: 'json',
      formatversion: '2',
    })
    try {
      const data = await fetchOfficialJson(page, params.toString())
      const html = data?.parse?.text ?? ''
      collected.set(title, { ok: Boolean(html), html })
      if (html) {
        partial.officialHtml[title] = html
      }
    } catch (error) {
      if (String(error?.message ?? error).includes('403') || String(error?.message ?? error).includes('Cloudflare')) {
        writePartial(partial)
        throw error
      }
      console.log(`ficha ${title} falhou: ${error instanceof Error ? error.message : error}`)
      collected.set(title, { ok: false, html: '' })
    }
    if ((index + 1) % 20 === 0 || index + 1 === captured.length) {
      writePartial(partial)
      console.log(`ficha ${index + 1}/${captured.length}`)
    }
    await sleep(DELAY_MS)
  }
  writePartial(partial)
  return collected
}

async function fetchFandomBatches(titles) {
  const collected = new Map()
  const groups = chunk(titles, BATCH_SIZE)
  for (let index = 0; index < groups.length; index += 1) {
    const batch = groups[index]
    try {
      const fetched = await queryWikitextBatch(async (params) => {
        const response = await fetch(`https://coralisland.fandom.com/api.php?${params}`, {
          headers: {
            'User-Agent':
              'CoralCompassIngest/1.0 (https://github.com/thaifurforo/coral-compass; catalog ingest)',
          },
          signal: AbortSignal.timeout(30_000),
        })
        if (!response.ok) {
          throw new Error(`Fandom HTTP ${response.status}`)
        }
        return response.json()
      }, batch)
      for (const [title, value] of fetched) {
        collected.set(title, value)
      }
    } catch (error) {
      console.log(`Fandom lote ${index + 1} falhou: ${error instanceof Error ? error.message : error}`)
      for (const title of batch) {
        collected.set(title, { ok: false, missing: false, wikitext: '' })
      }
    }
    console.log(`fandom ${Math.min((index + 1) * BATCH_SIZE, titles.length)}/${titles.length}`)
    await sleep(DELAY_MS)
  }
  return collected
}

const items = catalog.items.map((item) => ({
  itemId: item.id,
  wikiTitle: resolveWikiTitle(item),
}))
const uniqueTitles = [...new Set(items.map((item) => item.wikiTitle))]
const partial = readPartial()

const officialSession = await connectOfficialWiki()
let officialPages
let officialRendered
try {
  officialPages = await fetchOfficialBatches(officialSession.page, uniqueTitles, partial)
  officialRendered = await fetchOfficialRenderedPages(
    officialSession.page,
    officialPages,
    uniqueTitles,
    partial,
  )
} finally {
  await officialSession.browser.close()
}

const fandomPages = await fetchFandomBatches(uniqueTitles)

const pages = []
for (const title of uniqueTitles) {
  const official = officialPages.get(title) ?? { ok: false, missing: true, wikitext: '' }
  const rendered = officialRendered.get(title) ?? { ok: false, html: '' }
  const ficha = official.ok
    ? extractOfficialFicha({ wikitext: official.wikitext, html: rendered.html })
    : null
  pages.push({
    wikiTitle: title,
    officialCaptured: official.ok,
    officialMissing: Boolean(official.missing),
    renderedCaptured: Boolean(rendered.ok),
    wikitext: official.wikitext,
    ficha,
  })
}

const pagesByTitle = new Map(pages.map((page) => [page.wikiTitle, page]))
const entries = []
let officialBlocked = 0
let fandomMiss = 0

for (const item of items) {
  const official = officialPages.get(item.wikiTitle) ?? { ok: false, wikitext: '' }
  const fandom = fandomPages.get(item.wikiTitle) ?? { ok: false, wikitext: '' }
  const page = pagesByTitle.get(item.wikiTitle)
  if (!official.ok) {
    officialBlocked += 1
  }
  if (!fandom.ok) {
    fandomMiss += 1
  }

  const officialTypes = !official.ok
    ? []
    : page?.ficha?.types?.length
      ? page.ficha.types
      : fallbackTypesFromWikitext(official.wikitext)
  const fandomTypes = fandom.ok ? parseTypesFromWikitext(fandom.wikitext) : []
  const officialKeys = officialTypes.map((value) => fold(value)).sort().join('|')
  const fandomKeys = fandomTypes.map((value) => fold(value)).sort().join('|')
  const diverges = official.ok && fandom.ok && officialKeys !== fandomKeys
  const preferredTypes = official.ok ? officialTypes : []

  entries.push({
    itemId: item.itemId,
    wikiTitle: item.wikiTitle,
    types: preferredTypes,
    officialTypes,
    fandomTypes,
    officialCaptured: official.ok,
    fandomCaptured: fandom.ok,
    diverges,
  })
}

mkdirSync(outDir, { recursive: true })
const typePayload = {
  capturedAt: CAPTURED_AT,
  notes:
    'Tipos preferidos vêm do campo Type da ficha renderizada em coralisland.wiki, lida na sessão autenticada do Chrome. A Fandom confere divergência. Item sem Type na ficha oficial fica sem tipo. A ficha completa fica em .ingest/item-wiki-ficha.json.',
  summary: {
    items: catalog.items.length,
    withType: entries.filter((entry) => entry.types.length > 0).length,
    officialMissing: officialBlocked,
    fandomMiss,
    divergences: entries.filter((entry) => entry.diverges).length,
  },
  entries,
}
const fichaPayload = {
  capturedAt: CAPTURED_AT,
  source: 'https://coralisland.wiki',
  notes:
    'Cópia local da ficha oficial. Guarda wikitext, Type, preços de venda, restore, unlock, growth time, season, How to obtain e Gifting. Não entra no catálogo publicado enquanto o aplicativo não usar esses campos.',
  summary: {
    pages: pages.length,
    captured: pages.filter((page) => page.officialCaptured).length,
    missing: pages.filter((page) => !page.officialCaptured).length,
    withType: pages.filter((page) => page.ficha?.types?.length).length,
    withSell: pages.filter((page) => Object.keys(page.ficha?.sellPrices ?? {}).length > 0).length,
    withHowToObtain: pages.filter((page) => page.ficha?.howToObtain).length,
    withGifting: pages.filter((page) => {
      const gift = page.ficha?.gifting
      return Boolean(gift && (gift.wikitext || gift.love.length || gift.like.length || gift.hate.length))
    }).length,
  },
  pages,
  items: items.map((item) => {
    const page = pagesByTitle.get(item.wikiTitle)
    return {
      itemId: item.itemId,
      wikiTitle: item.wikiTitle,
      officialCaptured: Boolean(page?.officialCaptured),
      types: page?.ficha?.types ?? [],
      sellPrices: page?.ficha?.sellPrices ?? {},
      restore: page?.ficha?.restore ?? null,
      unlockRequirements: page?.ficha?.unlockRequirements ?? null,
      growthTime: page?.ficha?.growthTime ?? null,
      season: page?.ficha?.season ?? null,
      howToObtain: page?.ficha?.howToObtain ?? null,
      gifting: page?.ficha?.gifting ?? null,
    }
  }),
}

writeFileSync(outPath, `${JSON.stringify(typePayload, null, 2)}\n`)
writeFileSync(fichaPath, `${JSON.stringify(fichaPayload, null, 2)}\n`)
console.log(JSON.stringify({ types: typePayload.summary, ficha: fichaPayload.summary }, null, 2))
console.log(`gravado em ${outPath}`)
console.log(`gravado em ${fichaPath}`)
