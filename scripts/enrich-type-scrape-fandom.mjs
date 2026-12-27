import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseTypesFromWikitext, typesMatch } from './wiki-item-type-utils.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const scrapePath = join(root, '.ingest', 'item-type-wiki.json')
const DELAY_MS = Number(process.env.FANDOM_DELAY_MS || 80)

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function fetchFandomTypes(wikiTitle) {
  const endpoint = 'https://coralisland.fandom.com/api.php'
  const url = new URL(endpoint)
  url.searchParams.set('action', 'parse')
  url.searchParams.set('page', wikiTitle.replace(/_/g, ' '))
  url.searchParams.set('prop', 'wikitext')
  url.searchParams.set('format', 'json')
  let response = await fetch(url.toString(), {
    headers: { 'User-Agent': 'CoralCompassIngest/1.0 (https://github.com/thaifurforo/coral-compass)' },
  })
  if (!response.ok) {
    url.searchParams.set('page', wikiTitle)
    response = await fetch(url.toString(), {
      headers: { 'User-Agent': 'CoralCompassIngest/1.0' },
    })
  }
  if (!response.ok) {
    return { types: [], captured: false }
  }
  const data = await response.json()
  const wikitext = data.parse?.wikitext?.['*'] ?? ''
  return { types: parseTypesFromWikitext(wikitext), captured: true }
}

const scrape = JSON.parse(readFileSync(scrapePath, 'utf8'))
let updated = 0
for (const entry of scrape.entries) {
  if (entry.officialTypes.length === 0) {
    continue
  }
  if (entry.fandomCaptured && entry.fandomTypes.length > 0) {
    continue
  }
  await sleep(DELAY_MS)
  const fandom = await fetchFandomTypes(entry.wikiTitle)
  entry.fandomTypes = fandom.types
  entry.fandomCaptured = fandom.captured
  updated += 1
}

for (const entry of scrape.entries) {
  entry.diverges =
    entry.officialTypes.length > 0 &&
    entry.fandomCaptured &&
    (entry.fandomTypes.length === 0 || !typesMatch(entry.officialTypes, entry.fandomTypes))
}

scrape.summary.fandomMiss = scrape.entries.filter((entry) => !entry.fandomCaptured).length
scrape.summary.divergences = scrape.entries.filter((entry) => entry.diverges).length
writeFileSync(scrapePath, `${JSON.stringify(scrape, null, 2)}\n`)
console.log(JSON.stringify({ updated, summary: scrape.summary }, null, 2))