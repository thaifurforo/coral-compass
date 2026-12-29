import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { pngStructureIssue } from './audit-catalog.mjs'

const CAPTURED_AT = '2026-12-28'
const FILE_PAGE = 'https://coralisland.wiki/wiki/File:'

function wikiFile(termId, title, evidence) {
  return { termId, origin: 'wiki', reference: `${FILE_PAGE}${title}`, evidence }
}

const DRIED_SEA_ITEMS = [
  'dried-amber-pen-shell', 'dried-bay-scallop', 'dried-belon-oyster', 'dried-black-sea-urchin', 'dried-blood-clam',
  'dried-blue-mussel', 'dried-blue-oyster', 'dried-calico-scallop', 'dried-cherrystone-clam', 'dried-duck-mussel',
  'dried-eastern-oyster', 'dried-geoduck', 'dried-gooseneck-barnacle', 'dried-green-lip-mussel',
  'dried-green-sea-urchin', 'dried-heart-urchin', 'dried-horse-mussel', 'dried-jackknife-clam', 'dried-king-scallop',
  'dried-kumamoto-oyster', 'dried-mediterranean-scallop', 'dried-olympia-oyster', 'dried-pacific-oyster',
  'dried-patagonian-scallop', 'dried-purple-urchin', 'dried-quahog', 'dried-queen-scallop', 'dried-razor-clam',
  'dried-red-sea-urchin', 'dried-steamer-clam', 'dried-zebra-mussel',
]
const MUSHROOM_CHIPS = ['black-trumpet-chips', 'matsutake-chips', 'morel-chips', 'sea-mushroom-chips', 'shiitake-chips']
const FANDOM_ONLY_CHIPS = ['arame-chips', 'coral-cap-chips', 'kombu-chips', 'sea-grapes-chips', 'sea-lettuce-chips', 'seaweed-chips']

/** O jogo usa um só desenho para os produtos do Dehydrator, então os termos dividem arquivo e fonte. */
function dehydratorProducts(termIds, evidence) {
  return termIds.map((termId) => ({
    ...wikiFile(termId, '221Seafood_jerky.png', evidence),
    image: { id: 'seafood-jerky', name: 'Seafood jerky' },
  }))
}

