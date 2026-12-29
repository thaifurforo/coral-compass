import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { canonicalMergedItemName, wikiTitleOverrideForItem } from './item-wiki-title-overrides.mjs'
import { applyGamePtBr, summarizePtBr } from './map-game-ptbr.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const catalogPath = join(root, 'catalog', 'catalog.json')
const catalogRoot = join(root, 'catalog')
const entriesPath = join(root, '.ingest', 'game-locres', 'entries.json')
const scrapePath = join(root, '.ingest', 't17-wiki-scrape.json')
const namesPath = join(root, '.ingest', 't17-scrape-names.json')
const CAPTURED_AT = '2026-12-26'
const CATALOG_VERSION = 'mvp-0.4.0'

const NAME_ALIASES = {
  'green lipped mussel': 'Green lip mussel',
  'solar core': 'Solar core',
  'solar fragment': 'Solar fragment',
  'weather conch': 'Weather conch',
  'dried sea mushroom': 'Sea mushroom chips',
}

const MACHINE_NAMES = new Set(
  [
    'Aging barrel',
    'Bee house',
    'Cheese press',
    'Keg',
    'Loom',
    'Mason jar',
    'Mayonnaise machine',
    'Oil press',
    'Tap',
    'Furnace',
    'Kiln',
    'Dehydrator',
    'Extractor',
    'Recycling machine',
    'Compost bin',
    'Slime of replication',
    'Slime of transmutation',
    'Solar panel',
    'Mushroom log',
    'Seed maker',
    'Yogurt machine',
  ].map((name) => name.toLocaleLowerCase('en')),
)

const MASTERIES = [
  { id: 'farming', nameEn: 'Farming' },
  { id: 'ranching', nameEn: 'Ranching' },
  { id: 'foraging', nameEn: 'Foraging' },
  { id: 'mining', nameEn: 'Mining' },
  { id: 'diving', nameEn: 'Diving' },
  { id: 'catching', nameEn: 'Catching' },
  { id: 'fishing', nameEn: 'Fishing' },
  { id: 'combat', nameEn: 'Combat' },
]

