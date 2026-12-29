import { mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { crc32, inflateSync } from 'node:zlib'
import { catalogRootFromFile, loadCatalog, ptBrIssue } from './validate-seed.mjs'

const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex')
const PNG_END = Buffer.from('0000000049454e44ae426082', 'hex')
const REPORT_PATH = '.ingest/audit-catalog.json'

function hasText(value) {
  return typeof value === 'string' && value.trim() !== ''
}

function isCatalogPath(path) {
  return hasText(path) && !/[:\\?#%\u0000]/u.test(path)
    && path.split('/').every((part) => part && part !== '.' && part !== '..')
}

const PNG_CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }
const FULL_IMAGE = [[0, 0, 1, 1]]
const ADAM7_PASSES = [[0, 0, 8, 8], [4, 0, 8, 8], [0, 4, 4, 8], [2, 0, 4, 4], [0, 2, 2, 4], [1, 0, 2, 2], [0, 1, 1, 2]]

function pixelDataSize(bytes) {
  const width = bytes.readUInt32BE(16)
  const height = bytes.readUInt32BE(20)
  const bitsPerPixel = bytes[24] * PNG_CHANNELS[bytes[25]]
  return (bytes[28] === 1 ? ADAM7_PASSES : FULL_IMAGE).reduce((total, [left, top, stepX, stepY]) => {
    const columns = Math.ceil((width - left) / stepX)
    const rows = Math.ceil((height - top) / stepY)
    return columns > 0 && rows > 0 ? total + rows * (1 + Math.ceil(columns * bitsPerPixel / 8)) : total
  }, 0)
}

function hasPixelData(bytes, imageData) {
  const size = pixelDataSize(bytes)
  try {
    return inflateSync(Buffer.concat(imageData), { maxOutputLength: size }).length === size
  } catch {
    return false
  }
}

export function hasPngStructure(bytes) {
  if (bytes.length < 45
    || !bytes.subarray(0, 8).equals(PNG_SIGNATURE)
    || bytes.readUInt32BE(8) !== 13
    || bytes.toString('ascii', 12, 16) !== 'IHDR'
    || bytes.readUInt32BE(16) === 0
    || bytes.readUInt32BE(20) === 0) {
    return false
  }

  const imageData = []
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = bytes.readUInt32BE(offset)
    const dataEnd = offset + 8 + length
    const chunkEnd = dataEnd + 4
    if (chunkEnd > bytes.length) return false

    const type = bytes.toString('ascii', offset + 4, offset + 8)
    if (type === 'IEND') {
      return chunkEnd === bytes.length && bytes.subarray(offset).equals(PNG_END) && hasPixelData(bytes, imageData)
    }
    if (crc32(bytes.subarray(offset + 4, dataEnd)) !== bytes.readUInt32BE(dataEnd)) return false
    if (type === 'IDAT') imageData.push(bytes.subarray(offset + 8, dataEnd))
    offset = chunkEnd
  }
  return false
}

function checkIconFile(catalogRoot, assetPath) {
  if (!hasText(assetPath)) return 'arquivo-ausente'
  if (!isCatalogPath(assetPath)) return 'arquivo-invalido'

  try {
    const file = realpathSync(join(catalogRoot, assetPath))
    const root = realpathSync(catalogRoot)
    const catalogPath = relative(root, file)
    if (catalogPath === '..' || catalogPath.startsWith(`..${sep}`) || isAbsolute(catalogPath)) {
      return 'arquivo-invalido'
    }
    if (statSync(file).isFile() && /\.png$/i.test(assetPath) && hasPngStructure(readFileSync(file))) {
      return null
    }
    return 'arquivo-invalido'
  } catch (error) {
    return error.code === 'ENOENT' ? 'arquivo-ausente' : 'arquivo-invalido'
  }
}

function orderedValues(records) {
  return [...records.keys()].sort().map((key) => records.get(key))
}