/** `evidence` é exigida quando o título do arquivo na wiki não é o nome do termo. */
export const ICON_CANDIDATES = [
  wikiFile('decoy', '349Chicken_Decoy_trap.png', 'A página Cave of memories mostra este arquivo com o nome Decoy.'),
  wikiFile('glue-trap', '417Glue_trap.png'),
  wikiFile('shock-trap', '452Shock_trap.png'),
  wikiFile('slime-trap', '471Slime_trap.png'),
  wikiFile('spring-trap', '506Spring_trap.png'),
  wikiFile('poplar-seeds', 'Poplar_seeds.png'),
  wikiFile('mahogany-seeds', 'Mahogany_seeds.png'),
  wikiFile('mushroom-tree-seeds', 'Mushroom_tree_seed.png', 'A tabela Mushroom Tree da página Cave of memories mostra este arquivo na linha Mushroom tree.'),
  wikiFile('large-buffalo-milk', 'Buffalo_Milk_L.png', 'A página Artisan Equipment mostra este arquivo com o nome Large Buffalo Milk.'),
  wikiFile('large-ostrich-mayonnaise', 'Large_ostritch_mayonnaise.png', 'A página Artisan Equipment mostra este arquivo com o nome Large ostritch mayonnaise, grafia da wiki para ostrich.'),
  wikiFile('large-century-ostrich-egg', 'Large_ostritch_century_egg.png', 'A página Artisan Equipment mostra este arquivo com o nome Large Century Ostritch Egg, grafia da wiki para ostrich.'),
  wikiFile('black-sea-urchin', 'Black_urchin_sea.png', 'A página Underwater Farming usa este arquivo. A wiki nomeia Green urchin sea e Red urchin sea na mesma ordem para Green sea urchin e Red sea urchin.'),
  wikiFile('goat-yogurt', 'Goat_yoghurt.png', 'O arquivo tem o nome do item na grafia yoghurt.'),
  wikiFile('pickled-bluecole', 'Bluecole_pickles.png', 'O arquivo nomeia a conserva desta cultura. Ressalva: a página Artisan Equipment também o usa como ilustração genérica, com o nome Ocean Pickled Vegetable.'),
  wikiFile('pickled-red-reefbud', 'Red_reefbud_pickles.png', 'O arquivo nomeia a conserva desta cultura.'),
  wikiFile('pickled-spring-sealeaf', 'Spring_sealeaf_pickles.png', 'O arquivo nomeia a conserva desta cultura.'),
  wikiFile('pickled-twinshade-sealeaf', 'Twinshade_sealeaf_pickles.png', 'O arquivo nomeia a conserva desta cultura. Ressalva: a página Artisan Equipment também o usa como ilustração genérica, com o nome Any Ocean pickles.'),
  wikiFile('any-sea-scavengeable', 'Any_sea_scavengeable.png'),
  wikiFile('any-tree-seed', 'Any_tree_seed.webp'),
  wikiFile('any-flower', 'Any_flower.png'),
  wikiFile('any-ore', 'Any_ore.png'),
  wikiFile('any-monster-essence', 'Any_monster_essence.png'),
  wikiFile('any-dried-scavengeable', 'Dried_scavengeable.png', 'A página Lake Temple mostra este arquivo para o ingrediente Any dried scavengeable.'),
  ...dehydratorProducts(DRIED_SEA_ITEMS, 'Conferência da mantenedora na tela do jogo em 2026-12-28: os itens do mar secos usam este desenho. A página Artisan Equipment o chama de Dried Snack.'),
  ...dehydratorProducts(MUSHROOM_CHIPS, 'A página Artisan Equipment usa este arquivo para Mushroom Chips. Produto não visto na tela do jogo; na Fandom, o arquivo do produto redireciona para Seafood jerky.png.'),
  ...dehydratorProducts(FANDOM_ONLY_CHIPS, 'Produto não visto na tela do jogo nem nomeado na wiki oficial. Só a Fandom confirma: o arquivo do produto redireciona para Seafood jerky.png.'),
]

