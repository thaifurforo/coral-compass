import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { canonicalItemWikiRows } from './item-wiki-title-overrides.mjs'
import { typesMatch } from './wiki-item-type-utils.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const inputPath = process.argv[2]
if (!inputPath) {
  throw new Error('Uso: node scripts/convert-item-wiki-ficha-to-type-scrape.mjs <caminho/item-wiki-ficha.json>')
}

const ficha = JSON.parse(readFileSync(inputPath, 'utf8'))
const items = canonicalItemWikiRows(ficha.items ?? [], ficha.pages)
const entries = [...items.values()].map((row) => {
  const { wikiTitle } = row
  const officialTypes = Array.isArray(row.types) ? row.types : []
  const fandomTypes = Array.isArray(row.fandomTypes) ? row.fandomTypes : []
  const fandomCaptured = fandomTypes.length > 0
  const diverges =
    officialTypes.length > 0 &&
    fandomCaptured &&
    (fandomTypes.length === 0 || !typesMatch(officialTypes, fandomTypes))
  return {
    itemId: row.itemId,
    wikiTitle,
    types: officialTypes,
    officialTypes,
    fandomTypes,
    officialSnapshot: row.officialCaptured ? 'live' : null,
    officialCaptured: Boolean(row.officialCaptured && officialTypes.length > 0),
    fandomCaptured,
    diverges,
  }
})

const outDir = join(root, '.ingest')
mkdirSync(outDir, { recursive: true })
const outPath = join(outDir, 'item-type-wiki.json')
const payload = {
  capturedAt: ficha.capturedAt ?? '2026-12-27',
  notes:
    'Type da ficha oficial em coralisland.wiki (captura local via sessão autenticada). Convertido de item-wiki-ficha.json.',
  summary: {
    items: entries.length,
    withType: entries.filter((entry) => entry.types.length > 0).length,
    officialCaptured: entries.filter((entry) => entry.officialTypes.length > 0).length,
    fandomMiss: entries.filter((entry) => !entry.fandomCaptured).length,
    divergences: entries.filter((entry) => entry.diverges).length,
  },
  entries,
}
writeFileSync(outPath, `${JSON.stringify(payload, null, 2)}\n`)
console.log(JSON.stringify(payload.summary, null, 2))
console.log(`gravado em ${outPath}`)