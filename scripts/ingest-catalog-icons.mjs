import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { pngStructureIssue } from './audit-catalog.mjs'

const CAPTURED_AT = '2026-12-28'
const REVIEW_CAPTURED_AT = '2026-12-29'
const FILE_PAGE = 'https://coralisland.wiki/wiki/File:'
const MANUAL_ICON_TERMS = new Set(['any-bar', 'any-gem', 'any-kelp', 'any-kelp-essence', 'any-organic'])
const MANUAL_EXCEPTION = 'Exceção aprovada pela mantenedora em 2026-12-29: agrupamento de ícones reais do jogo em uma só imagem, feito com auxílio de IA apenas como conveniência de edição. A montagem poderia ter sido feita em um editor de imagens; nada foi gerado pela IA.'
const GAME_ICON_EVIDENCE = 'Resposta da mantenedora ao lote de revisão em 2026-12-29: imagem extraída do jogo; a Fandom pode ser registrada como extraída do jogo.'

function wikiFile(termId, title, evidence) {
  return { termId, origin: 'wiki', reference: `${FILE_PAGE}${title}`, evidence }
}

function gameIcon(termId, reference = GAME_ICON_EVIDENCE, evidence = GAME_ICON_EVIDENCE) {
  return { termId, origin: 'game', reference, evidence, capturedAt: REVIEW_CAPTURED_AT }
}

function manualIcon(termId, reference) {
  return { termId, origin: 'manual', reference: reference ?? MANUAL_EXCEPTION, evidence: MANUAL_EXCEPTION, capturedAt: REVIEW_CAPTURED_AT }
}

