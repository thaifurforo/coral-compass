import { readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { applyGamePtBr, collectGamePtBrReview, summarizePtBr } from './map-game-ptbr.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const publishedPath = join(root, 'catalog', 'catalog.json')
const entriesPath = join(root, '.ingest', 'game-locres', 'entries.json')
const reportPath = join(root, '.ingest', 'game-ptbr-review.json')

const { values } = parseArgs({
  options: { catalog: { type: 'string' }, 'captured-at': { type: 'string' } },
})
const capturedAt = values['captured-at']

function isSameFile(left, right) {
  const [a, b] = [left, right].map((path) => statSync(path, { bigint: true }))
  return realpathSync(left) === realpathSync(right) || (a.dev === b.dev && a.ino === b.ino)
}

function isCalendarDate(value) {
  const date = new Date(value)
  return /^\d{4}-\d{2}-\d{2}$/.test(value ?? '') && !Number.isNaN(date.getTime())
    && date.toISOString().startsWith(value)
}

if (!values.catalog || isSameFile(values.catalog, publishedPath)) {
  throw new Error('Informe em --catalog uma cópia do catálogo. O catálogo publicado não é alterado por este comando.')
}
if (!isCalendarDate(capturedAt)) {
  throw new Error('Informe em --captured-at a data da captura, no formato AAAA-MM-DD.')
}

const catalog = JSON.parse(readFileSync(values.catalog, 'utf8'))
const entries = JSON.parse(readFileSync(entriesPath, 'utf8'))
const report = { capturedAt, ...collectGamePtBrReview(catalog, entries) }
writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)

const next = applyGamePtBr(catalog, entries, capturedAt)
writeFileSync(values.catalog, `${JSON.stringify(next, null, 2)}\n`)
console.log(
  JSON.stringify(
    {
      version: next.manifest.catalogVersion,
      ...summarizePtBr(next.terms),
      candidates: report.candidates.length,
      review: report.review.length,
      captureConflicts: report.captureConflicts.length,
    },
    null,
    2,
  ),
)
