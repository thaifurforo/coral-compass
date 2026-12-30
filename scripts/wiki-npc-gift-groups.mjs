import { giftItems } from './gift-completeness-items.mjs'
import { giftTitleKey, wikiTableRows, withoutWikiComments } from './wiki-npc-gift-utils.mjs'

const existingLabels = {
  artifact: 'All Artifact|All Artifacts', gem: 'All gems|Gems',
  fish: 'All fish|Fish', insect: 'All bugs|All insects', clam: 'All clams',
  fruit: 'All fruits|Any fruits', vegetable: 'All vegetables|Any vegetables',
  flower: 'All flowers|Flowers', egg: 'All eggs', milk: 'All milk|All milks',
  mushroom: 'All mushrooms|All mushroom', cheese: 'All cheese',
  mayonnaise: 'All mayonnaise', flour: 'All flour|Flour', honey: 'Honey',
  ore: 'Metal ores|Raw ores', bar: 'Metal bars', kelp: 'Kelps',
  'kelp-essence': 'All kelp essences|Kelp essences|Bottled kelps',
}

const categoryGroups = [
  ['jam', 'All jams|Any jams', 'Jams'], ['juice', 'Juice', 'Juices'],
  ['mead', 'All mead|Mead', 'Meads'], ['kimchi', 'Kimchi', 'Kimchis'],
  ['pickle', 'Pickled items', 'Pickles'], ['cooked-dish', 'All Cookings|All dish|Any cooked food', 'Cooked dishes'],
  ['artisan', 'All Artisan Goods', 'Artisan products'],
  ['ocean-crop', 'All Ocean crops|All Underwater Crops', 'Ocean crops'],
  ['beach-scavengeable', 'Beach gatherables|Beach scavengeables', 'Beach scavengeables'],
  ['scavengeable', 'All gatherable items|All Scavangeables', 'Scavengeables'],
  ['animal-product', 'Animal products', 'Animal products'], ['truffle', 'Truffles', 'Pig products'],
  ['grain', 'All grains', 'Grains'], ['shell', 'All Seashells|Shells', 'Shells'], ['cloth', 'All cloth', 'Cloths'],
]

const craftingGroups = [
  ['explosive', 'All explosives', ['explosive-i', 'explosive-ii', 'explosive-iii'], 'Crafting § Explosive'],
  ['fish-bait', 'Fish bait', ['small-fish-bait', 'medium-fish-bait', 'large-fish-bait'], 'Crafting § Catching & Bait'],
  ['fence', 'Fences', ['hay-fence', 'hedge-fence', 'makeshift-fence', 'scrap-fence', 'stone-fence', 'wooden-fence'], 'Crafting § Decor'],
  ['fertilizer', 'Fertilizer', ['fertilizer-i', 'fertilizer-ii', 'fertilizer-iii'], 'Produce Quality § Using Fertilizer e Crafting'],
  ['scarecrow', 'All scarecrow', ['makeshift-scarecrow', 'ordinary-scarecrow'], 'Crafting § Farming Tools'],
]

function subset(map, predicate) {
  return new Map([...map].filter(([id]) => predicate(id)))
}

