import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyGamePtBr, summarizePtBr } from './map-game-ptbr.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const catalogPath = join(root, 'catalog', 'catalog.json')
const entriesPath = join(root, '.ingest', 'game-locres', 'entries.json')
const capturedAt = '2026-12-26'
const catalogVersion = 'mvp-0.4.0'

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const entries = JSON.parse(readFileSync(entriesPath, 'utf8'))
const next = applyGamePtBr(catalog, entries, capturedAt)
next.manifest = {
  ...next.manifest,
  catalogVersion,
  generatedAt: capturedAt,
  notes:
    'Catálogo ampliado do MVP. Nomes em pt-BR confirmados pelo Game.locres da instalação local do jogo, inclusive os termos revisados à mão quando a chave automática não era única.',
}

writeFileSync(catalogPath, `${JSON.stringify(next, null, 2)}\n`)
const summary = summarizePtBr(next.terms)
console.log(
  `versão=${catalogVersion} confirmed=${summary.confirmed} game-shows-english=${summary.gameShowsEnglish} unconfirmed=${summary.unconfirmed}`,
)
