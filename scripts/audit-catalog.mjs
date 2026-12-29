import { mkdirSync, readFileSync, realpathSync, statSync, writeFileSync } from 'node:fs'
import { dirname, isAbsolute, join, relative, sep } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { crc32, inflateSync } from 'node:zlib'
import { catalogRootFromFile, loadCatalog, ptBrIssue } from './validate-seed.mjs'

const PNG_SIGNATURE = Buffer.from('89504e470d0a1a0a', 'hex')
const PNG_END = Buffer.from('0000000049454e44ae426082', 'hex')
const REPORT_PATH = '.ingest/audit-catalog.json'
const BATCH_PATH = '.ingest/review-batch.md'
const CONTEXT = {
  item: 'Busca, ficha do item e Inventário',
  recipe: 'Receitas: lista e ficha',
  'ingredient-group': 'Ingredientes e produtos na ficha de receita; filtro por grupo na Busca e no Inventário',
  npc: 'Presentes: seleção de personagem e ficha de preferências',
  unlock: 'Receitas: condição de desbloqueio na lista e na ficha',
  utensil: 'Receitas de cozinha e utensílios no Inventário',
  altar: 'Templo: altar na ficha do item',
  offering: 'Templo: oferta na ficha do item',
  'item-type': 'Ficha do item e filtro por tipo na Busca e no Inventário',
  quality: 'Qualidade e preço na ficha do item',
  season: 'Calendário e ficha da cultura',
  'town-rank': 'Calendário e requisitos de plantio',
  machine: 'Receitas de processamento e máquinas no Inventário',
  mastery: 'Desbloqueio de receitas e níveis de Domínio no Inventário',
  place: 'Local informado na ficha do item',
  'gift-grade': 'Presentes: grau de preferência na ficha do item e na consulta',
  icon: 'Ícone associado ao termo no catálogo',
}
const REVIEW_REASON = {
  'traducao-nao-confirmada': 'O catálogo não tem texto em pt-BR confirmado ou aprovado para este termo.',
  'evidencia-insuficiente': 'A evidência registrada não confirma o texto no contexto indicado.',
  'texto-a-localizar': 'A condição de desbloqueio ainda aparece com o texto original da fonte.',
  'icone-ausente': 'O catálogo não tem um ícone próprio verificável para este alvo.',
  'arquivo-ausente': 'O arquivo PNG registrado não foi encontrado.',
  'arquivo-invalido': 'O arquivo registrado não é um PNG válido no catálogo.',
  'cabecalho-png-truncado': 'O cabeçalho PNG (IHDR) está truncado.',
  'fonte-ausente': 'A origem do ícone não está registrada corretamente.',
}

function hasText(value) {
  return typeof value === 'string' && value.trim() !== ''
}

function isCatalogPath(path) {
  return hasText(path) && !/[:\\?#%\u0000]/u.test(path)
    && path.split('/').every((part) => part && part !== '.' && part !== '..')
}

const PNG_IHDR = Buffer.from([0, 0, 0, 13, 0x49, 0x48, 0x44, 0x52])
const PNG_CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }
const PNG_DEPTHS_BY_COLOR = { 0: [1, 2, 4, 8, 16], 2: [8, 16], 3: [1, 2, 4, 8], 4: [8, 16], 6: [8, 16] }
// Dobro da maior dimensão dos ícones publicados (512 px por lado).
const MAX_ICON_DIMENSION = 1024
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
  return pngStructureIssue(bytes) === null
}

