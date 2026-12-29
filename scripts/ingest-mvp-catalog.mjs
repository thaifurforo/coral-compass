import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { canonicalMergedItemName, isMergedItemId, wikiTitleOverrideForItem } from './item-wiki-title-overrides.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const ingestDir = join(root, '.ingest')
const catalogRoot = join(root, 'catalog')
const iconsDir = join(catalogRoot, 'icons')
const CAPTURED_AT = '2026-12-26'
const CATALOG_VERSION = 'mvp-0.3.0'

const QUALITIES = ['basic', 'bronze', 'silver', 'gold', 'osmium']
const STARTING_UTENSILS = [
  { id: 'seasoning-set', nameEn: 'Seasoning Set' },
  { id: 'chef-knife', nameEn: 'Chef Knife' },
  { id: 'ceramic-bowl', nameEn: 'Ceramic Bowl' },
  { id: 'grill', nameEn: 'Grill' },
  { id: 'blender', nameEn: 'Blender' },
  { id: 'pot', nameEn: 'Pot' },
  { id: 'skillet', nameEn: 'Skillet' },
  { id: 'oven', nameEn: 'Oven' },
  { id: 'frying-pan', nameEn: 'Frying Pan' },
]
const UTENSIL_BY_SECTION = {
  'Seasoning Set Recipes': 'seasoning-set',
  'Seasoning Set': 'seasoning-set',
  'Blender Recipes': 'blender',
  Blender: 'blender',
  'Ceramic bowl Recipes': 'ceramic-bowl',
  'Ceramic Bowl': 'ceramic-bowl',
  'Chef Knife': 'chef-knife',
  'Frying Pan': 'frying-pan',
  'Grill Recipes': 'grill',
  Grill: 'grill',
  'Oven Recipes': 'oven',
  Oven: 'oven',
  'Pot Recipes': 'pot',
  Pot: 'pot',
  'Skillet Recipes': 'skillet',
  Skillet: 'skillet',
}
const GROUP_NAME_TO_ID = {
  'any fish': 'any-fish',
  'any vegetable': 'any-vegetable',
  'any fruit': 'any-fruit',
  'any cheese': 'any-cheese',
  'any egg': 'any-egg',
  'any milk': 'any-milk',
  'any oil': 'any-oil',
  'any flour': 'any-flour',
  'any butter': 'any-butter',
  'any mayonnaise': 'any-mayonnaise',
  'any coconut': 'any-coconut',
  'any mushroom': 'any-mushroom',
  'any honey': 'any-honey',
  'any caterpillar': 'any-caterpillar',
  'any spider': 'any-spider',
  'any clam': 'any-clam',
  'any mussel': 'any-mussel',
  'any insect': 'any-insect',
  'any edible ingredient': 'any-edible-ingredient',
}
const NAME_ALIASES = {
  cocoa: 'Cocoa bean',
  snakefruit: 'Snake fruit',
  'snake fruit': 'Snake fruit',
  'maple tree.png': 'Maple tree',
  'oak tree.png': 'Oak tree',
  'file:maple tree.png': 'Maple tree',
  'file:oak tree.png': 'Oak tree',
  'herbed tempeh': 'Herbed tempeh',
  'durian jam': 'Durian jam',
  'mangosteen jam': 'Mangosteen jam',
  'large milk': 'Large milk',
  'goat milk': 'Goat milk',
  'large goat milk': 'Large goat milk',
  'golden milk': 'Golden milk',
  'large golden milk': 'Large golden milk',
  'plop backpack': 'Plop backpack',
  'hoarder ring': 'Hoarder ring',
  'sturdy computer': 'Sturdy computer',
  'large buffalo milk': 'Large buffalo milk',
  'fermented buffalo cheese wheel': 'Fermented buffalo cheese wheel',
  'large century ostrich egg': 'Large century ostrich egg',
  'large ostrich mayonnaise': 'Large ostrich mayonnaise',
}

const SEED_PRICES = {
  turnip: [40, 46, 52, 60, 80],
  cauliflower: [175, 201, 228, 263, 350],
  shrimp: [35, 40, 46, 53, 70],
  sake: [460, 530, 600, 690, 920],
  'fish-soup': [260, 299, 325, 390, 520],
}

