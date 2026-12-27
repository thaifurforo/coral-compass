import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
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
const CAPTURED_AT = '2026-12-27'
const DELAY_MS = 120

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const sources = new Map(catalog.sources.map((source) => [source.id, source]))
const termsById = new Map(catalog.terms.map((term) => [term.id, term]))

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchWikitext(host, title) {
  const endpoint = `https://${host}/api.php`
  const url = new URL(endpoint)
  url.searchParams.set('action', 'parse')
  url.searchParams.set('page', title)
  url.searchParams.set('prop', 'wikitext')
  url.searchParams.set('format', 'json')
  const response = await fetch(url, {
    headers: {
      'User-Agent': 'CoralCompassIngest/1.0 (https://github.com/thaifurforo/coral-compass; catalog ingest)',
    },
    signal: AbortSignal.timeout(host === 'coralisland.wiki' ? 8_000 : 30_000),
  })
  if (!response.ok) {
    return { ok: false, status: response.status, wikitext: '' }
  }
  const data = await response.json()
  if (data.error) {
    return { ok: false, status: 0, wikitext: '', error: data.error }
  }
  return {
    ok: true,
    status: response.status,
    wikitext: data.parse?.wikitext?.['*'] ?? '',
  }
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

const entries = []
let officialBlocked = 0
let fandomMiss = 0
let skipOfficial = process.env.SKIP_OFFICIAL_WIKI === '1'
let officialFailures = 0

for (let index = 0; index < catalog.items.length; index += 1) {
  const item = catalog.items[index]
  const wikiTitle = resolveWikiTitle(item)
  let official = { ok: false, wikitext: '' }
  if (!skipOfficial) {
    official = await fetchWikitext('coralisland.wiki', wikiTitle)
    await sleep(DELAY_MS)
    if (!official.ok) {
      officialFailures += 1
      officialBlocked += 1
      if (officialFailures >= 5) {
        skipOfficial = true
        console.log('wiki preferida inacessível; continuando só com conferência Fandom')
      }
    }
  } else {
    officialBlocked += 1
  }
  const fandom = await fetchWikitext('coralisland.fandom.com', wikiTitle)
  await sleep(DELAY_MS)

  const officialTypes = official.ok ? parseTypesFromWikitext(official.wikitext) : []
  const fandomTypes = fandom.ok ? parseTypesFromWikitext(fandom.wikitext) : []
  if (!fandom.ok) {
    fandomMiss += 1
  }

  const officialKeys = officialTypes.map((value) => fold(value)).sort().join('|')
  const fandomKeys = fandomTypes.map((value) => fold(value)).sort().join('|')
  const diverges = official.ok && fandom.ok && officialKeys !== fandomKeys

  const preferredTypes = official.ok ? officialTypes : fandomTypes

  entries.push({
    itemId: item.id,
    wikiTitle,
    types: preferredTypes,
    officialTypes,
    fandomTypes,
    officialCaptured: official.ok,
    fandomCaptured: fandom.ok,
    diverges,
  })

  if ((index + 1) % 50 === 0) {
    console.log(`progresso ${index + 1}/${catalog.items.length}`)
  }
}

mkdirSync(outDir, { recursive: true })
const payload = {
  capturedAt: CAPTURED_AT,
  notes:
    'Tipos preferidos vêm da ficha em coralisland.wiki quando a API responde. A Fandom confere divergência. Sem resposta da wiki preferida, o scrape guarda os tipos da Fandom para republicação local.',
  summary: {
    items: catalog.items.length,
    withType: entries.filter((entry) => entry.types.length > 0).length,
    officialBlocked,
    fandomMiss,
    divergences: entries.filter((entry) => entry.diverges).length,
  },
  entries,
}

writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`)
console.log(JSON.stringify(payload.summary, null, 2))
console.log(`gravado em ${outPath}`)