export function pngStructureIssue(bytes) {
  if (!bytes.subarray(0, 8).equals(PNG_SIGNATURE)) return 'arquivo-invalido'
  const header = bytes.subarray(8, 16)
  if (!header.equals(PNG_IHDR.subarray(0, header.length))) return 'arquivo-invalido'
  if (bytes.length < 33) return 'cabecalho-png-truncado'

  const width = bytes.readUInt32BE(16)
  const height = bytes.readUInt32BE(20)
  if (width < 1 || height < 1 || width > MAX_ICON_DIMENSION || height > MAX_ICON_DIMENSION
    || !PNG_DEPTHS_BY_COLOR[bytes[25]]?.includes(bytes[24])) {
    return 'arquivo-invalido'
  }

  const imageData = []
  for (let offset = 8; offset + 12 <= bytes.length;) {
    const length = bytes.readUInt32BE(offset)
    const dataEnd = offset + 8 + length
    const chunkEnd = dataEnd + 4
    if (chunkEnd > bytes.length) return 'arquivo-invalido'

    const type = bytes.toString('ascii', offset + 4, offset + 8)
    if (type === 'IEND') {
      const valid = chunkEnd === bytes.length && bytes.subarray(offset).equals(PNG_END) && hasPixelData(bytes, imageData)
      return valid ? null : 'arquivo-invalido'
    }
    if (crc32(bytes.subarray(offset + 4, dataEnd)) !== bytes.readUInt32BE(dataEnd)) return 'arquivo-invalido'
    if (type === 'IDAT') imageData.push(bytes.subarray(offset + 8, dataEnd))
    offset = chunkEnd
  }
  return 'arquivo-invalido'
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
    if (statSync(file).isFile() && /\.png$/i.test(assetPath)) {
      return pngStructureIssue(readFileSync(file))
    }
    return 'arquivo-invalido'
  } catch (error) {
    return error.code === 'ENOENT' ? 'arquivo-ausente' : 'arquivo-invalido'
  }
}

function orderedValues(records) {
  return [...records.keys()].sort().map((key) => records.get(key))
}

function uniqueSorted(values) {
  return [...new Set(values)].sort()
}

function reviewLinks(links) {
  return orderedValues(new Map(links.map((link) => [JSON.stringify(link), link])))
}

function translationKey(kind, id, original) {
  return kind === 'unlock' && hasText(original) ? `unlock:${original.trim()}` : `term:${id}`
}