export function auditCatalog(catalog, catalogRoot) {
  const sources = new Map((catalog.sources ?? []).map((source) => [source.id, source]))
  const terms = new Map((catalog.terms ?? []).map((term) => [term.id, term]))
  const items = new Map((catalog.items ?? []).map((item) => [item.id, item]))
  const groups = new Map((catalog.ingredientGroups ?? []).map((group) => [group.id, group]))
  const recipes = new Map((catalog.recipes ?? []).map((recipe) => [recipe.id, recipe]))
  const icons = new Map((catalog.icons ?? []).map((icon) => [icon.termId, icon]))
  const gaps = new Map()
  const links = new Map()
  const unlocks = new Map()
  const checkedFiles = new Map()
  const auditedIconTerms = new Set()

  function addGap(kind, id, field, reason, context) {
    gaps.set(JSON.stringify([kind, id, field]), { kind, id, field, reason, ...context })
  }

  for (const term of terms.values()) {
    const { id, kind: termKind, nameEn, namePtBr, ptBrStatus, sourceId } = term
    const context = { termKind, nameEn, ptBrStatus, sourceId, ptBrSourceId: term.ptBrSourceId }
    if (!sources.has(sourceId)) addGap('term', id, 'sourceId', 'fonte-ausente', context)
    if (term.ptBrSourceId != null && !sources.has(term.ptBrSourceId)) {
      addGap('term', id, 'ptBrSourceId', 'fonte-ausente', context)
    }

    if (ptBrStatus === 'game-shows-english') {
      const reason = ptBrIssue(term, sources) ? 'evidencia-insuficiente' : 'ingles-a-revalidar'
      addGap('term', id, 'ptBrStatus', reason, { ...context, namePtBr })
    } else if (ptBrStatus === 'unconfirmed' || !hasText(namePtBr)) {
      addGap('term', id, 'namePtBr', 'traducao-nao-confirmada', context)
    } else if (ptBrIssue(term, sources)) {
      addGap('term', id, 'namePtBr', 'evidencia-insuficiente', { ...context, namePtBr })
    }
  }

  function iconIssue(termId) {
    const icon = icons.get(termId)
    if (icon?.iconStatus !== 'informed') return 'icone-ausente'

    const { assetPath } = icon
    if (!checkedFiles.has(assetPath)) {
      checkedFiles.set(assetPath, checkIconFile(catalogRoot, assetPath))
    }
    return checkedFiles.get(assetPath)
  }

  function auditIcon(kind, { id, termId }, issue) {
    auditedIconTerms.add(termId)
    const icon = icons.get(termId)
    const sourceId = icon?.sourceId
    const context = {
      termId,
      nameEn: terms.get(termId)?.nameEn,
      sourceId,
    }
    if (issue) {
      const assetPath = isCatalogPath(icon?.assetPath) ? icon.assetPath : undefined
      addGap(kind, id, 'assetPath', issue, { ...context, assetPath })
    }
    if ((icon?.iconStatus === 'informed' || sourceId) && !sources.has(sourceId)) {
      addGap(kind, id, 'sourceId', 'fonte-ausente', context)
    }
  }

  for (const item of items.values()) {
    auditIcon('item', item, iconIssue(item.termId))
  }
  for (const group of groups.values()) {
    auditIcon('ingredient-group', group, iconIssue(group.termId))
  }

  for (const recipe of recipes.values()) {
    const issue = iconIssue(recipe.termId)
    const linksToItem = issue && items.has(recipe.outputItemId)
    if (linksToItem) {
      links.set(recipe.id, { recipeId: recipe.id, itemId: recipe.outputItemId })
    }
    if (!linksToItem || icons.get(recipe.termId)?.iconStatus === 'informed') {
      auditIcon('recipe', recipe, issue)
    }

    if (recipe.unlockKind !== 'mastery' && hasText(recipe.unlockText)) {
      const term = terms.get(recipe.unlockTermId)
      if (term?.kind === 'unlock' && term.nameEn === recipe.unlockText
        && term.ptBrStatus !== 'unconfirmed' && !ptBrIssue(term, sources)) continue
      const text = recipe.unlockText.trim()
      const matches = unlocks.get(text) ?? []
      matches.push(recipe.id)
      unlocks.set(text, matches)
    }
  }

  for (const [termId, icon] of icons) {
    if (icon.iconStatus === 'informed' && !auditedIconTerms.has(termId)) {
      auditIcon('icon', { id: termId, termId }, iconIssue(termId))
    }
  }

  for (const [text, recipeIds] of unlocks) {
    addGap('unlock', text, 'unlockText', 'texto-a-localizar', {
      nameEn: text,
      recipeIds: recipeIds.sort(),
    })
  }

  const entries = orderedValues(gaps)
  const countIconFiles = (kind) => entries.filter((entry) =>
    entry.kind === kind && entry.field === 'assetPath').length
  const itemIcons = countIconFiles('item')
  const groupIcons = countIconFiles('ingredient-group')
  return {
    gaps: entries,
    links: orderedValues(links),
    totals: {
      unconfirmed: entries.filter((entry) => entry.reason === 'traducao-nao-confirmada').length,
      englishReview: entries.filter((entry) => entry.field === 'ptBrStatus').length,
      unlockTexts: unlocks.size,
      unlockRecipes: [...unlocks.values()].reduce((total, recipeIds) => total + recipeIds.length, 0),
      itemIcons,
      groupIcons,
      iconTargets: itemIcons + groupIcons,
      recipeLinks: links.size,
      recipeIcons: entries.filter((entry) =>
        entry.kind === 'recipe' && entry.field === 'assetPath' && !links.has(entry.id)).length,
      missingSources: entries.filter((entry) => entry.reason === 'fonte-ausente').length,
      missingIconFiles: entries.filter((entry) => entry.reason === 'arquivo-ausente').length,
      invalidIconFiles: entries.filter((entry) => entry.reason === 'arquivo-invalido').length,
    },
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const catalogPath = fileURLToPath(new URL('../catalog/catalog.json', import.meta.url))
  const reportPath = fileURLToPath(new URL(`../${REPORT_PATH}`, import.meta.url))
  const report = auditCatalog(loadCatalog(catalogPath), catalogRootFromFile(catalogPath))
  mkdirSync(dirname(reportPath), { recursive: true })
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)
  console.log(`Relatório local em ${REPORT_PATH}`)
  console.log(JSON.stringify(report.totals, null, 2))
}