const SEED_ICON_FILES = {
  lily: 'icons/lily-flower.png',
  turnip: 'icons/turnip.png',
  cauliflower: 'icons/cauliflower.png',
  shrimp: 'icons/shrimp.png',
  sake: 'icons/sake.png',
  'fish-soup': 'icons/fish-soup.png',
  'seasoning-set': 'icons/seasoning-set.png',
  'chef-knife': 'icons/chef-knife.png',
  'ceramic-bowl': 'icons/ceramic-bowl.png',
  grill: 'icons/grill.png',
  blender: 'icons/blender.png',
  pot: 'icons/pot.png',
  skillet: 'icons/skillet.png',
  oven: 'icons/oven.png',
  'frying-pan': 'icons/frying-pan.png',
  'any-fish': 'icons/any-fish.png',
  'any-vegetable': 'icons/any-vegetable.png',
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'))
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

function canonicalName(name) {
  const trimmed = String(name || '')
    .replace(/\s*\(page does not exist\)\s*/gi, '')
    .replace(/^File:/i, '')
    .trim()
  if (!trimmed) {
    return null
  }
  const key = trimmed.toLowerCase()
  if (NAME_ALIASES[key]) {
    return NAME_ALIASES[key]
  }
  return canonicalMergedItemName(trimmed)
}

function wikiUrl(title) {
  return `https://coralisland.wiki/wiki/${encodeURIComponent(title.replace(/ /g, '_')).replace(/%2F/g, '/')}`
}

function parseAmount(value) {
  if (value === null || value === undefined) {
    return null
  }
  const match = String(value).replace(/,/g, '').match(/(\d+)/)
  return match ? Number(match[1]) : null
}

function originalImageUrl(src) {
  if (!src) {
    return null
  }
  const thumb = src.match(/\/w\/images\/thumb\/(.+)\/\d+px-[^/]+$/)
  if (thumb) {
    return `https://coralisland.wiki/w/images/${thumb[1]}`
  }
  if (src.startsWith('http')) {
    return src
  }
  if (src.startsWith('/')) {
    return `https://coralisland.wiki${src}`
  }
  return src
}

function parseGrowth(growth) {
  const text = String(growth || '')
  const days = text.match(/(\d+)\s*days?/i)
  const regrow = text.match(/(\d+)\s*days?\s*\(regrowth\)/i) || text.match(/Regrow:\s*(\d+)/i)
  return {
    growthDays: days ? Number(days[1]) : null,
    regrows: Boolean(regrow),
    regrowIntervalDays: regrow ? Number(regrow[1]) : null,
  }
}

function seasonFromHeading(heading) {
  const text = String(heading || '').toLowerCase()
  if (text.includes('ocean')) return 'ocean'
  if (text.includes('spring')) return 'spring'
  if (text.includes('summer')) return 'summer'
  if (text.includes('fall')) return 'fall'
  if (text.includes('winter')) return 'winter'
  return null
}

function parseIngredientText(text) {
  const source = String(text || '').replace(/\s+/g, ' ').trim()
  const tokens = []
  const pattern = /(.+?)\s*[×x]\s*(\d+)/gi
  let match
  const spans = []
  while ((match = pattern.exec(source))) {
    spans.push({
      name: canonicalName(match[1].replace(/\bor\b/gi, '').trim()),
      quantity: Number(match[2]),
      start: match.index,
      end: pattern.lastIndex,
    })
  }
  for (let index = 0; index < spans.length; index += 1) {
    const current = spans[index]
    const next = spans[index + 1]
    const between = next ? source.slice(current.end, next.start) : ''
    const isAltStart = /\bor\b/i.test(between)
    tokens.push({
      name: current.name,
      quantity: current.quantity,
      alternativeWithNext: isAltStart,
    })
  }
  const ingredients = []
  let position = 1
  let altSeq = 1
  for (let index = 0; index < tokens.length; index += 1) {
    const token = tokens[index]
    if (!token.name) {
      continue
    }
    if (token.alternativeWithNext && tokens[index + 1]) {
      const key = `alt-${altSeq}`
      altSeq += 1
      ingredients.push({ position, quantity: token.quantity, name: token.name, alternativeKey: key })
      ingredients.push({
        position,
        quantity: tokens[index + 1].quantity,
        name: tokens[index + 1].name,
        alternativeKey: key,
      })
      index += 1
      position += 1
      continue
    }
    ingredients.push({
      position,
      quantity: token.quantity,
      name: token.name,
      alternativeKey: null,
    })
    position += 1
  }
  return ingredients
}

function parseQuantityFromOfferingText(text) {
  const match = String(text || '').match(/[×x]\s*(\d+)/i)
  return match ? Number(match[1]) : null
}

const items = new Map()
const sources = new Map()
const iconJobs = []
const skippedGenericRequirements = []
const skippedMissingQuantity = []

function addSource(id, name, url) {
  if (!sources.has(id)) {
    sources.set(id, {
      id,
      name,
      kind: 'wiki',
      url,
      capturedAt: CAPTURED_AT,
    })
  }
  return id
}

function addItemSource(name) {
  const title = wikiTitleOverrideForItem(slug(name)) ?? name
  return addSource(`wiki-${slug(title)}`, title.replace(/_/g, ' '), wikiUrl(title))
}

function ensureItem(name, patch = {}) {
  const canonical = canonicalName(name)
  if (!canonical) {
    return null
  }
  const id = slug(canonical)
  const current = items.get(id) || {
    id,
    nameEn: canonical,
    sourceId: null,
    wikiTitle: canonical,
    sellable: false,
    hasQuality: false,
    museumDonatable: false,
    prices: null,
    priceMode: null,
    iconSrc: null,
    iconSuspect: false,
    planting: null,
    coverage: new Set(),
  }
  if (patch.nameEn && current.nameEn.toLowerCase() !== patch.nameEn.toLowerCase()) {
    current.nameEn = current.nameEn
  }
  if (patch.sourceId && !current.sourceId) {
    current.sourceId = patch.sourceId
  }
  if (patch.wikiTitle) {
    current.wikiTitle = patch.wikiTitle
  }
  if (patch.museumDonatable) {
    current.museumDonatable = true
  }
  if (patch.iconSrc && !current.iconSrc) {
    current.iconSrc = patch.iconSrc
  }
  if (patch.iconSuspect) {
    current.iconSuspect = true
  }
  if (patch.coverage) {
    current.coverage.add(patch.coverage)
  }
  if (patch.prices && (!current.prices || patch.overwritePrices)) {
    current.prices = patch.prices
    current.priceMode = patch.priceMode || current.priceMode
    current.sellable = patch.prices.some((amount) => typeof amount === 'number')
    current.hasQuality = patch.priceMode === 'quality'
  }
  if (patch.planting && !current.planting) {
    current.planting = patch.planting
  } else if (patch.planting && current.planting) {
    if (patch.planting.cropKind === 'fruit-plant' || patch.planting.cropKind === 'fruit-tree') {
      current.planting = patch.planting
    } else if (patch.planting.seasons && current.planting.seasons && current.planting.cropKind === 'land') {
      const merged = new Set(
        `${current.planting.seasons},${patch.planting.seasons}`.split(',').filter(Boolean),
      )
      current.planting.seasons = [...merged].join(',')
    }
  }
  items.set(id, current)
  return current
}

function addQualityPrices(item, amounts, sourceId) {
  item.prices = amounts
  item.priceMode = 'quality'
  item.sellable = true
  item.hasQuality = true
  item.priceSourceId = sourceId
}

function addSinglePrice(item, amount, sourceId) {
  item.prices = [amount]
  item.priceMode = 'single'
  item.sellable = typeof amount === 'number'
  item.hasQuality = false
  item.priceSourceId = sourceId
}

mkdirSync(iconsDir, { recursive: true })

const cropDump = readJson(join(ingestDir, 'crops.clean.json'))
const fruitPlants = readJson(join(ingestDir, 'fruit-plants.json'))
const fruitTrees = readJson(join(ingestDir, 'fruit-trees.json'))
const groups = readJson(join(ingestDir, 'groups.json'))
const cooking = readJson(join(ingestDir, 'cooking-cdp.clean.json'))
const fish = readJson(join(ingestDir, 'fish.clean.json'))
const insects = readJson(join(ingestDir, 'insects.clean.json'))
const artifacts = readJson(join(ingestDir, 'artifacts.clean.json'))
const fossils = readJson(join(ingestDir, 'fossils.clean.json'))
const gems = readJson(join(ingestDir, 'gems.clean.json'))
const critters = readJson(join(ingestDir, 'critters.clean.json'))
const offerings = readJson(join(ingestDir, 'offerings.clean.json'))
const offeringAltars = readJson(join(ingestDir, 'offering-altars.json'))
const artisan = readJson(join(ingestDir, 'artisan.json'))
const guardians = readJson(join(ingestDir, 'guardians.json'))
const extraGroups = readJson(join(ingestDir, 'groups-and-guardians.json'))

addSource('wiki-crop', 'Crop', 'https://coralisland.wiki/wiki/Crop')
addSource('wiki-fruit-plant', 'Fruit plant', 'https://coralisland.wiki/wiki/Fruit_plant')
addSource('wiki-fruit-tree', 'Fruit tree', 'https://coralisland.wiki/wiki/Fruit_tree')
addSource('wiki-cooking', 'Cooking', 'https://coralisland.wiki/wiki/Cooking')
addSource('wiki-crafting', 'Crafting', 'https://coralisland.wiki/wiki/Crafting')
addSource('wiki-artisan', 'Artisan product', 'https://coralisland.wiki/wiki/Artisan_product')
addSource('wiki-lake-temple', 'Lake Temple', 'https://coralisland.wiki/wiki/Lake_Temple')
addSource('wiki-museum-donation', 'Museum Donation', 'https://coralisland.wiki/wiki/Museum_Donation')
addSource('wiki-fish', 'Fish', 'https://coralisland.wiki/wiki/Fish')
addSource('wiki-insect', 'Insect', 'https://coralisland.wiki/wiki/Insect')
addSource('wiki-artifact', 'Artifact', 'https://coralisland.wiki/wiki/Artifact')
addSource('wiki-fossil', 'Fossil', 'https://coralisland.wiki/wiki/Fossil')
addSource('wiki-gem', 'Gem', 'https://coralisland.wiki/wiki/Gem')
addSource('wiki-ocean-critter', 'Ocean critter', 'https://coralisland.wiki/wiki/Ocean_Critter')
addSource('wiki-vegetable', 'Vegetable (group)', 'https://coralisland.wiki/wiki/Vegetable')
addSource('wiki-fruit', 'Fruit (group)', 'https://coralisland.wiki/wiki/Fruit')
addSource('wiki-any-clam', 'Any clam', 'https://coralisland.wiki/wiki/Any_clam')
addSource('wiki-any-mussel', 'Any mussel', 'https://coralisland.wiki/wiki/Any_mussel')
addSource('wiki-produce-quality', 'Produce Quality', 'https://coralisland.wiki/wiki/Produce_Quality')
addSource('wiki-season', 'Season', 'https://coralisland.wiki/wiki/Season')
addSource('wiki-town-rank', 'Town Rank', 'https://coralisland.wiki/wiki/Town_Rank')
addSource('wiki-any-fish-file', 'Any fish icon', 'https://coralisland.wiki/wiki/File:Any_fish.png')
addSource('wiki-master-slime', 'Master Slime', 'https://coralisland.wiki/wiki/Master_Slime')
addSource('wiki-king-tan', 'King Tan', 'https://coralisland.wiki/wiki/King_Tan')
addSource('wiki-pandazen', 'Pandazen', 'https://coralisland.wiki/wiki/Pandazen')
addSource('wiki-lady-lavanna', 'Lady Lavanna', 'https://coralisland.wiki/wiki/Lady_Lavanna')
addSource('fandom-lake-temple', 'Lake Temple (conferência Fandom)', 'https://coralisland.fandom.com/wiki/Lake_Temple')
addSource('fandom-cooking', 'Cooking (conferência Fandom)', 'https://coralisland.fandom.com/wiki/Cooking')

const fruitPlantNames = new Set(fruitPlants.map((entry) => canonicalName(entry.name).toLowerCase()))
const fruitTreeNames = new Set(fruitTrees.map((entry) => canonicalName(entry.name).toLowerCase()))

for (const row of cropDump.rows) {
  const name = canonicalName(row.name)
  const season = seasonFromHeading(row.season)
  const growth = parseGrowth(row.growth)
  const sourceId = addItemSource(name)
  let cropKind = 'land'
  let seasons = season && season !== 'ocean' ? season : null
  let townRankRequired = row.rank && row.rank !== 'TBD' ? row.rank : null
  if (season === 'ocean') {
    cropKind = 'ocean'
    seasons = 'spring,summer,fall,winter'
  } else if (fruitPlantNames.has(name.toLowerCase())) {
    cropKind = 'fruit-plant'
  } else if (fruitTreeNames.has(name.toLowerCase())) {
    cropKind = 'fruit-tree'
  }
  const item = ensureItem(name, {
    sourceId,
    iconSrc: row.src,
    coverage: 'planting',
    planting: {
      cropKind,
      growthDays: growth.growthDays,
      growthDaysStatus: growth.growthDays ? 'informed' : 'missing',
      regrows: growth.regrows,
      regrowIntervalDays: growth.regrowIntervalDays,
      seasons,
      townRankRequired,
      sourceId: 'wiki-crop',
    },
  })
  const basic = parseAmount(row.sell)
  if (basic !== null && !item.prices) {
    addQualityPrices(item, [basic, null, null, null, null], 'wiki-crop')
  }
}

for (const row of fruitPlants) {
  const name = canonicalName(row.name)
  const sourceId = addSource(`wiki-${slug(name)}`, name, wikiUrl(name === 'Cocoa bean' ? 'Cocoa_bean' : name))
  const item = ensureItem(name, {
    sourceId,
    iconSrc: row.src,
    coverage: 'planting',
    overwritePrices: true,
    planting: {
      cropKind: 'fruit-plant',
      growthDays: 10,
      growthDaysStatus: 'informed',
      regrows: true,
      regrowIntervalDays: 4,
      seasons: row.seasons,
      townRankRequired: row.rank,
      sourceId: 'wiki-fruit-plant',
    },
  })
  addQualityPrices(item, row.prices, 'wiki-fruit-plant')
}

for (const row of fruitTrees) {
  const name = canonicalName(row.name)
  const sourceId = addSource(`wiki-${slug(name)}`, name, wikiUrl(name))
  const item = ensureItem(name, {
    sourceId,
    iconSrc: row.src,
    coverage: 'planting',
    planting: {
      cropKind: 'fruit-tree',
      growthDays: 28,
      growthDaysStatus: 'informed',
      regrows: true,
      regrowIntervalDays: 4,
      seasons: row.season,
      townRankRequired: row.rank,
      sourceId: 'wiki-fruit-tree',
    },
  })
  addQualityPrices(item, row.prices, 'wiki-fruit-tree')
}

function addMuseumRows(rows, sourceListId, museumKind, priceMode) {
  for (const row of rows) {
    const name = canonicalName(row.name)
    const sourceId = addItemSource(name)
    const src = originalImageUrl(row.src)
    const fileHint = src ? src.split('/').pop().toLowerCase() : ''
    const tokens = slug(name).split('-').filter((token) => token.length > 2)
    const filenameMatches =
      tokens.length === 0 || tokens.some((token) => fileHint.includes(token))
    const suspect = Boolean(src) && !filenameMatches
    const item = ensureItem(name, {
      sourceId,
      iconSrc: suspect ? null : row.src,
      iconSuspect: suspect,
      museumDonatable: true,
      coverage: 'museum',
    })
    if (priceMode === 'quality') {
      addQualityPrices(
        item,
        row.prices.map((value) => parseAmount(value)),
        sourceListId,
      )
    } else if (row.price) {
      addSinglePrice(item, parseAmount(row.price), sourceListId)
    }
    item.museumKind = museumKind
  }
}

addMuseumRows(fish.rows, 'wiki-fish', 'fish', 'quality')
addMuseumRows(insects.rows, 'wiki-insect', 'insect', 'quality')
addMuseumRows(critters.rows, 'wiki-ocean-critter', 'critter', 'quality')
addMuseumRows(artifacts.rows, 'wiki-artifact', 'artifact', 'single')
addMuseumRows(fossils.rows, 'wiki-fossil', 'fossil', 'single')
addMuseumRows(gems.rows, 'wiki-gem', 'gem', 'single')

for (const rawName of groups.vegetables) {
  const name = canonicalName(rawName)
  ensureItem(name, { coverage: 'cooking', sourceId: addItemSource(name) })
}
for (const rawName of groups.fruits) {
  const name = canonicalName(rawName)
  ensureItem(name, { coverage: 'cooking', sourceId: addItemSource(name) })
}

const cookingRecipes = []
for (const recipe of cooking.recipes) {
  const productMatch = String(recipe.productText).match(/^(.*?)\s*[×x]\s*(\d+)\s*$/)
  const productName = canonicalName(productMatch ? productMatch[1] : recipe.productText)
  const outputQuantity = productMatch ? Number(productMatch[2]) : null
  const utensilId = UTENSIL_BY_SECTION[recipe.utensil]
  if (!productName || !outputQuantity || !utensilId) {
    continue
  }
  const item = ensureItem(productName, {
    sourceId: addItemSource(productName),
    iconSrc: recipe.src,
    coverage: 'cooking',
  })
  const ingredients = parseIngredientText(recipe.ingredientsText)
  for (const ingredient of ingredients) {
    if (!GROUP_NAME_TO_ID[ingredient.name.toLowerCase()]) {
      ensureItem(ingredient.name, {
        coverage: 'cooking',
        sourceId: addItemSource(ingredient.name),
      })
    }
  }
  cookingRecipes.push({
    productName,
    outputItemId: item.id,
    outputQuantity,
    utensilId,
    ingredients,
    iconSrc: recipe.src,
  })
}

const artisanUses = []
const artisanMachines = new Set()
const artisanUseKeys = new Set()
for (const row of artisan.rows) {
  if (row.section === 'Crafted') {
    continue
  }
  const productName = canonicalName(String(row.productText).replace(/\s*[×x]\s*\d+\s*$/, ''))
  const specificInputs = [
    ...new Set(
      (row.ings || [])
        .map((name) => canonicalName(name))
        .filter((name) => name && !/^any /i.test(name) && !/\.png$/i.test(name) && !/^File:/i.test(name)),
    ),
  ]
  if (!productName || specificInputs.length !== 1) {
    continue
  }
  const inputName = specificInputs[0]
  const machineName = row.section
  artisanMachines.add(machineName)
  const product = ensureItem(productName, {
    coverage: 'artisan',
    iconSrc: row.src,
    sourceId: addItemSource(productName),
  })
  const input = ensureItem(inputName, {
    coverage: 'artisan',
    sourceId: addItemSource(inputName),
  })
  const machineTermId = slug(machineName)
  if (isMergedItemId(input.id) || isMergedItemId(product.id)) {
    const key = `${input.id}:${machineTermId}:${product.id}`
    if (artisanUseKeys.has(key)) continue
    artisanUseKeys.add(key)
  }
  artisanUses.push({
    itemId: input.id,
    machineTermId,
    productItemId: product.id,
    sourceId: 'wiki-artisan',
  })
}

const templeOfferings = []
const offeringRequirements = []
const offeringTerms = []
const altarTerms = []

function addOffering(nameEn, altarName, sourceId) {
  const id = slug(nameEn)
  offeringTerms.push({ id, nameEn, sourceId })
  templeOfferings.push({ id, termId: id, altarTermId: slug(altarName) })
  if (!altarTerms.some((altar) => altar.id === slug(altarName))) {
    altarTerms.push({ id: slug(altarName), nameEn: altarName, sourceId })
  }
  return id
}

const altarByOffering = new Map()
for (const [altar, names] of Object.entries(offeringAltars)) {
  for (const name of names) {
    altarByOffering.set(name, altar)
  }
}

for (const offering of offerings) {
  const altar = altarByOffering.get(offering.name) || 'Crop altar'
  const offeringId = addOffering(offering.name, altar, 'wiki-lake-temple')
  for (const entry of offering.items) {
    const name = canonicalName(entry.title)
    if (!name || /^any /i.test(name) || /^file:/i.test(entry.title)) {
      skippedGenericRequirements.push({ offering: offering.name, item: entry.title || entry.text })
      continue
    }
    const quantity = parseQuantityFromOfferingText(entry.text)
    if (!quantity) {
      skippedMissingQuantity.push({ offering: offering.name, item: name })
      continue
    }
    const item = ensureItem(name, {
      coverage: 'offering',
      sourceId: addItemSource(name),
    })
    offeringRequirements.push({
      offeringId,
      itemId: item.id,
      quantity,
      requiredQuality: entry.q,
    })
  }
}

for (const offering of guardians.offerings) {
  const sourceId = addSource(
    `wiki-${slug(offering.nameEn)}`,
    offering.nameEn,
    offering.sourceUrl,
  )
  const offeringId = addOffering(offering.nameEn, 'Guardian', sourceId)
  for (const entry of offering.items) {
    if (entry.generic) {
      skippedGenericRequirements.push({ offering: offering.nameEn, item: entry.name })
      continue
    }
    const name = canonicalName(entry.wikiLabel || entry.name)
    const item = ensureItem(name, {
      sourceId: addItemSource(name),
    })
    if (!entry.quantity) {
      skippedMissingQuantity.push({ offering: offering.nameEn, item: name })
      continue
    }
    ensureItem(name, { coverage: 'offering' })
    offeringRequirements.push({
      offeringId,
      itemId: item.id,
      quantity: entry.quantity,
      requiredQuality: entry.quality,
    })
  }
}

for (const [id, amounts] of Object.entries(SEED_PRICES)) {
  const item = items.get(id)
  if (item) {
    addQualityPrices(item, amounts, item.sourceId || `wiki-${id}`)
  }
}

const publishedItems = [...items.values()].filter((item) => item.coverage.size > 0)

const terms = []
const catalogItems = []
const itemPrices = []
const plantingFacts = []
const icons = []
const fieldTraces = []

function addTerm(id, kind, nameEn, sourceId) {
  if (terms.some((term) => term.id === id)) {
    return
  }
  terms.push({
    id,
    kind,
    nameEn,
    namePtBr: null,
    ptBrStatus: 'unconfirmed',
    sourceId,
  })
}

function iconRecord(termId, sourceId, src, seedFile) {
  const file = seedFile || `icons/${termId}.png`
  if (existsSync(join(catalogRoot, file))) {
    icons.push({
      termId,
      assetPath: file,
      iconStatus: 'informed',
      sourceId,
    })
    return
  }
  const url = originalImageUrl(src)
  // Captura antiga pode associar o retrato à flor; só a imagem da cultura serve.
  if (url && (termId !== 'lily' || /\/Lily_(?:%28flower%29|\(flower\))\.png$/i.test(url))) {
    iconJobs.push({ termId, file, url, sourceId })
    icons.push({
      termId,
      iconStatus: 'missing',
      sourceId,
    })
    return
  }
  icons.push({
    termId,
    iconStatus: 'missing',
    sourceId,
  })
}

for (const utensil of STARTING_UTENSILS) {
  const sourceId = addSource(`wiki-${utensil.id}`, utensil.nameEn, wikiUrl(utensil.nameEn.replace(/ /g, '_')))
  addTerm(utensil.id, 'utensil', utensil.nameEn, sourceId)
  iconRecord(utensil.id, sourceId, null, SEED_ICON_FILES[utensil.id])
}

for (const machine of artisanMachines) {
  const id = slug(machine)
  const sourceId = 'wiki-artisan'
  addTerm(id, 'machine', machine, sourceId)
  const crafted = artisan.rows.find(
    (row) => row.section === 'Crafted' && String(row.productText).toLowerCase().startsWith(machine.toLowerCase()),
  )
  iconRecord(id, sourceId, crafted?.src || null, null)
}

const groupMembers = {
  'any-vegetable': groups.vegetables,
  'any-fruit': groups.fruits,
  'any-fish': fish.rows.map((row) => row.name),
  'any-insect': insects.rows.map((row) => row.name),
  'any-cheese': extraGroups.Any_cheese.names,
  'any-egg': extraGroups.Any_egg.names,
  'any-oil': extraGroups.Any_oil.names,
  'any-flour': extraGroups.Any_flour.names,
  'any-butter': extraGroups.Any_butter.names,
  'any-mayonnaise': extraGroups.Any_mayonnaise.names,
  'any-coconut': extraGroups.Any_coconut.names,
  'any-honey': extraGroups.Any_honey.names,
  'any-milk': ['Milk', 'Large milk', 'Goat milk', 'Large goat milk', 'Golden milk', 'Large golden milk'],
  'any-mushroom': ['Black truffle', 'Black trumpet', 'Matsutake', 'Morel', 'Sea mushroom', 'Shiitake', 'White truffle'],
  'any-caterpillar': insects.rows
    .map((row) => row.name)
    .filter((name) => /caterpillar|catterpillar|devil|saddleback|wollybear/i.test(name)),
  'any-spider': insects.rows
    .map((row) => row.name)
    .filter((name) => /spider|mantis|jumper/i.test(name)),
  'any-clam': [
    'Amber pen shell',
    'Blood clam',
    'Cherrystone clam',
    'Geoduck',
    'Giant clam',
    'Gooseneck barnacle',
    'Jackknife clam',
    'Quahog',
    'Razor clam',
    'Steamer clam',
  ],
  'any-mussel': ['Zebra mussel', 'Blue mussel', 'Green lip mussel', 'Horse mussel', 'Duck mussel'],
}

const usedGroups = new Set(['any-fish', 'any-vegetable'])
for (const recipe of cookingRecipes) {
  for (const ingredient of recipe.ingredients) {
    const groupId = GROUP_NAME_TO_ID[ingredient.name.toLowerCase()]
    if (groupId) {
      usedGroups.add(groupId)
    }
  }
}

for (const groupId of usedGroups) {
  const nameEn = groupId
    .split('-')
    .map((part, index) => (index === 0 ? part[0].toUpperCase() + part.slice(1) : part))
    .join(' ')
    .replace(/^Any /, 'Any ')
  const display =
    {
      'any-fish': 'Any fish',
      'any-vegetable': 'Any vegetable',
      'any-fruit': 'Any fruit',
      'any-cheese': 'Any cheese',
      'any-egg': 'Any egg',
      'any-milk': 'Any milk',
      'any-oil': 'Any oil',
      'any-flour': 'Any flour',
      'any-butter': 'Any butter',
      'any-mayonnaise': 'Any mayonnaise',
      'any-coconut': 'Any coconut',
      'any-mushroom': 'Any mushroom',
      'any-honey': 'Any honey',
      'any-caterpillar': 'Any caterpillar',
      'any-spider': 'Any spider',
      'any-clam': 'Any clam',
      'any-mussel': 'Any mussel',
      'any-insect': 'Any insect',
      'any-edible-ingredient': 'Any edible ingredient',
    }[groupId] || nameEn
  const sourceId = addSource(`wiki-${groupId}`, display, wikiUrl(display.replace(/ /g, '_')))
  addTerm(groupId, 'ingredient-group', display, sourceId)
  iconRecord(groupId, sourceId, null, SEED_ICON_FILES[groupId] || null)
  for (const memberName of groupMembers[groupId] || []) {
    const member = ensureItem(memberName, { coverage: 'cooking' })
    if (member && !publishedItems.includes(member) && member.coverage.size > 0) {
      publishedItems.push(member)
    }
  }
}

for (const item of publishedItems) {
  const sourceId = item.sourceId || (item.wikiTitle === item.nameEn
    ? addItemSource(item.nameEn)
    : addSource(`wiki-${item.id}`, item.nameEn, wikiUrl(item.wikiTitle)))
  addSource(sourceId, item.nameEn, wikiUrl(item.wikiTitle || item.nameEn))
  addTerm(item.id, 'item', item.nameEn, sourceId)
  catalogItems.push({
    id: item.id,
    termId: item.id,
    sellable: Boolean(item.sellable),
    hasQuality: Boolean(item.hasQuality),
    museumDonatable: Boolean(item.museumDonatable),
  })
  if (item.priceMode === 'quality' && item.prices) {
    item.prices.forEach((amount, index) => {
      itemPrices.push({
        itemId: item.id,
        quality: QUALITIES[index],
        amount: typeof amount === 'number' ? amount : null,
        amountStatus: typeof amount === 'number' ? 'informed' : 'missing',
        sourceId: item.priceSourceId || sourceId,
      })
    })
  } else if (item.priceMode === 'single' && item.prices) {
    itemPrices.push({
      itemId: item.id,
      quality: 'single',
      amount: item.prices[0],
      amountStatus: typeof item.prices[0] === 'number' ? 'informed' : 'missing',
      sourceId: item.priceSourceId || sourceId,
    })
  }
  if (item.planting) {
    plantingFacts.push({
      itemId: item.id,
      cropKind: item.planting.cropKind,
      growthDays: item.planting.growthDays,
      growthDaysStatus: item.planting.growthDaysStatus,
      regrows: item.planting.regrows,
      regrowIntervalDays: item.planting.regrowIntervalDays,
      seasons: item.planting.seasons,
      townRankRequired: item.planting.townRankRequired,
      sourceId: item.planting.sourceId,
    })
    fieldTraces.push({
      entityKind: 'planting',
      entityId: item.id,
      fieldName: 'growthDays',
      sourceId: item.planting.sourceId,
    })
  }
  if (item.museumDonatable) {
    fieldTraces.push({
      entityKind: 'item',
      entityId: item.id,
      fieldName: 'museumDonatable',
      sourceId: 'wiki-museum-donation',
    })
  }
  if (item.sellable) {
    fieldTraces.push({
      entityKind: 'item',
      entityId: item.id,
      fieldName: 'sellPrice',
      sourceId: item.priceSourceId || sourceId,
    })
  }
  iconRecord(item.id, sourceId, item.iconSuspect ? null : item.iconSrc, SEED_ICON_FILES[item.id] || null)
}

const recipes = []
const recipeIngredients = []
for (const recipe of cookingRecipes) {
  const recipeId = `recipe-${recipe.outputItemId}`
  const termId = recipeId
  const sourceId = addSource(`wiki-${recipe.outputItemId}`, recipe.productName, wikiUrl(recipe.productName))
  addTerm(termId, 'recipe', recipe.productName, sourceId)
  recipes.push({
    id: recipeId,
    termId,
    kind: 'cooking',
    utensilId: recipe.utensilId,
    outputItemId: recipe.outputItemId,
    outputQuantity: recipe.outputQuantity,
  })
  iconRecord(termId, sourceId, recipe.iconSrc, recipe.outputItemId === 'fish-soup' ? 'icons/fish-soup.png' : null)
  fieldTraces.push({
    entityKind: 'recipe',
    entityId: recipeId,
    fieldName: 'ingredients',
    sourceId: 'wiki-cooking',
  })
  for (const ingredient of recipe.ingredients) {
    const groupId = GROUP_NAME_TO_ID[ingredient.name.toLowerCase()] || null
    const itemId = groupId ? null : slug(ingredient.name)
    recipeIngredients.push({
      recipeId,
      position: ingredient.position,
      quantity: ingredient.quantity,
      itemId,
      groupId,
      alternativeKey: ingredient.alternativeKey,
    })
  }
}

for (const quality of QUALITIES) {
  addTerm(`quality-${quality}`, 'quality', quality[0].toUpperCase() + quality.slice(1), 'wiki-produce-quality')
}
for (const season of ['spring', 'summer', 'fall', 'winter']) {
  addTerm(`season-${season}`, 'season', season[0].toUpperCase() + season.slice(1), 'wiki-season')
}
for (const rank of ['F', 'E', 'D', 'C', 'B']) {
  addTerm(`town-rank-${rank.toLowerCase()}`, 'town-rank', rank, 'wiki-town-rank')
}
for (const offering of offeringTerms) {
  addTerm(offering.id, 'offering', offering.nameEn, offering.sourceId)
}
for (const altar of altarTerms) {
  addTerm(altar.id, 'altar', altar.nameEn, altar.sourceId)
}

fieldTraces.push({
  entityKind: 'offering',
  entityId: 'spring-sesajen',
  fieldName: 'requirements',
  sourceId: 'wiki-lake-temple',
})
fieldTraces.push({
  entityKind: 'quality',
  entityId: 'quality-basic',
  fieldName: 'sourceLabel',
  sourceId: 'wiki-turnip',
})

const ingredientGroups = [...usedGroups].map((id) => ({ id, termId: id }))
const ingredientGroupMembers = []
for (const groupId of usedGroups) {
  const mergedMembers = new Set()
  for (const name of groupMembers[groupId] || []) {
    const itemId = slug(canonicalName(name))
    if (isMergedItemId(itemId)) {
      if (mergedMembers.has(itemId)) continue
      mergedMembers.add(itemId)
    }
    if (catalogItems.some((item) => item.id === itemId)) {
      ingredientGroupMembers.push({ groupId, itemId })
    }
  }
}

const catalog = {
  manifest: {
    catalogVersion: CATALOG_VERSION,
    generatedAt: CAPTURED_AT,
    notes:
      'Catálogo ampliado do MVP a partir de coralisland.wiki. Nomes pt-BR ainda não confirmados pelo texto do jogo.',
  },
  sources: [...sources.values()],
  terms,
  items: catalogItems.sort((left, right) => left.id.localeCompare(right.id)),
  itemPrices,
  utensils: STARTING_UTENSILS.map((utensil) => ({ id: utensil.id, termId: utensil.id })),
  ingredientGroups,
  ingredientGroupMembers,
  recipes,
  recipeIngredients,
  templeOfferings,
  offeringRequirements,
  plantingFacts,
  artisanUses: artisanUses.filter(
    (use) =>
      catalogItems.some((item) => item.id === use.itemId) &&
      catalogItems.some((item) => item.id === use.productItemId),
  ),
  icons,
  fieldTraces,
  divergences: [
    {
      field: 'quality-basic.nameEn',
      catalogValue: 'Basic',
      sourceLabel: 'Base',
      sourceId: 'wiki-turnip',
      note: 'A tabela de preço do item em coralisland.wiki rotula a primeira coluna como Base. A página Produce Quality e o domínio usam Basic.',
    },
    {
      field: 'utensils',
      catalogValue: '9 utensílios de partida',
      sourceLabel: 'A Fandom listava Iron Skewer; coralisland.wiki lista só os 9',
      sourceId: 'wiki-cooking',
      note: 'A página Cooking de coralisland.wiki lista Seasoning Set, Chef Knife, Ceramic Bowl, Grill, Blender, Pot, Skillet, Oven e Frying Pan. Iron Skewer não tem página nessa wiki.',
    },
    {
      field: 'templeOfferings.guardian',
      catalogValue: 'Ofertas de Guardian lidas nas páginas de Master Slime, King Tan, Pandazen e Lady Lavanna',
      sourceLabel: 'A página Lake Temple de coralisland.wiki não lista altar de Guardian; a Fandom lista Guardian Altar',
      sourceId: 'wiki-lake-temple',
      note: 'A fonte preferencial publica as ofertas de Guardian nas páginas dos personagens. A conferência na Fandom descreve as mesmas quatro ofertas no Lake Temple, sem o rótulo Osmium nas quantidades.',
    },
    {
      field: 'offering.fruit-plant',
      catalogValue: '8 itens listados como possíveis',
      sourceLabel: 'A tabela informa No of items = 5',
      sourceId: 'wiki-lake-temple',
      note: 'A oferta Fruit Plant lista Rambutan, Durian, Mango, Dragonfruit, Apple, Lemon, Almond e Cocoa bean, todos em qualidade Silver, e a coluna No of items diz 5.',
    },
    {
      field: 'item.cocoa-bean.nameEn',
      catalogValue: 'Cocoa bean',
      sourceLabel: 'A página Fruit plant rotula Cocoa',
      sourceId: 'wiki-fruit-plant',
      note: 'A tabela de culturas, a receita e a oferta usam Cocoa bean. A página Fruit plant usa Cocoa.',
    },
    {
      field: 'item.snake-fruit.nameEn',
      catalogValue: 'Snake fruit',
      sourceLabel: 'A página Fruit plant rotula Snakefruit',
      sourceId: 'wiki-fruit-plant',
      note: 'A tabela de culturas e o grupo Fruit usam Snake fruit. A página Fruit plant usa Snakefruit.',
    },
  ],
}

writeFileSync(join(catalogRoot, 'catalog.json'), `${JSON.stringify(catalog, null, 2)}\n`)
writeFileSync(join(ingestDir, 'icon-jobs.json'), `${JSON.stringify(iconJobs, null, 2)}\n`)
writeFileSync(
  join(ingestDir, 'ingest-report.json'),
  `${JSON.stringify(
    {
      catalogVersion: CATALOG_VERSION,
      items: catalogItems.length,
      recipes: recipes.length,
      offerings: templeOfferings.length,
      plantingFacts: plantingFacts.length,
      artisanUses: catalog.artisanUses.length,
      skippedGenericRequirements,
      skippedMissingQuantity,
      iconJobs: iconJobs.length,
    },
    null,
    2,
  )}\n`,
)

console.log(
  JSON.stringify(
    {
      items: catalogItems.length,
      recipes: recipes.length,
      offerings: templeOfferings.length,
      planting: plantingFacts.length,
      artisanUses: catalog.artisanUses.length,
      iconJobs: iconJobs.length,
      skippedGeneric: skippedGenericRequirements.length,
      skippedQuantity: skippedMissingQuantity.length,
    },
    null,
    2,
  ),
)
