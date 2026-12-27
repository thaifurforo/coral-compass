import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { mapTermFromGameText } from './map-game-ptbr.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const catalogPath = join(root, 'catalog', 'catalog.json')
const catalogRoot = join(root, 'catalog')
const entriesPath = join(root, '.ingest', 'game-locres', 'entries.json')
const CAPTURED_AT = '2026-12-26'
const CATALOG_VERSION = 'mvp-0.6.1'
const QUALITIES = ['basic', 'bronze', 'silver', 'gold', 'osmium']

const BEACH_SHELLS = [
  {
    id: 'cockle',
    nameEn: 'Cockle',
    wikiTitle: 'Cockle',
    prices: [35, 40, 46, 53, 70],
  },
  {
    id: 'clam-shell',
    nameEn: 'Clam shell',
    wikiTitle: 'Clam_shell',
    prices: [20, 23, 26, 30, 40],
  },
  {
    id: 'flame-scallop',
    nameEn: 'Flame scallop',
    wikiTitle: 'Flame_scallop',
    prices: [20, 23, 26, 30, 40],
  },
  {
    id: 'junonia-shell',
    nameEn: 'Junonia shell',
    wikiTitle: 'Junonia_shell',
    prices: [25, 29, 33, 38, 50],
  },
  {
    id: 'murex',
    nameEn: 'Murex',
    wikiTitle: 'Murex',
    prices: [20, 23, 26, 30, 40],
  },
  {
    id: 'purple-cowry-shell',
    nameEn: 'Purple cowry shell',
    wikiTitle: 'Purple_cowry_shell',
    prices: [30, 35, 39, 45, 60],
  },
  {
    id: 'sunray-venus-shell',
    nameEn: 'Sunray venus shell',
    wikiTitle: 'Sunray_venus_shell',
    prices: [25, 29, 33, 38, 50],
  },
]

function wikiUrl(title) {
  return `https://coralisland.wiki/wiki/${title}`
}

function insertById(list, record, key = 'id') {
  const index = list.findIndex((entry) => entry[key].localeCompare(record[key]) > 0)
  if (index === -1) {
    list.push(record)
    return
  }
  list.splice(index, 0, record)
}

function upsertSource(sources, source) {
  const index = sources.findIndex((entry) => entry.id === source.id)
  if (index === -1) {
    const gameTextIndex = sources.findIndex((entry) => entry.id === 'game-text-coral-island')
    if (gameTextIndex === -1) {
      sources.push(source)
      return
    }
    sources.splice(gameTextIndex, 0, source)
    return
  }
  sources[index] = source
}

function hasTrace(traces, entityKind, entityId, fieldName) {
  return traces.some(
    (trace) =>
      trace.entityKind === entityKind && trace.entityId === entityId && trace.fieldName === fieldName,
  )
}

if (!existsSync(entriesPath)) {
  throw new Error('A leitura local do Game.locres precisa estar em .ingest/game-locres/entries.json.')
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const entries = JSON.parse(readFileSync(entriesPath, 'utf8'))

for (const shell of BEACH_SHELLS) {
  const iconPath = join(catalogRoot, 'icons', `${shell.id}.png`)
  if (!existsSync(iconPath)) {
    throw new Error(`Falta o ícone local de ${shell.id}.`)
  }

  const sourceId = `wiki-${shell.id}`
  upsertSource(catalog.sources, {
    id: sourceId,
    name: shell.nameEn,
    kind: 'wiki',
    url: wikiUrl(shell.wikiTitle),
    capturedAt: CAPTURED_AT,
  })

  const mapped = mapTermFromGameText({ kind: 'item', nameEn: shell.nameEn }, entries)
  if (!mapped) {
    throw new Error(`O Game.locres não confirmou o nome de ${shell.id}.`)
  }

  const term = {
    id: shell.id,
    kind: 'item',
    nameEn: shell.nameEn,
    namePtBr: mapped.namePtBr,
    ptBrStatus: mapped.ptBrStatus,
    sourceId: 'game-text-coral-island',
  }
  const termIndex = catalog.terms.findIndex((entry) => entry.id === shell.id)
  if (termIndex === -1) {
    catalog.terms.push(term)
  } else {
    catalog.terms[termIndex] = term
  }

  const item = {
    id: shell.id,
    termId: shell.id,
    sellable: true,
    hasQuality: true,
    museumDonatable: false,
  }
  const itemIndex = catalog.items.findIndex((entry) => entry.id === shell.id)
  if (itemIndex === -1) {
    insertById(catalog.items, item)
  } else {
    catalog.items[itemIndex] = item
  }

  catalog.itemPrices = catalog.itemPrices.filter((price) => price.itemId !== shell.id)
  for (const [index, quality] of QUALITIES.entries()) {
    catalog.itemPrices.push({
      itemId: shell.id,
      quality,
      amount: shell.prices[index],
      amountStatus: 'informed',
      sourceId,
    })
  }

  const icon = {
    termId: shell.id,
    assetPath: `icons/${shell.id}.png`,
    iconStatus: 'informed',
    sourceId,
  }
  const iconIndex = catalog.icons.findIndex((entry) => entry.termId === shell.id)
  if (iconIndex === -1) {
    catalog.icons.push(icon)
  } else {
    catalog.icons[iconIndex] = icon
  }

  if (!hasTrace(catalog.fieldTraces, 'item', shell.id, 'sellPrice')) {
    catalog.fieldTraces.push({
      entityKind: 'item',
      entityId: shell.id,
      fieldName: 'sellPrice',
      sourceId,
    })
  }
  if (!hasTrace(catalog.fieldTraces, 'term', shell.id, 'namePtBr')) {
    catalog.fieldTraces.push({
      entityKind: 'term',
      entityId: shell.id,
      fieldName: 'namePtBr',
      sourceId: 'game-text-coral-island',
    })
  }
}

const beetle = catalog.terms.find((term) => term.id === 'ground-beetle')
if (!beetle) {
  throw new Error('Falta o termo ground-beetle.')
}
const mappedBeetle = mapTermFromGameText(beetle, entries)
if (!mappedBeetle || mappedBeetle.namePtBr !== 'Carabídeo') {
  throw new Error('O Game.locres não confirmou Carabídeo para Ground beetle.')
}
beetle.namePtBr = mappedBeetle.namePtBr
beetle.ptBrStatus = mappedBeetle.ptBrStatus
beetle.sourceId = 'game-text-coral-island'

catalog.manifest = {
  ...catalog.manifest,
  catalogVersion: CATALOG_VERSION,
  generatedAt: CAPTURED_AT,
  notes:
    'Catálogo com itens de consulta e crafting, receitas do menu Criação e receitas de processamento. Nomes em pt-BR confirmados pelo Game.locres da instalação local do jogo.',
}

writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`)
console.log(`versão=${CATALOG_VERSION} itens=${catalog.items.length}`)