function reuseIcon(termId, targetTermId, evidence) {
  return { termId, origin: 'reuse', targetTermId, reference: evidence, evidence }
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
  gameIcon('pickled-labu', 'Fandom: https://coralisland.fandom.com/wiki/Pickled_labu?file=Pickled_labu.png. Imagem extraída do jogo.'),
  gameIcon('pickled-marinip', 'Fandom: https://coralisland.fandom.com/wiki/Pickled_marinip. Imagem extraída do jogo; a mantenedora confirmou que é a mesma ilustração de Pickled pink coralcap.'),
  gameIcon('pickled-pink-coralcap', 'Fandom: https://coralisland.fandom.com/wiki/Pickled_pink_coralcap?file=Pickled_pink_coralcap.png. Imagem extraída do jogo; a mantenedora confirmou que é a mesma ilustração de Pickled marinip.'),
  gameIcon('pickled-pumpkin', 'Resposta da mantenedora ao lote de revisão em 2026-12-29: imagem extraída do jogo; a mantenedora confirmou que é a mesma ilustração de Pickled sweet potato.'),
  gameIcon('pickled-sweet-potato', 'Fandom: https://coralisland.fandom.com/wiki/Pickled_pumpkin?file=Pickled_pumpkin.png. Imagem extraída do jogo; a mantenedora confirmou que é a mesma ilustração de Pickled pumpkin.'),
  gameIcon('pickled-wasabi', 'Fandom: https://coralisland.fandom.com/wiki/Pickled_wasabi. Imagem extraída do jogo.'),
  gameIcon('any-artifact', 'Fandom: https://coralisland.fandom.com/wiki/Artifact_(group)?file=Any_artifact.png. Imagem extraída do jogo.'),
  gameIcon('any-fossil', 'Fandom: https://coralisland.fandom.com/wiki/Fossil_(group). Imagem extraída do jogo.'),
  manualIcon('any-bar', 'Composição de ícones reais das barras do jogo em uma só imagem.'),
  manualIcon('any-gem', 'Composição de ícones reais dos subgrupos de gemas do jogo em uma só imagem.'),
  manualIcon('any-kelp', 'Composição de ícones reais dos kelps do jogo em uma só imagem.'),
  manualIcon('any-kelp-essence', 'Composição de ícones reais das essências de alga do jogo em uma só imagem.'),
  manualIcon('any-organic', 'Composição de ícones reais dos orgânicos do jogo em uma só imagem.'),
  reuseIcon('mahogany-tree', 'mahogany-seeds', 'A mantenedora aprovou em 2026-12-29 reutilizar o ícone da semente, como a wiki faz; a árvore não tem ícone próprio no jogo nem na wiki.'),
  reuseIcon('maple-tree', 'maple-seeds', 'A mantenedora aprovou em 2026-12-29 reutilizar o ícone da semente, como a wiki faz; a árvore não tem ícone próprio no jogo nem na wiki.'),
  reuseIcon('oak-tree', 'oak-seeds', 'A mantenedora aprovou em 2026-12-29 reutilizar o ícone da semente, como a wiki faz; a árvore não tem ícone próprio no jogo nem na wiki.'),
  reuseIcon('pine-tree', 'pine-cone', 'A mantenedora aprovou em 2026-12-29 reutilizar o ícone da semente, como a wiki faz; a árvore não tem ícone próprio no jogo nem na wiki.'),
  reuseIcon('poplar-tree', 'poplar-seeds', 'A mantenedora aprovou em 2026-12-29 reutilizar o ícone da semente, como a wiki faz; a árvore não tem ícone próprio no jogo nem na wiki.'),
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

function reuseIconOf(icons, targetTermId) {
  const icon = icons.get(targetTermId)
  return icon?.iconStatus === 'informed' && icon.assetPath && icon.sourceId
    ? { assetPath: icon.assetPath, sourceId: icon.sourceId }
    : null
}

function candidateIssue(candidate, term, terms, icons, sources) {
  if (!['wiki', 'game', 'manual', 'reuse'].includes(candidate.origin)) return 'origem-invalida'
  if (candidate.origin === 'reuse') {
    if (!candidate.evidence) return 'vinculo-nao-comprovado'
    if (!candidate.targetTermId) return 'referencia-invalida'
    const icon = reuseIconOf(icons, candidate.targetTermId)
    if (!icon) return 'imagem-reaproveitada-ausente'
    if (!sources.has(icon.sourceId)) return 'fonte-reaproveitada-ausente'
    if (sources.get(icon.sourceId)?.kind === 'manual-icon'
      && (term.kind !== 'ingredient-group' || !MANUAL_ICON_TERMS.has(term.id))) return 'origem-invalida'
    return null
  }
  if (candidate.origin === 'game' || candidate.origin === 'manual') {
    if (!candidate.evidence) return 'vinculo-nao-comprovado'
    if (!candidate.reference) return 'referencia-invalida'
    if (candidate.origin === 'manual' && (term.kind !== 'ingredient-group' || !MANUAL_ICON_TERMS.has(term.id))) {
      return 'origem-invalida'
    }
    if (!candidate.bytes) return 'arquivo-ausente'
    const issue = pngStructureIssue(candidate.bytes)
    return issue === 'arquivo-invalido' ? 'imagem-ilegivel' : issue
  }
  if (!String(candidate.reference).startsWith(FILE_PAGE)) return 'origem-invalida'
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
  const sources = new Map(catalog.sources.map((source) => [source.id, source]))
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
    const checked = options.map((candidate) => ({ candidate, issue: candidateIssue(candidate, term, catalog.terms, icons, sources) }))
    const valid = checked.filter((entry) => !entry.issue).map((entry) => entry.candidate)
    const images = valid.filter((candidate) => candidate.origin !== 'reuse')
    const reused = valid.filter((candidate) => candidate.origin === 'reuse')
    const reuseIcons = reused.map((candidate) => reuseIconOf(icons, candidate.targetTermId))
    const sameImage = images.every((candidate) => images[0].bytes.equals(candidate.bytes))
    const sameReuse = reuseIcons.every((icon) =>
      icon.assetPath === reuseIcons[0].assetPath && icon.sourceId === reuseIcons[0].sourceId)
    if (valid.length > 0 && !(images.length > 0 && reused.length > 0) && sameImage && sameReuse) {
      if (images.length > 0) {
        const { origin, reference, bytes, evidence, capturedAt, image = { id: termId, name: term.nameEn } } = images[0]
        accepted.push({ termId, origin, image, assetPath: `icons/${image.id}.png`, reference, evidence, capturedAt, bytes })
      } else {
        const { targetTermId } = reused[0]
        accepted.push({
          termId,
          origin: 'reuse',
          targetTermId,
          ...reuseIcons[0],
          reference: reused[0].reference,
          evidence: reused[0].evidence,
        })
      }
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

  for (const entry of accepted) {
    const { termId } = entry
    if (entry.origin === 'reuse') {
      icons.set(termId, { termId, assetPath: entry.assetPath, iconStatus: 'informed', sourceId: entry.sourceId })
      continue
    }
    const { image, assetPath, reference, capturedAt = CAPTURED_AT } = entry
    const origin = entry.origin ?? 'wiki'
    let sourceId
    let source
    if (origin === 'game') {
      sourceId = `game-icon-${image.id}`
      source = { id: sourceId, name: `${image.name} (extraído do jogo)`, kind: 'game-icon', capturedAt }
    } else if (origin === 'manual') {
      sourceId = `manual-icon-${image.id}`
      source = { id: sourceId, name: `${image.name} (composição manual de ícones do jogo)`, kind: 'manual-icon', capturedAt }
    } else {
      sourceId = `wiki-${image.id}-file`
      source = { id: sourceId, name: `${image.name} icon`, kind: 'wiki', url: reference, capturedAt }
    }
    sources.set(sourceId, source)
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
    if (candidate.origin === 'reuse') return candidate
    const file = [captureDir, iconsDir].map((dir) => join(dir, `${candidate.image?.id ?? candidate.termId}.png`)).find((path) => existsSync(path))
    return { ...candidate, bytes: file && readFileSync(file) }
  })
  const result = resolveIconCandidates(catalog, candidates)

  const images = new Map(result.accepted.filter((entry) => entry.bytes).map(({ image, bytes }) => [image.id, bytes]))
  for (const [id, bytes] of images) {
    writeFileSync(join(iconsDir, `${id}.png`), bytes)
  }
  writeFileSync(catalogPath, `${JSON.stringify(applyIconCandidates(catalog, result), null, 2)}\n`)
  mkdirSync(join(root, '.ingest'), { recursive: true })
  writeFileSync(join(root, '.ingest', 'icon-pending.json'), `${JSON.stringify({ pending: result.pending, links: result.links }, null, 2)}\n`)
  console.log(`termos-aceitos=${result.accepted.length} imagens=${images.size} pendentes=${result.pending.length} receitas-vinculadas=${result.links.length}`)
}
