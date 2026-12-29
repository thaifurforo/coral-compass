import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { applyGamePtBr, summarizePtBr } from './map-game-ptbr.mjs'
import { canonicalMergedItemName } from './item-wiki-title-overrides.mjs'

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const catalogPath = join(root, 'catalog', 'catalog.json')
const catalogRoot = join(root, 'catalog')
const entriesPath = join(root, '.ingest', 'game-locres', 'entries.json')
const artisanPath = join(root, '.ingest', 'artisan.json')
const timesPath = join(root, '.ingest', 't19-artisan-times.json')
const dehydratorPath = join(root, '.ingest', 't19-dehydrator.json')
const CAPTURED_AT = '2026-12-26'
const CATALOG_VERSION = 'mvp-0.6.0'

const NAME_ALIASES = {
  'green lipped mussel': 'Green lip mussel',
  'dried sea mushroom': 'Sea mushroom chips',
  'c.i. jo': 'CI JO',
}

const GEMS = [
  'Amber', 'Amethyst', 'Aquamarine', 'Azurite', 'Beryl', 'Black opal', 'Blue quartz', 'Crystal',
  'Diamond', 'Diorite', 'Emerald', 'Fire agate', 'Garnet', 'Granite', 'Jade', 'Jasper', 'Labradorite',
  'Lepidolite', 'Marble', 'Moonstone', 'Morganite', 'Onyx', 'Opal', 'Peridot', 'Pink crystal',
  'Pink diamond', 'Purple crystal', 'Quartz', 'Red beryl', 'Rhodonite', 'Rose quartz', 'Ruby',
  'Serpentine', 'Topaz', 'Variscite',
]
const FOSSILS = [
  'Brontosaurus hip', 'Brontosaurus leg', 'Brontosaurus skull', 'Brontosaurus spine', 'Brontosaurus tail',
  'Brontosaurus torso', 'Gallimimus claw', 'Gallimimus pelvis', 'Gallimimus skull', 'Gallimimus spine',
  'Gallimimus tail', 'Gallimimus torso', 'Mammoth claw', 'Mammoth leg', 'Mammoth skull', 'Mammoth spine',
  'Mammoth tail', 'Mammoth torso', 'Mosasaurus arm', 'Mosasaurus leg', 'Mosasaurus skull',
  'Mosasaurus spine', 'Mosasaurus tail', 'Mosasaurus torso', 'Plesiosaurus leg', 'Plesiosaurus pelvis',
  'Plesiosaurus skull', 'Plesiosaurus spine', 'Plesiosaurus tail', 'Plesiosaurus torso', 'Pterodactyl arm',
  'Pterodactyl leg', 'Pterodactyl skull', 'Pterodactyl spine', 'Pterodactyl tail', 'Pterodactyl torso',
  'Stegosaurus claw', 'Stegosaurus leg', 'Stegosaurus skull', 'Stegosaurus spine', 'Stegosaurus tail',
  'Stegosaurus torso', 'Triceratops arm', 'Triceratops leg', 'Triceratops pelvis', 'Triceratops skull',
  'Triceratops tail', 'Triceratops torso', 'Tyrannosaurus arm', 'Tyrannosaurus claw', 'Tyrannosaurus leg',
  'Tyrannosaurus skull', 'Tyrannosaurus spine', 'Tyrannosaurus torso', 'Velociraptor claw',
  'Velociraptor leg', 'Velociraptor skull', 'Velociraptor spine', 'Velociraptor tail', 'Velociraptor torso',
]
const ARTIFACTS = [
  'Ancient battery', 'Ancient compass', 'Ancient map', 'Ancient rainbow armband', 'Batik shawl',
  'Beach snow globe', 'Beaded necklace', 'Blue mask', 'Broken blade', 'Broken sundial', 'Bronze hammer',
  'Bronze statue', 'C.I. Jo', 'Carved ring holder', 'Cassete player', 'Ceramic vase', 'Chipped helmet',
  'Chipped pottery jug', 'Clay vessel', 'Crystal ball', "Dragon's tears", "Dragon's trisula", 'Dumbphone',
  'Flying dragon teapot', "Gardonite ring", 'Gemstone beads', 'Gemstone bonsai', 'Gemstone candlestick',
  'Gemstone hourglass', 'Glass bowl', 'Glass star', 'Gold earring', 'Gold fish', 'Golden bell',
  'Golden keris', 'Green mask', 'Hammerstone', 'Harpoon', 'Jade hair stick', 'Jade locket',
  'Jasmine crown', 'Leather parchment', 'Magic lamp', 'Masquerade mask', 'Metal boot',
  'Moonlight earrings', 'Optical glass prism', 'Oversized spoon', 'Pearl brooch', 'Pearl chain',
  'Prehistoric bowl', 'Red mask', 'Royal bowl', 'Ruby hairpin', 'Rusty anchor', 'Rusty spear',
  'Salt lamp', 'Shadow puppet', 'Shell anklet', "Ship's wheel", 'Silver fork', 'Silver sandal',
  'Silver spoon', 'Sky disk', 'Small figurine', 'Snow globe', 'Stingray jewel plate', 'Stone hand axe',
  'Stone portrait', 'Terracotta soldier', 'Terrarium pendant', 'Town model', 'Underwater tablet',
  'Unfinished clay statue', 'Vinyl record', 'Water bottle', 'Wood carving', 'Wooden hand fan',
]
const CRITTERS = [
  'Arrow crab', 'Atolla jellyfish', 'Bloodbelly comb jellyfish', 'Blue crab', 'Blue lobster',
  'Blue starfish', 'Brisingida starfish', 'Calico lobster', 'Cannonball jellyfish',
  'Cauliflower jellyfish', 'Chambered nautilus', 'Common starfish', 'Cotton candy lobster',
  'Crown-of-thorns starfish', 'Eight-armed sea star', 'Flowerhat jellyfish', 'Fuchsia flatworm',
  'Giant isopod', 'Giraffe seahorse', 'Harlequin shrimp', 'Hedgehog seahorse', 'Hermit crab',
  'Horseshoe crab', "Jayakar's seahorse", 'Leafy seadragon', 'Mantis shrimp', 'Mauve stinger jellyfish',
  'Pink meanie jellyfish', 'Pom-pom crab', 'Red knob starfish', 'Ruby seadragon', 'Sea anemone',
  'Sea slug', 'Sexy shrimp', "Shiho's seahorse", 'Skunk cleaner shrimp', 'Split-colored lobster',
  'Stone crab', 'Sunflower sea star', 'Tigertail seahorse', 'Upside-down jellyfish',
  "Venus's flower basket", 'Whelk', 'White-spotted jellyfish', 'Yeti crab',
]