// Resultados de buscas anteriores, registrados em “Ícones pendentes” no README do catálogo.
const DOCUMENTED_ICON_ATTEMPTS = [
  [['any-gem', 'any-fossil', 'any-artifact', 'any-bar', 'any-kelp', 'any-kelp-essence', 'any-organic'],
    'Wiki oficial — sem imagem própria do grupo'],
  [['pickled-labu', 'pickled-marinip', 'pickled-pink-coralcap', 'pickled-pumpkin', 'pickled-sweet-potato', 'pickled-wasabi'],
    'Wiki oficial, página Artisan product — arquivo indicado não encontrado; Pink_pickles.png não identifica a cultura'],
  [['maple-tree', 'oak-tree'], 'Wiki oficial — sem imagem da árvore'],
  [['pine-tree', 'poplar-tree', 'mahogany-tree'], 'Wiki oficial — mostra a pinha ou a semente em vez da árvore'],
]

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
  const iconAssessments = new Map()
  const translationAssessments = new Map()
  const recipeAdjustments = new Map()

  function assess(assessments, key, resolved) {
    assessments.set(key, resolved && assessments.get(key) !== false)
  }

  function addGap(kind, id, field, reason, context) {
    gaps.set(JSON.stringify([kind, id, field]), { kind, id, field, reason, ...context })
  }

  for (const term of terms.values()) {
    const { id, kind: termKind, nameEn, namePtBr, ptBrStatus, sourceId } = term
    const context = { termKind, nameEn, ptBrStatus, sourceId, ptBrSourceId: term.ptBrSourceId }
    const languageIssue = ptBrIssue(term, sources)
    assess(translationAssessments, translationKey(termKind, id, nameEn), ptBrStatus !== 'unconfirmed' && !languageIssue)
    if (!sources.has(sourceId)) addGap('term', id, 'sourceId', 'fonte-ausente', context)
    if (term.ptBrSourceId != null && !sources.has(term.ptBrSourceId)) {
      addGap('term', id, 'ptBrSourceId', 'fonte-ausente', context)
    }

    if (ptBrStatus === 'game-shows-english') {
      const reason = languageIssue ? 'evidencia-insuficiente' : 'ingles-comprovado'
      addGap('term', id, 'ptBrStatus', reason, { ...context, namePtBr })
    } else if (ptBrStatus === 'unconfirmed' || !hasText(namePtBr)) {
      addGap('term', id, 'namePtBr', 'traducao-nao-confirmada', { ...context, namePtBr })
    } else if (languageIssue) {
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

  function auditIcon(kind, { id, termId }, issue, product) {
    auditedIconTerms.add(termId)
    const icon = icons.get(termId)
    const sourceId = icon?.sourceId
    const missingSource = (icon?.iconStatus === 'informed' || hasText(sourceId)) && !sources.has(sourceId)
    const key = recipeAdjustments.has(id) && kind === 'recipe' ? `icon-link:${id}` : `icon:${product?.termId ?? termId}`
    assess(iconAssessments, key, !issue && !missingSource)
    const context = {
      termId,
      nameEn: terms.get(termId)?.nameEn,
      sourceId,
    }
    if (issue) {
      const assetPath = isCatalogPath(icon?.assetPath) ? icon.assetPath : undefined
      addGap(kind, id, 'assetPath', issue, { ...context, assetPath })
    }
    if (missingSource) {
      addGap(kind, id, 'sourceId', 'fonte-ausente', context)
    }
  }

  for (const item of items.values()) {
    auditIcon('item', item, iconIssue(item.termId))
  }
  for (const group of groups.values()) {
    if (group.giftOnly) continue
    auditIcon('ingredient-group', group, iconIssue(group.termId))
  }

  for (const recipe of recipes.values()) {
    const issue = iconIssue(recipe.termId)
    const product = issue && !recipe.outputGroupId && items.get(recipe.outputItemId)
    if (product) {
      links.set(recipe.id, { recipeId: recipe.id, itemId: recipe.outputItemId })
      if (!iconIssue(product.termId)) recipeAdjustments.set(recipe.id, product)
    }
    auditIcon('recipe', recipe, issue, product)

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
    assess(translationAssessments, translationKey('unlock', text, text), false)
    addGap('unlock', text, 'unlockText', 'texto-a-localizar', {
      nameEn: text,
      recipeIds: recipeIds.sort(),
    })
  }

  const entries = orderedValues(gaps)
  function sourceLabel(id) {
    const source = sources.get(id)
    if (!source) return `Fonte sem registro: ${id}`
    const name = source.name ?? source.id
    if (source.id.startsWith('fandom-') || source.url?.includes('.fandom.com/')) return `Fandom, só para conferência: ${name}`
    return source.kind === 'wiki' ? `Wiki oficial: ${name}` : name
  }

  function recipeLink(id) {
    const recipe = recipes.get(id)
    return { kind: 'recipe', id, name: terms.get(recipe?.termId)?.nameEn ?? id }
  }

  function effectiveGiftCount(npcId) {
    const grades = new Map()
    for (const row of catalog.giftUniversalPreferences ?? []) {
      if (row.npcIds ? row.npcIds.includes(npcId) : !row.excludedNpcIds?.includes(npcId)) {
        grades.set(row.itemId, row.grade)
      }
    }
    for (const row of catalog.giftPreferences ?? []) {
      if (row.npcId === npcId) grades.set(row.itemId, row.grade)
    }
    return [...grades.values()].filter((grade) => ['love', 'like', 'dislike', 'hate'].includes(grade)).length
  }
  const giftCounts = new Map((catalog.npcs ?? []).map(({ id }) => [id, effectiveGiftCount(id)]))

  function describeTarget(kind, id, termId, recipeIds) {
    const associatedRecipes = [...recipeIds]
    for (const recipe of recipes.values()) {
      if (termId != null && (recipe.termId === termId || recipe.unlockTermId === termId)
        || kind === 'item' && recipe.outputItemId === id && !recipe.outputGroupId
        || kind === 'ingredient-group' && recipe.outputGroupId === id
        || kind === 'utensil' && recipe.utensilId === id || kind === 'machine' && recipe.machineId === id
        || kind === 'mastery' && recipe.unlockMasteryId === id) associatedRecipes.push(recipe.id)
    }
    for (const ingredient of catalog.recipeIngredients ?? []) {
      if (kind === 'item' && ingredient.itemId === id || kind === 'ingredient-group' && ingredient.groupId === id) {
        associatedRecipes.push(ingredient.recipeId)
      }
    }
    const context = [CONTEXT[kind] ?? 'Termo no catálogo']
    if (kind === 'npc') {
      const count = giftCounts.get(id) ?? 0
      context.push(`Preferências de presente neste cadastro: ${count}.`)
    }
    return { context, links: uniqueSorted(associatedRecipes).map(recipeLink) }
  }

  const iconGaps = entries.filter((entry) => entry.field === 'assetPath'
    || entry.kind !== 'term' && entry.field === 'sourceId')
  const iconReview = iconGaps.map((gap) => {
    const productWithImage = gap.kind === 'recipe' ? recipeAdjustments.get(gap.id) : undefined
    const linkedItem = gap.kind === 'recipe' && !productWithImage ? items.get(links.get(gap.id)?.itemId) : undefined
    const kind = linkedItem ? 'item' : gap.kind
    const id = linkedItem?.id ?? gap.id
    const termId = linkedItem?.termId ?? gap.termId
    const term = terms.get(termId)
    const target = describeTarget(kind, id, termId, gap.kind === 'recipe' ? [gap.id] : [])
    const registeredSources = [gap.sourceId, icons.get(termId)?.sourceId].filter(hasText).map(sourceLabel)
    const result = iconIssue(gap.termId)
    const localResult = {
      'arquivo-invalido': 'PNG inválido',
      'cabecalho-png-truncado': 'cabeçalho PNG (IHDR) truncado',
      'arquivo-ausente': 'PNG registrado não encontrado',
      'icone-ausente': 'nenhum PNG indicado',
    }
    const attemptedSources = [`Catálogo local — ${localResult[result] ?? 'PNG utilizável'}`]
    let adjustment
    if (productWithImage) {
      const { assetPath, sourceId } = icons.get(productWithImage.termId)
      if (hasText(sourceId)) registeredSources.push(sourceLabel(sourceId))
      attemptedSources.push(`Catálogo local — PNG do produto validado: ${assetPath}`)
      target.links.push({ kind: 'item', id: productWithImage.id, name: terms.get(productWithImage.termId)?.nameEn ?? productWithImage.id })
      adjustment = `Vincular o ícone da receita ao PNG do produto (${assetPath}) e conferir sua fonte.`
    } else if (!iconIssue(termId)) {
      adjustment = 'Conferir e corrigir a fonte do PNG já disponível no catálogo.'
    }
    if (kind === 'ingredient-group') target.context = ['Ficha de receita, nos vínculos do grupo']
    const documented = DOCUMENTED_ICON_ATTEMPTS.find(([ids]) => ids.includes(termId))
    if (documented) attemptedSources.push(`${documented[1]} (README do catálogo, “Ícones pendentes”)`)
    return {
      key: productWithImage ? `icon-link:${id}` : `icon:${termId}`,
      id,
      kind,
      original: term?.nameEn ?? gap.nameEn ?? id,
      localized: term && !ptBrIssue(term, sources) ? term.namePtBr : undefined,
      ...target,
      registeredSources,
      attemptedSources,
      reason: REVIEW_REASON[gap.reason],
      adjustment,
    }
  })

  const translationGaps = entries.filter((entry) => entry.field === 'namePtBr'
    || entry.reason === 'evidencia-insuficiente' && entry.field === 'ptBrStatus')
  const translationReview = translationGaps.map((gap) => {
    const kind = gap.termKind
    return {
      key: translationKey(kind, gap.id, gap.nameEn),
      id: gap.id,
      kind,
      ...(kind === 'unlock' && { termId: gap.id }),
      original: gap.nameEn ?? gap.id,
      candidate: gap.namePtBr,
      ...describeTarget(kind, gap.id, gap.id, []),
      registeredSources: [gap.sourceId, gap.ptBrSourceId].filter(hasText).map(sourceLabel),
      attemptedSources: [],
      reason: REVIEW_REASON[gap.reason],
    }
  })
  for (const [original, recipeIds] of unlocks) {
    const linkedRecipes = new Set(recipeIds)
    const registeredSources = (catalog.fieldTraces ?? []).filter((trace) => trace.entityKind === 'recipe'
      && trace.fieldName === 'unlock' && linkedRecipes.has(trace.entityId)).map((trace) => sourceLabel(trace.sourceId))
    translationReview.push({
      key: translationKey('unlock', original, original), id: original, kind: 'unlock', original, context: [CONTEXT.unlock],
      links: recipeIds.map(recipeLink), registeredSources, attemptedSources: [],
      reason: REVIEW_REASON['texto-a-localizar'],
    })
  }

  function reviewCategory(assessments, targets) {
    return {
      assessed: assessments.size,
      resolvedKeys: [...assessments.keys()].filter((key) => assessments.get(key)).sort(),
      targets,
    }
  }

  const countIconFiles = (kind) => entries.filter((entry) =>
    entry.kind === kind && entry.field === 'assetPath').length
  const itemIcons = countIconFiles('item')
  const groupIcons = countIconFiles('ingredient-group')
  return {
    gaps: entries,
    links: orderedValues(links),
    review: {
      translations: reviewCategory(translationAssessments, translationReview),
      icons: reviewCategory(iconAssessments, iconReview),
    },
    totals: {
      unconfirmed: entries.filter((entry) => entry.reason === 'traducao-nao-confirmada').length,
      englishReview: entries.filter((entry) => entry.field === 'ptBrStatus').length,
      unlockTexts: unlocks.size,
      unlockRecipes: [...unlocks.values()].reduce((total, recipeIds) => total + recipeIds.length, 0),
      itemIcons,
      groupIcons,
      iconTargets: itemIcons + groupIcons,
      recipeLinks: links.size,
      visibleGiftPreferences: [...giftCounts.values()].reduce((sum, count) => sum + count, 0),
      recipeIcons: entries.filter((entry) =>
        entry.kind === 'recipe' && entry.field === 'assetPath' && !links.has(entry.id)).length,
      missingSources: entries.filter((entry) => entry.reason === 'fonte-ausente').length,
      missingIconFiles: entries.filter((entry) => entry.reason === 'arquivo-ausente').length,
      invalidIconFiles: entries.filter((entry) => ['arquivo-invalido', 'cabecalho-png-truncado'].includes(entry.reason)).length,
    },
  }
}

export function summarizeReview(audit, entries) {
  const totals = {}
  for (const [category, { assessed, resolvedKeys }] of Object.entries(audit.review)) {
    const pending = entries.filter((entry) => entry.category === category)
    totals[category] = {
      assessed,
      resolved: resolvedKeys.length,
      pending: pending.length,
      duplicateRequests: pending.length - new Set(pending.map(({ key }) => key)).size,
    }
  }
  return totals
}

export function buildReviewBatch(audit, revision) {
  const entries = []
  for (const [category, { targets }] of Object.entries(audit.review)) {
    const requests = new Map()
    for (const target of targets) {
      const sameRequest = requests.get(target.key) ?? []
      sameRequest.push(target)
      requests.set(target.key, sameRequest)
    }
    const pending = orderedValues(requests).map((matches) => {
      const { key, kind, id, original, localized } = matches[0]
      const candidates = uniqueSorted(matches.map((match) => match.candidate)
        .filter((candidate) => hasText(candidate) && candidate !== original))
      const adjustment = matches.find((match) => match.adjustment)?.adjustment
      const unlockTerms = matches.filter((match) => match.termId != null)
      const entry = {
        key, category, kind, id, original,
        ...(hasText(localized) && localized !== original && { localized }),
        context: uniqueSorted(matches.flatMap((match) => match.context)),
        registeredSources: uniqueSorted(matches.flatMap((match) => match.registeredSources)),
        attemptedSources: uniqueSorted(matches.flatMap((match) => match.attemptedSources)),
        reason: uniqueSorted(matches.map((match) => match.reason)).join(' '),
        links: reviewLinks(matches.flatMap((match) => match.links)),
      }
      if (unlockTerms.length > 1) {
        entry.links.push(...unlockTerms.map((term) => ({ kind: 'unlock', id: term.id, name: 'Termo de desbloqueio' })))
      }
      if (candidates.length > 1) entry.reason += ' Há textos candidatos divergentes no catálogo.'
      if (adjustment) {
        entry.adjustment = adjustment
      } else if (category === 'icons') {
        const file = `${kind}-${encodeURIComponent(id)}.png`
        entry.attachment = `Salve em .ingest/review-attachments/${file} e informe abaixo a tela do jogo ou a página do arquivo na wiki oficial.`
      } else {
        const context = entry.context.find((line) => line === CONTEXT[kind]) ?? entry.context[0]
        entry.suggestions = [
          `Manter “${original}” provisoriamente enquanto o texto em pt-BR não for demonstrado.`,
          ...candidates.map((candidate) => `Revisar “${candidate}”, texto registrado ainda não confirmado para este contexto.`),
          `Usar o texto que o jogo em pt-BR mostrar em “${context}”, com uma captura da tela.`,
          'Se o jogo não trouxer um texto para esse contexto, propor uma versão editorial para aprovação no campo livre.',
        ]
      }
      return entry
    })
    entries.push(...pending)
  }
  return { revision, entries, totals: summarizeReview(audit, entries) }
}

export function renderReviewBatch(batch) {
  const lines = [
    '# Revisão do catálogo: traduções e ícones', '', `Revisão: ${batch.revision}`, '',
    'Salve uma cópia como `.ingest/review-batch-respondido.md`. Uma nova auditoria regrava este modelo.',
    'Guarde os anexos em `.ingest/review-attachments/` e devolva a cópia e os anexos em privado a quem fará a próxima revisão.', '',
    'Opções de tradução são sugestões. Só uma demonstração do jogo comprova o texto oficial.',
    'Para ícones, envie a imagem do próprio jogo ou da wiki oficial. Não envie ilustração parecida nem use um item como ícone do grupo.', '',
    '## Balanço', '',
  ]
  for (const [category, title] of [['translations', 'Traduções'], ['icons', 'Ícones']]) {
    const { assessed, resolved, pending, duplicateRequests } = batch.totals[category]
    lines.push(`- ${title}: ${assessed} no total, ${resolved} com resolução, ${pending} pendentes, ${duplicateRequests} pedidos repetidos.`)
    if (resolved + pending !== assessed) lines.push(`- **Balanço de ${title.toLowerCase()} não fecha.**`)
  }
  const adjustments = batch.entries.filter((entry) => entry.adjustment)
  if (adjustments.length > 0) lines.push(`- Pendências de ícones que são ajustes internos: ${adjustments.length}.`)
  if (batch.entries.length === 0) lines.push('', 'Nenhuma pendência.')
  const sections = [
    ['Traduções para responder', batch.entries.filter((entry) => entry.suggestions)],
    ['Ícones para anexar', batch.entries.filter((entry) => entry.attachment)],
    ['Ajustes internos de ícones', adjustments],
  ]
  for (const [title, entries] of sections) {
    if (entries.length === 0) continue
    lines.push('', `## ${title}`)
    if (entries.some((entry) => entry.adjustment)) lines.push('', 'Estes ajustes não precisam de resposta nem de anexo da mantenedora.')
    for (const entry of entries) {
      lines.push('', `### ${entry.original}`, '',
        `- ID: \`${entry.id}\` · Chave: \`${entry.key}\``,
        `- Onde aparece no guia: ${entry.context.join(' / ')}`,
        `- Fontes cadastradas: ${entry.registeredSources.join('; ') || 'Nenhuma registrada.'}`,
        `- Tentativas e resultados: ${entry.attemptedSources.join('; ') || 'Sem registro de tentativa.'}`,
        `- Motivo: ${entry.reason}`)
      if (entry.localized) lines.push(`- Nome em pt-BR no guia: ${entry.localized}`)
      if (entry.links.length > 0) lines.push(`- Vínculos: ${entry.links.map(({ name, id }) => `${name} (${id})`).join('; ')}`)
      if (entry.attachment) lines.push(`- Anexo: ${entry.attachment}`, '- Origem da imagem: _____')
      if (entry.adjustment) lines.push(`- Ajuste interno: ${entry.adjustment}`)
      if (entry.suggestions) {
        lines.push('', ...entry.suggestions.map((suggestion) => `- [ ] ${suggestion}`),
          '- Outro texto ou observação: _____', '- Evidência (tela do jogo ou referência da decisão editorial): _____')
      }
    }
  }
  return `${lines.join('\n')}\n`
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const catalogPath = fileURLToPath(new URL('../catalog/catalog.json', import.meta.url))
  const reportPath = fileURLToPath(new URL(`../${REPORT_PATH}`, import.meta.url))
  const batchPath = fileURLToPath(new URL(`../${BATCH_PATH}`, import.meta.url))
  const catalog = loadCatalog(catalogPath)
  const report = auditCatalog(catalog, catalogRootFromFile(catalogPath))
  const batch = buildReviewBatch(report, catalog.manifest.catalogVersion)
  mkdirSync(dirname(reportPath), { recursive: true })
  mkdirSync(join(dirname(batchPath), 'review-attachments'), { recursive: true })
  writeFileSync(reportPath, `${JSON.stringify(report, null, 2)}\n`)
  writeFileSync(batchPath, renderReviewBatch(batch))
  console.log(`Relatório local em ${REPORT_PATH}`)
  console.log(`Lote de revisão em ${BATCH_PATH}`)
  console.log(JSON.stringify(report.totals, null, 2))
}