function fold(value) {
  return String(value).trim().replace(/[’']/g, "'").toLocaleLowerCase('en')
}

function slug(name) {
  return String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function wikiUrl(title) {
  return `https://coralisland.wiki/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/')}`
}

function canonicalName(name) {
  const alias = NAME_ALIASES[fold(name)]
  return alias || canonicalMergedItemName(String(name).trim())
}

function ensureSource(catalog, source) {
  if (!catalog.sources.some((entry) => entry.id === source.id)) {
    catalog.sources.push(source)
  }
  return source.id
}

function iconFor(termId, sourceId) {
  const assetPath = `icons/${termId}.png`
  if (existsSync(join(catalogRoot, assetPath))) {
    return {
      termId,
      assetPath,
      iconStatus: 'informed',
      sourceId,
    }
  }
  return {
    termId,
    iconStatus: 'missing',
    sourceId,
  }
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const entries = JSON.parse(readFileSync(entriesPath, 'utf8'))
const scrape = JSON.parse(readFileSync(scrapePath, 'utf8'))
const names = JSON.parse(readFileSync(namesPath, 'utf8')).map(canonicalName)
const scrapeByName = new Map(scrape.map((row) => [fold(canonicalName(row.name)), row]))
const scrapeByTitle = new Map(scrape.map((row) => [fold(row.name.replaceAll('_', ' ')), row]))

ensureSource(catalog, {
  id: 'wiki-crafting',
  name: 'Crafting',
  kind: 'wiki',
  url: 'https://coralisland.wiki/wiki/Crafting',
  capturedAt: CAPTURED_AT,
})
ensureSource(catalog, {
  id: 'fandom-dehydrator',
  name: 'Dehydrator (conferência Fandom)',
  kind: 'wiki',
  url: 'https://coralisland.fandom.com/wiki/Dehydrator',
  capturedAt: CAPTURED_AT,
})

const termsByName = new Map(catalog.terms.filter((term) => term.kind !== 'npc').map((term) => [fold(term.nameEn), term]))
const itemsById = new Map(catalog.items.map((item) => [item.id, item]))
const added = []

for (const rawName of names) {
  const nameEn = canonicalName(rawName)
  const existingTerm = termsByName.get(fold(nameEn))
  const overrideTitle = wikiTitleOverrideForItem(slug(nameEn))
  const wikiTitle = overrideTitle ?? nameEn
  const scraped = overrideTitle
    ? scrapeByTitle.get(fold(wikiTitle.replaceAll('_', ' ')))
    : scrapeByName.get(fold(nameEn))
  const pageExists = scraped && scraped.missing === false
  const sourceId = pageExists
    ? ensureSource(catalog, {
        id: `wiki-${slug(wikiTitle)}`,
        name: wikiTitle.replaceAll('_', ' '),
        kind: 'wiki',
        url: wikiUrl(wikiTitle),
        capturedAt: CAPTURED_AT,
      })
    : 'wiki-crafting'

  if (existingTerm) {
    if (!itemsById.has(existingTerm.id) && (existingTerm.kind === 'item' || existingTerm.kind === 'machine')) {
      const sell = scraped?.sell?.basic
      catalog.items.push({
        id: existingTerm.id,
        termId: existingTerm.id,
        sellable: typeof sell === 'number',
        hasQuality: false,
        museumDonatable: false,
      })
      itemsById.set(existingTerm.id, catalog.items[catalog.items.length - 1])
      if (typeof sell === 'number') {
        catalog.itemPrices.push({
          itemId: existingTerm.id,
          quality: 'single',
          amount: sell,
          amountStatus: 'informed',
          sourceId,
        })
      }
      if (!catalog.icons.some((icon) => icon.termId === existingTerm.id)) {
        catalog.icons.push(iconFor(existingTerm.id, sourceId))
      }
      added.push(existingTerm.id)
    }
    continue
  }

  const id = slug(nameEn)
  if (catalog.terms.some((term) => term.id === id) || itemsById.has(id)) {
    continue
  }

  const kind = MACHINE_NAMES.has(fold(nameEn)) ? 'machine' : 'item'
  const sell = scraped?.sell?.basic
  catalog.terms.push({
    id,
    kind,
    nameEn,
    namePtBr: null,
    ptBrStatus: 'unconfirmed',
    sourceId,
  })
  catalog.items.push({
    id,
    termId: id,
    sellable: typeof sell === 'number',
    hasQuality: false,
    museumDonatable: false,
  })
  if (typeof sell === 'number') {
    catalog.itemPrices.push({
      itemId: id,
      quality: 'single',
      amount: sell,
      amountStatus: 'informed',
      sourceId,
    })
    catalog.fieldTraces.push({
      entityKind: 'item',
      entityId: id,
      fieldName: 'sellPrice',
      sourceId,
    })
  }
  catalog.icons.push(iconFor(id, sourceId))
  catalog.fieldTraces.push({
    entityKind: kind,
    entityId: id,
    fieldName: 'nameEn',
    sourceId,
  })
  termsByName.set(fold(nameEn), catalog.terms[catalog.terms.length - 1])
  itemsById.set(id, catalog.items[catalog.items.length - 1])
  added.push(id)
}

for (const mastery of MASTERIES) {
  if (catalog.terms.some((term) => term.id === mastery.id)) {
    continue
  }
  catalog.terms.push({
    id: mastery.id,
    kind: 'mastery',
    nameEn: mastery.nameEn,
    namePtBr: null,
    ptBrStatus: 'unconfirmed',
    sourceId: 'wiki-crafting',
  })
}

catalog.machines = [...MACHINE_NAMES].map((name) => {
  const term = termsByName.get(name)
  return term ? { id: term.id, termId: term.id } : null
}).filter(Boolean)

catalog.masteries = MASTERIES.map((mastery) => ({ id: mastery.id, termId: mastery.id }))

catalog.items.sort((left, right) => left.id.localeCompare(right.id))

const withPtBr = applyGamePtBr(catalog, entries, CAPTURED_AT)
withPtBr.manifest = {
  catalogVersion: CATALOG_VERSION,
  generatedAt: CAPTURED_AT,
  notes:
    'Catálogo com itens de consulta e crafting. Nomes em pt-BR confirmados pelo Game.locres da instalação local do jogo.',
}

writeFileSync(catalogPath, `${JSON.stringify(withPtBr, null, 2)}\n`)
const summary = summarizePtBr(withPtBr.terms)
const unconfirmed = withPtBr.terms.filter((term) => term.ptBrStatus === 'unconfirmed').map((term) => `${term.id}:${term.nameEn}`)
console.log(
  JSON.stringify(
    {
      version: CATALOG_VERSION,
      added: added.length,
      items: withPtBr.items.length,
      terms: withPtBr.terms.length,
      machines: withPtBr.machines.length,
      confirmed: summary.confirmed,
      gameShowsEnglish: summary.gameShowsEnglish,
      unconfirmed: summary.unconfirmed,
      unconfirmedTerms: unconfirmed,
    },
    null,
    2,
  ),
)