export function confirmedGiftGroups({ catalog, pages, categories, inputs, itemFor }) {
  const existing = new Map()
  const groups = new Map()
  const labels = new Map()
  const bind = (id, names) => {
    for (const name of names.split('|')) labels.set(giftTitleKey(name), id)
  }
  const extraMembers = new Map()
  for (const entry of giftItems) {
    if (!entry.giftGroups || !pages[entry.page]) continue
    const itemId = itemFor(entry.title)
    if (!itemId) continue
    for (const groupId of entry.giftGroups) {
      if (!extraMembers.has(groupId)) extraMembers.set(groupId, new Map())
      extraMembers.get(groupId).set(itemId, entry.page)
    }
  }
  const add = (id, names, baseMembers, evidence) => {
    const extra = extraMembers.get(id)
    const members = extra ? new Map([...baseMembers, ...extra]) : baseMembers
    if (members.size === 0) return
    const groupId = `gift-${id}`
    bind(groupId, names)
    groups.set(groupId, { labels: names.split('|'), members, evidence: extra ? `${evidence}; linhas nominais da captura oficial por membro` : evidence })
  }
  const category = (name) => categories.get(name) ?? new Map()
  for (const { groupId, itemId } of catalog.ingredientGroupMembers) {
    if (!existing.has(groupId)) existing.set(groupId, new Set())
    existing.get(groupId).add(itemId)
  }
  for (const [id, names] of Object.entries(existingLabels)) bind(`any-${id}`, names)
  for (const id of ['egg', 'milk', 'cheese', 'mayonnaise']) {
    if (!extraMembers.has(id)) continue
    const baseMembers = new Map([...(existing.get(`any-${id}`) ?? [])].map((itemId) => [itemId, `any-${id}`]))
    add(id, existingLabels[id], baseMembers, `Membros existentes de any-${id}`)
  }
  for (const [id, names, name] of categoryGroups) add(id, names, category(name), `Categoria oficial: ${name}`)

  const ocean = category('Ocean crops')
  const flowers = category('Flowers')
  const fruits = category('Fruits')
  const terrestrial = new Set(catalog.plantingFacts.filter((row) => row.cropKind !== 'ocean').map((row) => row.itemId))
  const landFlower = subset(flowers, (id) => !ocean.has(id))
  const oceanFlower = subset(flowers, (id) => ocean.has(id))
  add('land-crop', 'All land crops', subset(category('Crops'), (id) => terrestrial.has(id) && !ocean.has(id)), 'Crops e plantio terrestre confirmado, fora de Ocean crops')
  add('ocean-vegetable', 'All underwater vegetables', subset(ocean, (id) => category('Vegetables').has(id)), 'Ocean crops e Vegetables')
  add('land-flower', 'All land flowers', landFlower, 'Flowers fora de Ocean crops')
  add('ocean-flower', 'All underwater flower|All underwater flowers', oceanFlower, 'Flowers e Ocean crops')
  add('land-fruit', 'All land fruits', subset(fruits, (id) => !ocean.has(id)), 'Fruits fora de Ocean crops')
  add('fruit-tree-fruit', 'All fruit tree fruits', subset(fruits, (id) => category('Sapling crops').has(id)), 'Fruits e Sapling crops; lista Fruit tree')

  const productsWithInputs = (name, ingredients) => {
    const products = new Map()
    for (const [id, product] of category(name)) {
      const recipes = (inputs.get(id) ?? []).filter((ingredient) => ingredients.has(itemFor(ingredient)))
      if (recipes.length) products.set(id, { product, recipes })
    }
    return products
  }
  add('fruit-jam', 'All fruit jams|Fruit jam', productsWithInputs('Jams', fruits), 'Jams + Recipe e Fruits')
  add('fruit-juice', 'Fruit juice', productsWithInputs('Juices', fruits), 'Juices + Recipe e Fruits')
  add('land-honey', 'Land honey', productsWithInputs('Honeys', landFlower), 'Honeys + Recipe com flor terrestre')
  add('ocean-honey', 'Any underwater honey', productsWithInputs('Honeys', oceanFlower), 'Honeys + Recipe com flor oceânica')

  function artisanOrigin(seed) {
    const valid = new Set(seed)
    const products = new Map()
    let previousSize
    do {
      previousSize = products.size
      for (const [id, product] of category('Artisan products')) {
        const recipes = inputs.get(id)
        if (recipes?.length && recipes.every((ingredient) => valid.has(itemFor(ingredient)))) {
          products.set(id, { product, recipes })
          valid.add(id)
        }
      }
    } while (products.size !== previousSize)
    return products
  }
  const seaScavengeable = existing.get('any-sea-scavengeable') ?? new Set()
  const landInputs = [...category('Crops').keys(), ...category('Animal products').keys(),
    ...subset(category('Scavengeables'), (id) => !seaScavengeable.has(id)).keys()].filter((id) => !ocean.has(id))
  const landArtisan = artisanOrigin(landInputs)
  const oceanArtisan = artisanOrigin(ocean.keys())
  for (const id of landArtisan.keys()) {
    if (oceanArtisan.has(id)) throw new Error(`Origem terrestre e oceânica para ${id}.`)
  }
  add('land-artisan', 'All land artisan', landArtisan, 'Artisan products + cadeia Recipe até categoria terrestre')
  add('ocean-artisan', 'All ocean artisan', oceanArtisan, 'Artisan products + cadeia Recipe até Ocean crops')

  const critters = new Map()
  for (const { cells } of wikiTableRows(withoutWikiComments(pages.Critter?.wikitext ?? ''))) {
    if (cells.length < 11 || !cells[0].includes('iconNew')) continue
    const name = cells[1].trim().replace(/^\[\[([^|\]]+\|)?([^\]]+)\]\]$/, '$2')
    const id = itemFor(name)
    if (id) critters.set(id, name)
  }
  add('ocean-critter', 'All ocean critter', critters, 'Critter § List of critters, coluna Name')
  add('jellyfish', 'All jellyfish', subset(critters, (id) => /jellyfish/i.test(critters.get(id))), 'Critter § List of critters, espécies jellyfish')
  add('seahorse', 'All seahorse', subset(critters, (id) => /seahorse/i.test(critters.get(id))), 'Critter § List of critters, espécies seahorse')

  const crafting = new Map()
  for (const { cells } of wikiTableRows(withoutWikiComments(pages.Crafting?.wikitext ?? ''))) {
    const name = cells[0].match(/^\s*\{\{Icon\|([^|}]+)/i)?.[1]
    const id = name && itemFor(name)
    if (id) crafting.set(id, name)
  }
  for (const [id, names, ids, evidence] of craftingGroups) {
    add(id, names, subset(crafting, (itemId) => ids.includes(itemId)), evidence)
  }
  const drinks = category('Drinks')
  const keg = category('Crafted with keg')
  add('beer', 'Any beer', subset(drinks, (id) => keg.has(id) && ['beer', 'barley-beer'].includes(id)), 'Drinks e Crafted with keg, trigo/cevada')
  add('coffee', 'All coffee', subset(drinks, (id) => keg.has(id) && ['coffee', 'large-gesha-coffee'].includes(id)), 'Keg e All coffee § Antonio: bebidas feitas diretamente de Any Coffee Bean')
  return { existing, groups, labels }
}