function fold(value) {
  return String(value ?? '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
}

function fileTitle(reference) {
  let name
  try {
    name = decodeURIComponent(reference.slice(FILE_PAGE.length))
  } catch {
    return ''
  }
  return fold(name.replace(/\.[a-z]+$/i, '').replace(/^\d+(?=[a-z])/i, ''))
}

function candidateIssue(candidate, term, terms) {
  if (candidate.origin !== 'wiki' || !String(candidate.reference).startsWith(FILE_PAGE)) return 'origem-invalida'
  const title = fileTitle(candidate.reference)
  if (!title) return 'referencia-invalida'
  if (title !== fold(term.nameEn)) {
    const namesOtherTerm = terms.some((entry) =>
      ['item', 'machine', 'ingredient-group'].includes(entry.kind) && fold(entry.nameEn) === title)
    if (namesOtherTerm) return 'imagem-de-outro-termo'
    if (!candidate.evidence) return 'vinculo-nao-comprovado'
  }
  if (!candidate.bytes) return 'arquivo-ausente'
  const issue = pngStructureIssue(candidate.bytes)
  return issue === 'arquivo-invalido' ? 'imagem-ilegivel' : issue
}

export function resolveIconCandidates(catalog, candidates) {
  const terms = new Map(catalog.terms.map((term) => [term.id, term]))
  const items = new Map(catalog.items.map((item) => [item.id, item]))
  const icons = new Map(catalog.icons.map((icon) => [icon.termId, icon]))
  const isMissing = (termId) => icons.get(termId)?.iconStatus !== 'informed'

  const productTermIds = new Map()
  const links = []
  for (const recipe of catalog.recipes) {
    const product = recipe.outputGroupId ? null : items.get(recipe.outputItemId)
    if (!product) continue
    productTermIds.set(recipe.termId, product.termId)
    if (isMissing(recipe.termId)) {
      links.push({ recipeId: recipe.id, recipeTermId: recipe.termId, itemId: product.id, termId: product.termId })
    }
  }

  const requests = new Map()
  for (const { termId } of [...catalog.items, ...catalog.ingredientGroups.filter((group) => !group.giftOnly)]) {
    if (isMissing(termId)) requests.set(termId, [])
  }
  for (const candidate of candidates) {
    const termId = productTermIds.get(candidate.termId) ?? candidate.termId
    if (!requests.has(termId)) requests.set(termId, [])
    requests.get(termId).push(candidate)
  }

  const accepted = []
  const pending = []
  for (const [termId, options] of requests) {
    const term = terms.get(termId)
    if (!term) {
      pending.push({ termId, reason: 'termo-desconhecido' })
      continue
    }
    const checked = options.map((candidate) => ({ candidate, issue: candidateIssue(candidate, term, catalog.terms) }))
    const valid = checked.filter((entry) => !entry.issue).map((entry) => entry.candidate)
    if (valid.length > 0 && valid.every((candidate) => valid[0].bytes.equals(candidate.bytes))) {
      const { reference, bytes, image = { id: termId, name: term.nameEn } } = valid[0]
      accepted.push({ termId, image, assetPath: `icons/${image.id}.png`, reference, bytes })
      continue
    }
    const reason = valid.length > 0 ? 'candidatos-divergentes' : checked[0]?.issue ?? 'sem-imagem-na-fonte'
    pending.push({ termId, nameEn: term.nameEn, reason, references: options.map((candidate) => candidate.reference) })
  }
  return { accepted, pending, links }
}

export function applyIconCandidates(catalog, { accepted, links }) {
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
  const icons = new Map(catalog.icons.map((icon) => [icon.termId, icon]))

  for (const { termId, image, assetPath, reference } of accepted) {
    const sourceId = `wiki-${image.id}-file`
    sources.set(sourceId, { id: sourceId, name: `${image.name} icon`, kind: 'wiki', url: reference, capturedAt: CAPTURED_AT })
    icons.set(termId, { termId, assetPath, iconStatus: 'informed', sourceId })
  }
  for (const { recipeTermId, termId } of links) {
    const icon = icons.get(termId)
    if (icon?.iconStatus === 'informed') icons.set(recipeTermId, { ...icon, termId: recipeTermId })
  }
  return { ...catalog, sources: [...sources.values()], icons: [...icons.values()] }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const catalogPath = join(root, 'catalog', 'catalog.json')
  const iconsDir = join(root, 'catalog', 'icons')
  const captureDir = join(root, '.ingest', 'icons')
  const catalog = JSON.parse(readFileSync(catalogPath, 'utf8'))

  const candidates = ICON_CANDIDATES.map((candidate) => {
    const file = [captureDir, iconsDir].map((dir) => join(dir, `${candidate.image?.id ?? candidate.termId}.png`)).find((path) => existsSync(path))
    return { ...candidate, bytes: file && readFileSync(file) }
  })
  const result = resolveIconCandidates(catalog, candidates)

  const images = new Map(result.accepted.map(({ image, bytes }) => [image.id, bytes]))
  for (const [id, bytes] of images) {
    writeFileSync(join(iconsDir, `${id}.png`), bytes)
  }
  writeFileSync(catalogPath, `${JSON.stringify(applyIconCandidates(catalog, result), null, 2)}\n`)
  mkdirSync(join(root, '.ingest'), { recursive: true })
  writeFileSync(join(root, '.ingest', 'icon-pending.json'), `${JSON.stringify({ pending: result.pending, links: result.links }, null, 2)}\n`)
  console.log(`termos-aceitos=${result.accepted.length} imagens=${images.size} pendentes=${result.pending.length} receitas-vinculadas=${result.links.length}`)
}
