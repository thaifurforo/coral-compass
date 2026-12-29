import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { canonicalMergedItemName } from './item-wiki-title-overrides.mjs'
import { applyGamePtBr, restorePublishedPtBr, summarizePtBr } from './map-game-ptbr.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const catalogPath = join(root, 'catalog', 'catalog.json')
const catalogRoot = join(root, 'catalog')
const entriesPath = join(root, '.ingest', 'game-locres', 'entries.json')
const craftingPath = join(root, '.ingest', 'crafting-wiki.json')
const CAPTURED_AT = '2026-12-26'
const CATALOG_VERSION = 'mvp-0.5.0'

const NAME_ALIASES = {
  'green lipped mussel': 'Green lip mussel',
  'green lip mussel': 'Green lip mussel',
  'solar core': 'Solar core',
  'solar fragment': 'Solar fragment',
  'weather conch': 'Weather conch',
  'any dried scavengable': 'Any dried scavengeable',
  'any dried scavengeable': 'Any dried scavengeable',
}

const GROUP_DEFS = {
  'any flower': {
    id: 'any-flower',
    nameEn: 'Any flower',
    members: [
      'Blue dahlia',
      'Bluebell blossom',
      'Cactus',
      'Cotton',
      'Daisy',
      'Fairy rose',
      'Gardenia',
      'Helixpur blossom',
      'Iris',
      'Lily',
      'Marinethorn blossom',
      'Orchid',
      'Peony',
      'Petalia',
      'Poppy',
      'Rose',
      'Snowdrop',
      'Sunflower',
      'Canola',
      'Cosmo',
      'Daffodil',
      'Hibiscus',
      'Jepun',
      'Larkspur',
      'Lotus',
      'Pansy',
      'Rafflesia',
      'Titan arum',
      'Tulip',
      'Violet',
      'White hibiscus',
    ],
  },
  'any ore': {
    id: 'any-ore',
    nameEn: 'Any ore',
    members: ['Bronze ore', 'Silver ore', 'Gold ore', 'Osmium ore'],
  },
  'any tree seed': {
    id: 'any-tree-seed',
    nameEn: 'Any tree seed',
    members: ['Maple seeds', 'Oak seeds', 'Poplar seeds', 'Mahogany seeds', 'Mushroom tree seeds'],
  },
  'any sea scavengeable': {
    id: 'any-sea-scavengeable',
    nameEn: 'Any sea scavengeable',
    members: [
      'Steamer clam',
      'Blood clam',
      'Jackknife clam',
      'Pacific oyster',
      'Mediterranean scallop',
      'Arame',
      'Cherrystone clam',
      'Gooseneck barnacle',
      'Zebra mussel',
      'Blue mussel',
      'Eastern oyster',
      'Belon oyster',
      'Calico scallop',
      'Purple urchin',
      'Razor clam',
      'Green lip mussel',
      'Kumamoto oyster',
      'Bay scallop',
      'Patagonian scallop',
      'Kombu',
      'Sea lettuce',
      'Green sea urchin',
      'Quahog',
      'Geoduck',
      'Horse mussel',
      'Olympia oyster',
      'Queen scallop',
      'King scallop',
      'Sea grapes',
      'Red sea urchin',
      'Heart urchin',
      'Sea salt',
      'Sea mushroom',
      'Amber pen shell',
      'Duck mussel',
      'Black sea urchin',
      'Seaweed',
    ],
  },
  'any dried scavengeable': {
    id: 'any-dried-scavengeable',
    nameEn: 'Any Dried Scavengeables',
    members: [
      'Dried amber pen shell',
      'Dried bay scallop',
      'Dried belon oyster',
      'Dried black sea urchin',
      'Dried blood clam',
      'Dried blue mussel',
      'Dried blue oyster',
      'Dried calico scallop',
      'Dried cherrystone clam',
      'Dried duck mussel',
      'Dried eastern oyster',
      'Dried geoduck',
      'Dried gooseneck barnacle',
      'Dried green lip mussel',
      'Dried green sea urchin',
      'Dried heart urchin',
      'Dried horse mussel',
      'Dried jackknife clam',
      'Dried king scallop',
      'Dried kumamoto oyster',
      'Dried mediterranean scallop',
      'Dried olympia oyster',
      'Dried pacific oyster',
      'Dried patagonian scallop',
      'Dried purple urchin',
      'Dried quahog',
      'Dried queen scallop',
      'Dried razor clam',
      'Dried red sea urchin',
      'Dried steamer clam',
      'Dried zebra mussel',
      'Sea mushroom chips',
      'Arame chips',
      'Kombu chips',
      'Sea grapes chips',
      'Sea lettuce chips',
      'Seaweed chips',
    ],
  },
  'any fish': { id: 'any-fish' },
  'any insect': { id: 'any-insect' },
  'any honey': { id: 'any-honey' },
}