const GROUP_DEFS = [
  { id: 'any-gem', nameEn: 'Any gem', members: GEMS },
  { id: 'any-fossil', nameEn: 'Any Fossil', members: FOSSILS },
  { id: 'any-artifact', nameEn: 'Any Artifact', members: ARTIFACTS },
  { id: 'any-bar', nameEn: 'Any bar', members: ['Bronze bar', 'Silver bar', 'Gold bar', 'Osmium bar'] },
  { id: 'any-kelp', nameEn: 'Any kelp', members: ['Bronze kelp', 'Silver kelp', 'Gold kelp', 'Osmium kelp'] },
  {
    id: 'any-kelp-essence',
    nameEn: 'Any kelp essence',
    members: ['Bronze kelp essence', 'Silver kelp essence', 'Gold kelp essence', 'Osmium kelp essence'],
  },
  {
    id: 'any-monster-essence',
    nameEn: 'Any Monster Essence',
    members: ['Monster essence', 'Dark essence', 'Earth essence', 'Flame essence', 'Water essence', 'Wind essence'],
  },
  { id: 'any-organic', nameEn: 'Any Organic', members: [] },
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

function canonicalName(name) {
  const trimmed = String(name)
    .replace(/^File:/i, '')
    .replace(/\.png$/i, '')
    .replace(/\s*\(page does not exist\)\s*$/i, '')
    .replace(/\s*[×x]\s*\d+\s*$/i, '')
    .trim()
  return NAME_ALIASES[fold(trimmed)] || canonicalMergedItemName(trimmed)
}

function parseYield(text) {
  const match = String(text).match(/[×x]\s*(\d+)\s*$/i)
  return match ? Number(match[1]) : 1
}

function parseIngredientParts(text) {
  const parts = []
  const pattern = /(.+?)\s*[×x]\s*(\d+)(?=\s|$)/gi
  let match
  while ((match = pattern.exec(String(text)))) {
    parts.push({ name: canonicalName(match[1]), quantity: Number(match[2]) })
  }
  return parts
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

function findTerm(catalog, nameEn) {
  const folded = fold(nameEn)
  return catalog.terms.find(
    (term) => fold(term.nameEn) === folded && (term.kind === 'item' || term.kind === 'machine' || term.kind === 'ingredient-group'),
  )
}

function ensureItem(catalog, nameEn, sourceId) {
  const existing = findTerm(catalog, nameEn)
  if (existing && (existing.kind === 'item' || existing.kind === 'machine')) {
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
  if (!catalog.terms.some((term) => term.id === id)) {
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
  }
  return id
}

function ensureGroup(catalog, def, sourceId) {
  if (!catalog.terms.some((term) => term.id === def.id)) {
    catalog.terms.push({
      id: def.id,
      kind: 'ingredient-group',
      nameEn: def.nameEn,
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId,
    })
    catalog.icons.push(iconFor(def.id, sourceId))
  }
  if (!catalog.ingredientGroups.some((group) => group.id === def.id)) {
    catalog.ingredientGroups.push({ id: def.id, termId: def.id })
  }
  const missing = []
  for (const memberName of def.members) {
    const term = findTerm(catalog, canonicalName(memberName))
    if (!term || (term.kind !== 'item' && term.kind !== 'machine')) {
      missing.push(memberName)
      continue
    }
    if (
      !catalog.ingredientGroupMembers.some(
        (member) => member.groupId === def.id && member.itemId === term.id,
      )
    ) {
      catalog.ingredientGroupMembers.push({ groupId: def.id, itemId: term.id })
    }
  }
  return missing
}

function machineIdByName(catalog, nameEn) {
  const term = catalog.terms.find((entry) => fold(entry.nameEn) === fold(nameEn) && entry.kind === 'machine')
  return term?.id ?? slug(nameEn)
}

function addArtisanUse(catalog, itemId, machineTermId, productItemId, sourceId) {
  if (
    catalog.artisanUses.some(
      (row) =>
        row.itemId === itemId && row.machineTermId === machineTermId && row.productItemId === productItemId,
    )
  ) {
    return
  }
  catalog.artisanUses.push({ itemId, machineTermId, productItemId, sourceId })
}

function publishRecipe(catalog, recipe, ingredients, sourceId) {
  if (catalog.recipes.some((entry) => entry.id === recipe.id)) {
    return false
  }
  if (!catalog.terms.some((term) => term.id === recipe.id)) {
    catalog.terms.push({
      id: recipe.id,
      kind: 'recipe',
      nameEn: recipe.nameEn,
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId,
    })
  }
  const productIcon = catalog.icons.find((icon) => icon.termId === recipe.outputItemId)
  catalog.icons.push({
    termId: recipe.id,
    assetPath: productIcon?.assetPath,
    iconStatus: productIcon?.iconStatus === 'informed' ? 'informed' : 'missing',
    sourceId: productIcon?.sourceId || sourceId,
  })
  catalog.recipes.push({
    id: recipe.id,
    termId: recipe.id,
    kind: 'processing',
    utensilId: null,
    machineId: recipe.machineId,
    processingTime: recipe.processingTime,
    processingTimeStatus: recipe.processingTime ? 'informed' : 'missing',
    outputItemId: recipe.outputItemId,
    outputQuantity: recipe.outputQuantity,
    outputGroupId: recipe.outputGroupId ?? null,
  })
  ingredients.forEach((ingredient, index) => {
    catalog.recipeIngredients.push({
      recipeId: recipe.id,
      position: index + 1,
      quantity: ingredient.quantity,
      itemId: ingredient.itemId,
      groupId: ingredient.groupId,
      alternativeKey: ingredient.alternativeKey ?? null,
    })
    if (ingredient.itemId) {
      addArtisanUse(catalog, ingredient.itemId, recipe.machineId, recipe.outputItemId, sourceId)
    }
    if (ingredient.groupId) {
      for (const member of catalog.ingredientGroupMembers.filter((entry) => entry.groupId === ingredient.groupId)) {
        addArtisanUse(catalog, member.itemId, recipe.machineId, recipe.outputItemId, sourceId)
      }
    }
  })
  catalog.fieldTraces.push({
    entityKind: 'recipe',
    entityId: recipe.id,
    fieldName: 'ingredients',
    sourceId,
  })
  catalog.fieldTraces.push({
    entityKind: 'recipe',
    entityId: recipe.id,
    fieldName: 'machine',
    sourceId,
  })
  return true
}

function resolveIngredient(catalog, name, sourceId) {
  const group = catalog.ingredientGroups.find((entry) => {
    const term = catalog.terms.find((item) => item.id === entry.termId)
    return term && fold(term.nameEn) === fold(name)
  })
  if (group) {
    return { groupId: group.id, itemId: null }
  }
  const itemId = ensureItem(catalog, canonicalName(name), sourceId)
  return { groupId: null, itemId }
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))
const entries = JSON.parse(readFileSync(entriesPath, 'utf8'))
const artisan = JSON.parse(readFileSync(artisanPath, 'utf8'))
const times = JSON.parse(readFileSync(timesPath, 'utf8'))
const dehydratorRows = JSON.parse(readFileSync(dehydratorPath, 'utf8'))

const sources = [
  ['wiki-artisan', 'Artisan product', 'https://coralisland.wiki/wiki/Artisan_product'],
  ['wiki-furnace', 'Furnace', 'https://coralisland.wiki/wiki/Furnace'],
  ['wiki-kiln', 'Kiln', 'https://coralisland.wiki/wiki/Kiln'],
  ['wiki-extractor', 'Extractor', 'https://coralisland.wiki/wiki/Extractor'],
  ['wiki-recycling-machine', 'Recycling machine', 'https://coralisland.wiki/wiki/Recycling_machine'],
  ['wiki-compost-bin', 'Compost bin', 'https://coralisland.wiki/wiki/Compost_bin'],
  ['fandom-dehydrator', 'Dehydrator (conferência Fandom)', 'https://coralisland.fandom.com/wiki/Dehydrator'],
  ['fandom-hay', 'Hay (conferência Fandom)', 'https://coralisland.fandom.com/wiki/Hay'],
  ['fandom-slime-of-transmutation', 'Slime of transmutation (conferência Fandom)', 'https://coralisland.fandom.com/wiki/Slime_of_transmutation'],
  ['fandom-slime-of-replication', 'Slime of replication (conferência Fandom)', 'https://coralisland.fandom.com/wiki/Slime_of_replication'],
  ['fandom-solar-panel', 'Solar panel (conferência Fandom)', 'https://coralisland.fandom.com/wiki/Solar_panel'],
  ['fandom-mushroom-log', 'Mushroom log (conferência Fandom)', 'https://coralisland.fandom.com/wiki/Mushroom_log'],
]
for (const [id, name, url] of sources) {
  ensureSource(catalog, { id, name, kind: 'wiki', url, capturedAt: CAPTURED_AT })
}

ensureItem(catalog, 'Flyer', 'wiki-compost-bin')

const skippedMembers = {}
for (const def of GROUP_DEFS) {
  if (def.id === 'any-organic') {
    continue
  }
  skippedMembers[def.id] = ensureGroup(catalog, def, def.id.startsWith('any-monster') ? 'fandom-slime-of-replication' : 'wiki-compost-bin')
}

const organicIds = new Set()
for (const fact of catalog.plantingFacts) {
  organicIds.add(fact.itemId)
}
for (const groupId of [
  'any-fish',
  'any-insect',
  'any-flower',
  'any-fruit',
  'any-vegetable',
  'any-sea-scavengeable',
  'any-tree-seed',
  'any-mushroom',
  'any-clam',
  'any-mussel',
  'any-kelp',
]) {
  for (const member of catalog.ingredientGroupMembers.filter((entry) => entry.groupId === groupId)) {
    organicIds.add(member.itemId)
  }
}
for (const name of [...CRITTERS, 'Pine cone', 'Bronze kelp', 'Silver kelp', 'Gold kelp', 'Osmium kelp']) {
  const term = findTerm(catalog, name)
  if (term) {
    organicIds.add(term.id)
  }
}
ensureGroup(
  catalog,
  {
    id: 'any-organic',
    nameEn: 'Any Organic',
    members: [...organicIds].map((id) => catalog.terms.find((term) => term.id === id)?.nameEn).filter(Boolean),
  },
  'fandom-compost-bin',
)
ensureSource(catalog, {
  id: 'fandom-compost-bin',
  name: 'Compost bin (conferência Fandom)',
  kind: 'wiki',
  url: 'https://coralisland.fandom.com/wiki/Compost_bin',
  capturedAt: CAPTURED_AT,
})

const published = []
const unmatched = []

for (const row of artisan.rows.filter((entry) => entry.section !== 'Crafted')) {
  const productName = canonicalName(row.productLinks[0] || row.productText)
  const outputQuantity = parseYield(row.productText)
  const machineId = machineIdByName(catalog, row.section)
  const sourceId = 'wiki-artisan'
  const outputItemId = ensureItem(catalog, productName, sourceId)
  const parsed = parseIngredientParts(row.ingText)
  if (parsed.length === 0) {
    unmatched.push({ name: productName, reason: `ingredientes sem quantidade: ${row.ingText}` })
    continue
  }
  const ingredients = parsed.map((part) => ({
    ...resolveIngredient(catalog, part.name, sourceId),
    quantity: part.quantity,
  }))
  const firstIng = slug(parsed[0].name)
  // Mantém o id publicado, mesmo quando a captura muda a grafia do ingrediente.
  const recipeId = slug(productName) === 'pickled-brussel-sprouts' && machineId === 'mason-jar' && firstIng === 'brussel-sprouts'
    ? 'recipe-pickled-brussel-sprouts-mason-jar-brussel-sprout'
    : `recipe-${slug(productName)}-${machineId}-${firstIng}`
  const timeKey = `${row.productText}||${row.ingText}`
  const ok = publishRecipe(
    catalog,
    {
      id: recipeId,
      nameEn: productName,
      machineId,
      processingTime: times[timeKey] || null,
      outputItemId,
      outputQuantity,
    },
    ingredients,
    sourceId,
  )
  if (ok) {
    published.push(recipeId)
  }
}

for (const row of dehydratorRows) {
  const productName = canonicalName(row.productText)
  const outputItemId = ensureItem(catalog, productName, 'fandom-dehydrator')
  const parsed = parseIngredientParts(row.ingText)
  const ingredients = parsed.map((part) => ({
    ...resolveIngredient(catalog, part.name, 'fandom-dehydrator'),
    quantity: part.quantity,
  }))
  const recipeId = `recipe-${slug(productName)}-dehydrator-${slug(parsed[0].name)}`
  if (
    publishRecipe(
      catalog,
      {
        id: recipeId,
        nameEn: productName,
        machineId: 'dehydrator',
        processingTime: row.time,
        outputItemId,
        outputQuantity: parseYield(row.productText),
      },
      ingredients,
      'fandom-dehydrator',
    )
  ) {
    published.push(recipeId)
  }
}

publishRecipe(
  catalog,
  {
    id: 'recipe-hay-dehydrator-fiber',
    nameEn: 'Hay',
    machineId: 'dehydrator',
    processingTime: '2h',
    outputItemId: 'hay',
    outputQuantity: 1,
  },
  [{ itemId: 'fiber', groupId: null, quantity: 2 }],
  'fandom-hay',
)
published.push('recipe-hay-dehydrator-fiber')

const resourceRecipes = [
  {
    sourceId: 'wiki-furnace',
    machineId: 'furnace',
    rows: [
      ['Bronze bar', 1, 'Bronze ore × 5 Coal × 1', '1h'],
      ['Silver bar', 1, 'Silver ore × 5 Coal × 1', '12h'],
      ['Gold bar', 1, 'Gold ore × 5 Coal × 1', '24h'],
      ['Osmium bar', 1, 'Osmium ore × 5 Coal × 1', '36h'],
    ],
  },
  {
    sourceId: 'wiki-kiln',
    machineId: 'kiln',
    rows: [
      ['Coal', 1, 'Wood × 4', '30m'],
      ['Glass', 1, 'Scrap × 3', '30m'],
      ['Glass', 1, 'Stone × 10', '30m'],
    ],
  },
  {
    sourceId: 'wiki-extractor',
    machineId: 'extractor',
    rows: [
      ['Bronze kelp essence', 1, 'Bronze kelp × 10 Glass × 1', '6h'],
      ['Silver kelp essence', 1, 'Silver kelp × 10 Glass × 1', '12h'],
      ['Gold kelp essence', 1, 'Gold kelp × 10 Glass × 1', '24h'],
      ['Osmium kelp essence', 1, 'Osmium kelp × 10 Glass × 1', '36h'],
    ],
  },
  {
    sourceId: 'fandom-slime-of-transmutation',
    machineId: 'slime-of-transmutation',
    rows: [
      ['Silver ore', 1, 'Bronze ore × 3', '6h'],
      ['Gold ore', 1, 'Silver ore × 3', '6h'],
      ['Osmium ore', 1, 'Gold ore × 3', '6h'],
      ['Silver bar', 1, 'Bronze bar × 3', '6h'],
      ['Gold bar', 1, 'Silver bar × 3', '6h'],
      ['Osmium bar', 1, 'Gold bar × 3', '6h'],
      ['Silver kelp', 1, 'Bronze kelp × 3', '6h'],
      ['Gold kelp', 1, 'Silver kelp × 3', '6h'],
      ['Osmium kelp', 1, 'Gold kelp × 3', '6h'],
      ['Silver kelp essence', 1, 'Bronze kelp essence × 3', '6h'],
      ['Gold kelp essence', 1, 'Silver kelp essence × 3', '6h'],
      ['Osmium kelp essence', 1, 'Gold kelp essence × 3', '6h'],
    ],
  },
]

for (const machine of resourceRecipes) {
  for (const [productName, quantity, ingredientText, time] of machine.rows) {
    const parsed = parseIngredientParts(ingredientText)
    const outputItemId = ensureItem(catalog, productName, machine.sourceId)
    const recipeId = `recipe-${slug(productName)}-${machine.machineId}-${slug(parsed[0].name)}`
    if (
      publishRecipe(
        catalog,
        {
          id: recipeId,
          nameEn: productName,
          machineId: machine.machineId,
          processingTime: time,
          outputItemId,
          outputQuantity: quantity,
        },
        parsed.map((part) => ({
          ...resolveIngredient(catalog, part.name, machine.sourceId),
          quantity: part.quantity,
        })),
        machine.sourceId,
      )
    ) {
      published.push(recipeId)
    }
  }
}

publishRecipe(
  catalog,
  {
    id: 'recipe-scrap-recycling-machine-trash',
    nameEn: 'Scrap',
    machineId: 'recycling-machine',
    processingTime: '30m',
    outputItemId: 'scrap',
    outputQuantity: 1,
  },
  [
    { itemId: 'trash', groupId: null, quantity: 2, alternativeKey: 'scrap-input' },
    { itemId: 'flyer', groupId: null, quantity: 2, alternativeKey: 'scrap-input' },
  ],
  'wiki-recycling-machine',
)
published.push('recipe-scrap-recycling-machine-trash')

publishRecipe(
  catalog,
  {
    id: 'recipe-compost-compost-bin-trash',
    nameEn: 'Compost',
    machineId: 'compost-bin',
    processingTime: '30m',
    outputItemId: 'compost',
    outputQuantity: 1,
  },
  [
    { itemId: 'trash', groupId: null, quantity: 2, alternativeKey: 'compost-trash' },
    { itemId: 'flyer', groupId: null, quantity: 2, alternativeKey: 'compost-trash' },
  ],
  'wiki-compost-bin',
)
published.push('recipe-compost-compost-bin-trash')

publishRecipe(
  catalog,
  {
    id: 'recipe-compost-compost-bin-any-organic',
    nameEn: 'Compost',
    machineId: 'compost-bin',
    processingTime: '2h 30m',
    outputItemId: 'compost',
    outputQuantity: 5,
  },
  [{ itemId: null, groupId: 'any-organic', quantity: 1 }],
  'wiki-compost-bin',
)
published.push('recipe-compost-compost-bin-any-organic')

const replicationGroups = [
  ['any-gem', 'Any gem'],
  ['any-fossil', 'Any Fossil'],
  ['any-artifact', 'Any Artifact'],
  ['any-ore', 'Any ore'],
  ['any-bar', 'Any bar'],
  ['any-monster-essence', 'Any Monster Essence'],
  ['any-kelp', 'Any kelp'],
  ['any-kelp-essence', 'Any kelp essence'],
]
for (const [groupId, nameEn] of replicationGroups) {
  const firstMember = catalog.ingredientGroupMembers.find((member) => member.groupId === groupId)
  if (!firstMember) {
    unmatched.push({ name: nameEn, reason: 'grupo sem membro no catálogo' })
    continue
  }
  const recipeId = `recipe-${groupId}-slime-of-replication`
  if (
    publishRecipe(
      catalog,
      {
        id: recipeId,
        nameEn,
        machineId: 'slime-of-replication',
        processingTime: null,
        outputItemId: firstMember.itemId,
        outputQuantity: 2,
        outputGroupId: groupId,
      },
      [{ itemId: null, groupId, quantity: 1 }],
      'fandom-slime-of-replication',
    )
  ) {
    published.push(recipeId)
  }
}

publishRecipe(
  catalog,
  {
    id: 'recipe-battery-solar-panel',
    nameEn: 'Battery',
    machineId: 'solar-panel',
    processingTime: '1d',
    outputItemId: 'battery',
    outputQuantity: 1,
  },
  [],
  'fandom-solar-panel',
)
published.push('recipe-battery-solar-panel')

for (const mushroom of ['Black trumpet', 'Matsutake', 'Morel', 'Shiitake']) {
  const itemId = ensureItem(catalog, mushroom, 'fandom-mushroom-log')
  const recipeId = `recipe-${slug(mushroom)}-mushroom-log-${slug(mushroom)}`
  if (
    publishRecipe(
      catalog,
      {
        id: recipeId,
        nameEn: mushroom,
        machineId: 'mushroom-log',
        processingTime: '2d',
        outputItemId: itemId,
        outputQuantity: 2,
      },
      [{ itemId, groupId: null, quantity: 1 }],
      'fandom-mushroom-log',
    )
  ) {
    published.push(recipeId)
  }
}

catalog.items.sort((left, right) => left.id.localeCompare(right.id))
catalog.artisanUses.sort((left, right) =>
  `${left.machineTermId}:${left.itemId}:${left.productItemId}`.localeCompare(
    `${right.machineTermId}:${right.itemId}:${right.productItemId}`,
  ),
)

const withPtBr = applyGamePtBr(catalog, entries, CAPTURED_AT)
const termsById = new Map(withPtBr.terms.map((term) => [term.id, term]))
for (const recipe of withPtBr.recipes.filter((entry) => entry.kind === 'processing')) {
  const recipeTerm = termsById.get(recipe.termId)
  if (!recipeTerm || recipeTerm.ptBrStatus !== 'unconfirmed') {
    continue
  }
  const productTerm =
    termsById.get(recipe.outputGroupId ?? recipe.outputItemId) ||
    withPtBr.terms.find(
      (term) =>
        (term.kind === 'item' || term.kind === 'ingredient-group') &&
        fold(term.nameEn) === fold(recipeTerm.nameEn) &&
        (term.ptBrStatus === 'confirmed' || term.ptBrStatus === 'game-shows-english'),
    )
  if (!productTerm || (productTerm.ptBrStatus !== 'confirmed' && productTerm.ptBrStatus !== 'game-shows-english')) {
    continue
  }
  recipeTerm.namePtBr = productTerm.namePtBr
  recipeTerm.ptBrStatus = productTerm.ptBrStatus
  recipeTerm.sourceId = productTerm.sourceId
  if (productTerm.ptBrSourceId) {
    recipeTerm.ptBrSourceId = productTerm.ptBrSourceId
  }
  withPtBr.fieldTraces = withPtBr.fieldTraces.filter(
    (trace) =>
      !(trace.entityKind === 'term' && trace.entityId === recipeTerm.id && trace.fieldName === 'namePtBr'),
  )
  withPtBr.fieldTraces.push({
    entityKind: 'term',
    entityId: recipeTerm.id,
    fieldName: 'namePtBr',
    sourceId: recipeTerm.ptBrSourceId ?? recipeTerm.sourceId,
  })
}
withPtBr.manifest = {
  catalogVersion: CATALOG_VERSION,
  generatedAt: CAPTURED_AT,
  notes:
    'Catálogo com itens de consulta e crafting, receitas do menu Criação e receitas de processamento. Nomes em pt-BR confirmados pelo Game.locres da instalação local do jogo.',
}

writeFileSync(catalogPath, `${JSON.stringify(withPtBr, null, 2)}\n`)
const summary = summarizePtBr(withPtBr.terms)
console.log(
  JSON.stringify(
    {
      version: CATALOG_VERSION,
      published: published.length,
      processing: withPtBr.recipes.filter((recipe) => recipe.kind === 'processing').length,
      unmatched,
      skippedMembers,
      items: withPtBr.items.length,
      recipes: withPtBr.recipes.length,
      artisanUses: withPtBr.artisanUses.length,
      confirmed: summary.confirmed,
      gameShowsEnglish: summary.gameShowsEnglish,
      unconfirmed: summary.unconfirmed,
      unconfirmedTerms: withPtBr.terms
        .filter((term) => term.ptBrStatus === 'unconfirmed')
        .map((term) => `${term.id}:${term.nameEn}`),
    },
    null,
    2,
  ),
)