const UNLOCK_OVERRIDES = {
  'bee house': {
    kind: 'mastery',
    masteryId: 'catching',
    level: 3,
    text: 'Catching level 3',
  },
}

const EXTRA_RECIPES = [
  {
    name: 'Aging barrel',
    ingredientText: 'Hardwood × 25 Osmium bar × 2 Resin × 1',
    source: 'Farming level 10',
    outputQuantity: 1,
  },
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
  const trimmed = String(name)
    .replace(/\s*[×x]\s*\d+\s*$/i, '')
    .trim()
  return NAME_ALIASES[fold(trimmed)] || canonicalMergedItemName(trimmed)
}

function parseYield(name) {
  const match = String(name).match(/[×x]\s*(\d+)\s*$/i)
  return match ? Number(match[1]) : 1
}

function parseIngredients(text, names = []) {
  const source = String(text).trim()
  if (names.length > 0) {
    const seen = new Set()
    const unique = []
    for (const rawName of names) {
      const label = rawName.replace(/^File:/i, '').replace(/\.png$/i, '').trim()
      const name = canonicalName(label)
      const key = fold(name)
      if (!name || seen.has(key)) {
        continue
      }
      seen.add(key)
      unique.push({ name, label })
    }
    return unique.map(({ name, label }) => {
      const escaped = [label, name].map((value) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|')
      const quantityMatch =
        source.match(new RegExp(`(?:${escaped})\\s*[×x]\\s*(\\d+)`, 'i')) ||
        source.match(new RegExp(`(?:${escaped})\\s+(\\d+)\\s*x`, 'i'))
      return { name, quantity: quantityMatch ? Number(quantityMatch[1]) : 1 }
    })
  }

  const parts = []
  const pattern = /(.+?)\s*(?:[×x]\s*(\d+)|(\d+)\s*x)(?=\s|$)/gi
  let match
  while ((match = pattern.exec(source))) {
    parts.push({
      name: canonicalName(match[1]),
      quantity: Number(match[2] || match[3]),
    })
  }
  if (parts.length === 0) {
    throw new Error(`Ingredientes sem quantidade: ${source}`)
  }
  return parts
}

function parseUnlock(sourceText, productName) {
  const override = UNLOCK_OVERRIDES[fold(productName)]
  if (override) {
    return override
  }
  const text = String(sourceText).trim()
  const mastery = text.match(
    /^(Farming|Ranching|Foraging|Mining|Diving|Catching|Fishing|Combat)\s+level\s+(\d+)$/i,
  )
  if (mastery) {
    return {
      kind: 'mastery',
      masteryId: fold(mastery[1]),
      level: Number(mastery[2]),
      text,
    }
  }
  if (/^started with$/i.test(text)) {
    return { kind: 'initially', text }
  }
  if (/lings lab/i.test(text)) {
    return { kind: 'lab', text }
  }
  if (/underwater farm/i.test(text)) {
    return { kind: 'ocean-farm', text }
  }
  if (/oracle/i.test(text)) {
    return { kind: 'oracle', text }
  }
  if (/harvest/i.test(text)) {
    return { kind: 'harvest', text }
  }
  if (/^mine /i.test(text)) {
    return { kind: 'mine', text }
  }
  if (/quest/i.test(text)) {
    return { kind: 'quest', text }
  }
  return { kind: 'other', text }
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
    return { termId, assetPath, iconStatus: 'informed', sourceId }
  }
  return { termId, iconStatus: 'missing', sourceId }
}

function ensureItem(catalog, nameEn, sourceId) {
  const folded = fold(nameEn)
  const existing = catalog.terms.find((term) => fold(term.nameEn) === folded && (term.kind === 'item' || term.kind === 'machine'))
  if (existing) {
    if (!catalog.items.some((item) => item.id === existing.id)) {
      catalog.items.push({
        id: existing.id,
        termId: existing.id,
        sellable: false,
        hasQuality: false,
        museumDonatable: false,
      })
    }
    return existing.id
  }

  const id = slug(nameEn)
  if (catalog.terms.some((term) => term.id === id)) {
    return id
  }
  catalog.terms.push({
    id,
    kind: 'item',
    nameEn,
    namePtBr: null,
    ptBrStatus: 'unconfirmed',
    sourceId,
  })
  catalog.items.push({
    id,
    termId: id,
    sellable: false,
    hasQuality: false,
    museumDonatable: false,
  })
  catalog.icons.push(iconFor(id, sourceId))
  catalog.fieldTraces.push({
    entityKind: 'item',
    entityId: id,
    fieldName: 'nameEn',
    sourceId,
  })
  return id
}

function ensureGroup(catalog, groupName, sourceId) {
  const def = GROUP_DEFS[fold(groupName)]
  if (!def) {
    return null
  }
  if (!catalog.terms.some((term) => term.id === def.id)) {
    catalog.terms.push({
      id: def.id,
      kind: 'ingredient-group',
      nameEn: def.nameEn || groupName,
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId,
    })
    catalog.icons.push(iconFor(def.id, sourceId))
  }
  if (!catalog.ingredientGroups.some((group) => group.id === def.id)) {
    catalog.ingredientGroups.push({ id: def.id, termId: def.id })
  }
  if (def.members) {
    for (const memberName of def.members) {
      const itemId = ensureItem(catalog, memberName, sourceId)
      if (
        !catalog.ingredientGroupMembers.some(
          (member) => member.groupId === def.id && member.itemId === itemId,
        )
      ) {
        catalog.ingredientGroupMembers.push({ groupId: def.id, itemId })
      }
    }
  }
  return def.id
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const publishedCatalog = { ...catalog }
const entries = JSON.parse(readFileSync(entriesPath, 'utf8'))
const crafting = JSON.parse(readFileSync(craftingPath, 'utf8'))

ensureSource(catalog, {
  id: 'wiki-crafting',
  name: 'Crafting',
  kind: 'wiki',
  url: 'https://coralisland.wiki/wiki/Crafting',
  capturedAt: CAPTURED_AT,
})
ensureSource(catalog, {
  id: 'wiki-flower',
  name: 'Flower',
  kind: 'wiki',
  url: 'https://coralisland.wiki/wiki/Flower',
  capturedAt: CAPTURED_AT,
})
ensureSource(catalog, {
  id: 'wiki-forageable',
  name: 'Forageable',
  kind: 'wiki',
  url: 'https://coralisland.wiki/wiki/Forageable',
  capturedAt: CAPTURED_AT,
})
ensureSource(catalog, {
  id: 'wiki-bee-house',
  name: 'Bee house',
  kind: 'wiki',
  url: 'https://coralisland.wiki/wiki/Bee_house',
  capturedAt: CAPTURED_AT,
})
ensureSource(catalog, {
  id: 'wiki-aging-barrel',
  name: 'Aging barrel',
  kind: 'wiki',
  url: 'https://coralisland.wiki/wiki/Aging_barrel',
  capturedAt: CAPTURED_AT,
})

const publishedRecipes = new Map(catalog.recipes.map((recipe) => [recipe.id, recipe]))
const craftingRecipeIds = new Set(
  catalog.recipes.filter((recipe) => recipe.kind === 'crafting').map((recipe) => recipe.id),
)
catalog.recipes = catalog.recipes.filter((recipe) => recipe.kind !== 'crafting')
catalog.recipeIngredients = catalog.recipeIngredients.filter(
  (entry) => !craftingRecipeIds.has(entry.recipeId),
)
catalog.terms = catalog.terms.filter((term) => !craftingRecipeIds.has(term.id))
catalog.icons = catalog.icons.filter((icon) => !craftingRecipeIds.has(icon.termId))
catalog.fieldTraces = catalog.fieldTraces.filter((trace) => !craftingRecipeIds.has(trace.entityId))

const skipped = []
const published = []
const unmatched = []

const rows = [
  ...crafting.recipes.map((row) => ({
    name: row.name,
    ingredientText: row.ingredientText,
    ingredients: row.ingredients,
    source: row.source,
    outputQuantity: parseYield(row.name),
  })),
  ...EXTRA_RECIPES,
]

for (const row of rows) {
  const productName = canonicalName(row.name)
  if (/yogurt machine/i.test(productName) || /no longer available/i.test(row.source)) {
    skipped.push({ name: productName, reason: row.source })
    continue
  }

  const sourceId = /aging barrel/i.test(productName) ? 'wiki-aging-barrel' : 'wiki-crafting'
  const outputItemId = ensureItem(catalog, productName, sourceId)
  const recipeId = `recipe-${outputItemId}`
  if (catalog.recipes.some((recipe) => recipe.id === recipeId)) {
    skipped.push({ name: productName, reason: 'receita já publicada' })
    continue
  }

  let ingredients
  try {
    ingredients = parseIngredients(row.ingredientText, row.ingredients ?? [])
  } catch (error) {
    unmatched.push({ name: productName, reason: error.message })
    continue
  }

  const resolved = []
  let failed = false
  for (const ingredient of ingredients) {
    const groupId = ensureGroup(catalog, ingredient.name, sourceId)
    if (groupId) {
      resolved.push({ groupId, itemId: null, quantity: ingredient.quantity })
      continue
    }
    const itemId = catalog.terms.find(
      (term) =>
        fold(term.nameEn) === fold(ingredient.name) && (term.kind === 'item' || term.kind === 'machine'),
    )?.id
    if (!itemId) {
      unmatched.push({ name: productName, reason: `ingrediente sem item: ${ingredient.name}` })
      failed = true
      break
    }
    resolved.push({ groupId: null, itemId, quantity: ingredient.quantity })
  }
  if (failed) {
    continue
  }

  const unlock = parseUnlock(row.source, productName)
  if (!catalog.terms.some((term) => term.id === recipeId)) {
    catalog.terms.push({
      id: recipeId,
      kind: 'recipe',
      nameEn: productName,
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId,
    })
  }
  const productIcon = catalog.icons.find((icon) => icon.termId === outputItemId)
  catalog.icons.push({
    termId: recipeId,
    assetPath: productIcon?.assetPath,
    iconStatus: productIcon?.iconStatus === 'informed' ? 'informed' : 'missing',
    sourceId: productIcon?.sourceId || sourceId,
  })
  const publishedRecipe = publishedRecipes.get(recipeId)
  catalog.recipes.push({
    id: recipeId,
    termId: recipeId,
    kind: 'crafting',
    utensilId: null,
    outputItemId,
    outputQuantity: row.outputQuantity,
    unlockKind: unlock.kind,
    unlockMasteryId: unlock.masteryId ?? null,
    unlockLevel: unlock.level ?? null,
    unlockText: unlock.text,
    unlockTermId: publishedRecipe?.unlockText === unlock.text ? publishedRecipe.unlockTermId : undefined,
  })
  resolved.forEach((ingredient, index) => {
    catalog.recipeIngredients.push({
      recipeId,
      position: index + 1,
      quantity: ingredient.quantity,
      itemId: ingredient.itemId,
      groupId: ingredient.groupId,
      alternativeKey: null,
    })
  })
  catalog.fieldTraces.push({
    entityKind: 'recipe',
    entityId: recipeId,
    fieldName: 'ingredients',
    sourceId,
  })
  catalog.fieldTraces.push({
    entityKind: 'recipe',
    entityId: recipeId,
    fieldName: 'unlock',
    sourceId: /bee house/i.test(productName) ? 'wiki-bee-house' : sourceId,
  })
  published.push(recipeId)
}

catalog.items.sort((left, right) => left.id.localeCompare(right.id))

const withPtBr = applyGamePtBr(restorePublishedPtBr(catalog, publishedCatalog), entries, CAPTURED_AT)
withPtBr.manifest = {
  catalogVersion: CATALOG_VERSION,
  generatedAt: CAPTURED_AT,
  notes:
    'Catálogo com itens de consulta e crafting e receitas do menu Criação. Nomes em pt-BR confirmados pelo Game.locres da instalação local do jogo.',
}

writeFileSync(catalogPath, `${JSON.stringify(withPtBr, null, 2)}\n`)
const summary = summarizePtBr(withPtBr.terms)
const unconfirmed = withPtBr.terms
  .filter((term) => term.ptBrStatus === 'unconfirmed')
  .map((term) => `${term.id}:${term.nameEn}`)
console.log(
  JSON.stringify(
    {
      version: CATALOG_VERSION,
      published: published.length,
      skipped,
      unmatched,
      items: withPtBr.items.length,
      recipes: withPtBr.recipes.length,
      crafting: withPtBr.recipes.filter((recipe) => recipe.kind === 'crafting').length,
      confirmed: summary.confirmed,
      gameShowsEnglish: summary.gameShowsEnglish,
      unconfirmed: summary.unconfirmed,
      unconfirmedTerms: unconfirmed,
    },
    null,
    2,
  ),
)
