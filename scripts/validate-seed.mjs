import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { wikiTitleFromName, wikiTitleFromOfficialUrl } from './wiki-item-type-utils.mjs'

const STARTING_UTENSILS = [
  'seasoning-set',
  'chef-knife',
  'ceramic-bowl',
  'grill',
  'blender',
  'pot',
  'skillet',
  'oven',
  'frying-pan',
]

export function loadCatalog(catalogPath) {
  return JSON.parse(readFileSync(catalogPath, 'utf8'))
}

function hasText(value) {
  return typeof value === 'string' && value.trim() !== ''
}

export function ptBrIssue(term, sources) {
  const { id, namePtBr, nameEn, ptBrStatus, ptBrSourceId, ptBrReference } = term
  if (!hasText(nameEn)) return `O termo ${id} precisa do original em inglês.`
  if (ptBrStatus === 'unconfirmed') {
    return namePtBr != null || ptBrSourceId != null || ptBrReference != null
      ? `O termo ${id} está pendente e não pode conter tradução ou confirmação.`
      : null
  }
  if (ptBrStatus === 'confirmed' || ptBrStatus === 'game-shows-english') {
    const source = sources.get(ptBrSourceId ?? term.sourceId)
    if (!hasText(namePtBr) || source?.kind !== 'game-text') {
      return `Nome pt-BR de ${id} precisa apontar para fonte do jogo.`
    }
    if (ptBrStatus === 'game-shows-english' && nameEn !== namePtBr) {
      return `Inglês exibido pelo jogo em ${id} precisa coincidir com o original.`
    }
    return null
  }
  if (ptBrStatus !== 'editorial-approved' && ptBrStatus !== 'preserved-name') {
    return `Status pt-BR desconhecido em ${id}.`
  }
  const kind = ptBrStatus === 'editorial-approved' ? 'editorial' : 'preserved-name'
  if (!hasText(namePtBr) || !hasText(ptBrReference) || !hasText(ptBrSourceId)
    || sources.get(ptBrSourceId)?.kind !== kind) {
    return `A decisão de idioma do termo ${id} exige texto, referência e fonte ${kind}.`
  }
  if (kind === 'preserved-name' && (term.kind !== 'npc' || namePtBr !== nameEn || hasNpcTitle(nameEn))) {
    return `O nome preservado do termo ${id} exige a grafia original de um NPC sem título.`
  }
  return null
}

export function hasNpcTitle(name) {
  return /^(?:Chieftain|King|Queen|Princess)\b/i.test(name.trim())
}

function informedAsset(icon) {
  return icon?.iconStatus === 'informed' ? icon.assetPath || null : null
}

function hasOnlyKeys(row, keys) {
  return Object.keys(row).every((key) => keys.includes(key))
}

export function validateSeed(catalog, catalogRoot, { expectedVersion } = {}) {
  const errors = []
  const imageSizes = new Map()
  const imageBytes = new Map()

  function imageSize(file) {
    if (!imageSizes.has(file)) imageSizes.set(file, statSync(file, { throwIfNoEntry: false })?.size)
    return imageSizes.get(file)
  }

  function readImage(file) {
    if (!imageBytes.has(file)) imageBytes.set(file, readFileSync(file))
    return imageBytes.get(file)
  }

  function sameImage(assetPath, otherPath) {
    if (assetPath === otherPath) return true
    const file = join(catalogRoot, assetPath)
    const other = join(catalogRoot, otherPath)
    const size = imageSize(file)
    return size !== undefined && size === imageSize(other) && readImage(file).equals(readImage(other))
  }

  const version = catalog?.manifest?.catalogVersion
  if (typeof version !== 'string' || version.trim() === '') {
    errors.push('O manifesto precisa de catalogVersion.')
  }

  const sources = new Map((catalog.sources ?? []).map((source) => [source.id, source]))
  const terms = new Map((catalog.terms ?? []).map((term) => [term.id, term]))

  for (const id of ['turnip', 'fish-soup', ...STARTING_UTENSILS]) {
    if (!terms.has(id)) {
      errors.push(`Falta o termo ${id} no semente.`)
    }
  }

  for (const utensilId of STARTING_UTENSILS) {
    const utensil = (catalog.utensils ?? []).find((entry) => entry.id === utensilId)
    if (!utensil) {
      errors.push(`Falta o utensílio ${utensilId} no semente.`)
    }
  }

  for (const icon of catalog.icons ?? []) {
    if (icon.iconStatus !== 'informed') {
      continue
    }
    if (!['wiki', 'game-icon', 'manual-icon'].includes(sources.get(icon.sourceId)?.kind)) {
      errors.push(`Ícone informado de ${icon.termId} precisa de fonte.`)
    }
    if (!icon.assetPath || !existsSync(join(catalogRoot, icon.assetPath))) {
      errors.push(`Ícone informado de ${icon.termId} precisa de arquivo local.`)
    }
  }

  const icons = new Map((catalog.icons ?? []).map((icon) => [icon.termId, icon]))
  const itemTermIds = new Map((catalog.items ?? []).map((item) => [item.id, item.termId]))
  const npcTitles = new Set((catalog.npcs ?? [])
    .map((npc) => terms.get(npc.termId)?.nameEn)
    .filter(hasText)
    .map(wikiTitleFromName))
  const itemsByPtBrName = new Map()
  for (const [itemId, termId] of itemTermIds) {
    const name = terms.get(termId)?.namePtBr
    if (hasText(name)) {
      const key = name.trim().toLocaleLowerCase('pt-BR').normalize('NFC')
      if (itemsByPtBrName.has(key)) {
        errors.push(`Nome pt-BR de item repetido: ${name} (${itemsByPtBrName.get(key)}, ${itemId}).`)
      } else {
        itemsByPtBrName.set(key, itemId)
      }
    }
    const icon = icons.get(termId)
    if (icon?.iconStatus !== 'informed') continue
    const source = sources.get(icon.sourceId)
    const wikiTitle = wikiTitleFromOfficialUrl(source?.url)
    if (source?.kind === 'wiki' && !wikiTitle) {
      errors.push(`A fonte wiki do ícone do item ${itemId} precisa apontar para coralisland.wiki.`)
    } else if (wikiTitle && npcTitles.has(wikiTitle[0].toUpperCase() + wikiTitle.slice(1))) {
      errors.push(`O ícone do item ${itemId} não pode vir da página de um NPC.`)
    }
  }
  const itemAssets = new Set([...itemTermIds.values()].map((termId) => icons.get(termId)?.assetPath).filter(Boolean))
  const groupTerms = [...terms.values()].filter((term) => term.kind === 'ingredient-group')
  const normalizedName = (name) => hasText(name) ? name.trim().toLowerCase().normalize('NFC') : null
  const groupNamesEn = new Set(groupTerms.map((term) => normalizedName(term.nameEn)).filter(Boolean))
  const groupNamesPtBr = new Set(groupTerms.map((term) => normalizedName(term.namePtBr)).filter(Boolean))
  for (const recipe of catalog.recipes ?? []) {
    if (recipe.outputGroupId) {
      errors.push(`A receita ${recipe.id} não pode produzir um grupo de ingrediente.`)
      continue
    }
    const term = terms.get(recipe.termId)
    const productTerm = terms.get(itemTermIds.get(recipe.outputItemId))
    const usesGroupName = (groupNames, field) => {
      const name = normalizedName(term?.[field])
      return groupNames.has(name) && name !== normalizedName(productTerm?.[field])
    }
    if (usesGroupName(groupNamesEn, 'nameEn') || usesGroupName(groupNamesPtBr, 'namePtBr')) {
      errors.push(`A receita ${recipe.id} não pode usar o nome de um grupo de ingrediente.`)
    }
    const productIcon = icons.get(itemTermIds.get(recipe.outputItemId))
    const recipeIcon = icons.get(recipe.termId)
    const productAsset = informedAsset(productIcon)
    const recipeAsset = informedAsset(recipeIcon)
    const matches = productAsset && recipeAsset
      ? sameImage(recipeAsset, productAsset)
      : productAsset === recipeAsset && (!productIcon || recipeIcon)
    if (!matches) {
      errors.push(`A receita ${recipe.id} precisa do mesmo ícone do item que produz.`)
    }
  }
  for (const group of catalog.ingredientGroups ?? []) {
    if ((group.giftOnly !== undefined && group.giftOnly !== true)
      || ((!group.giftOnly || group.termId !== undefined) && terms.get(group.termId)?.kind !== 'ingredient-group')) {
      errors.push(`O grupo ${group.id} precisa de termo de grupo (opcional só para presentes).`)
    }
    if (group.giftOnly === true && ((catalog.recipeIngredients ?? []).some(({ groupId }) => groupId === group.id)
      || (catalog.recipes ?? []).some(({ outputItemId }) => outputItemId === group.id))) {
      errors.push(`Grupo só de presentes em receita: ${group.id}.`)
    }
    const groupAsset = icons.get(group.termId)?.assetPath
    if (groupAsset && [...itemAssets].some((asset) => sameImage(groupAsset, asset))) {
      errors.push(`O grupo ${group.id} não pode usar o ícone de um item.`)
    }
  }

  for (const term of catalog.terms ?? []) {
    if (!term.sourceId || !sources.has(term.sourceId)) {
      errors.push(`O termo ${term.id} precisa de fonte.`)
    }
    const issue = ptBrIssue(term, sources)
    if (issue) errors.push(issue)
  }

  for (const trace of catalog.fieldTraces ?? []) {
    if (!trace.sourceId || !sources.has(trace.sourceId)) {
      errors.push(`O campo ${trace.entityId}.${trace.fieldName} precisa de fonte.`)
    }
  }

  const itemIds = new Set((catalog.items ?? []).map((item) => item.id))
  const groupIds = new Set((catalog.ingredientGroups ?? []).map(({ id }) => id))
  const groupMembers = new Set()
  if (catalog.ingredientGroupMembers !== undefined && !Array.isArray(catalog.ingredientGroupMembers)) {
    errors.push('A lista de membros de grupo é inválida.')
  }
  for (const member of Array.isArray(catalog.ingredientGroupMembers) ? catalog.ingredientGroupMembers : []) {
    const { groupId, itemId } = member ?? {}
    const key = `${groupId}:${itemId}`
    if (groupMembers.has(key) || !groupIds.has(groupId) || !itemIds.has(itemId)) {
      errors.push(`Membro de grupo duplicado ou desconhecido: ${groupId}/${itemId}.`)
    }
    groupMembers.add(key)
  }
  const pricesByItem = Object.groupBy(catalog.itemPrices ?? [], (row) => row.itemId)
  for (const item of catalog.items ?? []) {
    const rows = pricesByItem[item.id] ?? []
    const hasPrice = rows.some((row) => row.amountStatus === 'informed' && Number.isSafeInteger(row.amount))
    if (item.sellable === true && !hasPrice) {
      errors.push(`Item vendável sem preço informado: ${item.id}.`)
    }
    if (item.sellable !== true && rows.some((row) => row.amount != null)) {
      errors.push(`Item com preço informado precisa ser vendável: ${item.id}.`)
    }
  }
  const typeIds = new Set((catalog.itemTypes ?? []).map((type) => type.id))
  for (const entry of catalog.itemTypes ?? []) {
    if (!terms.has(entry.termId)) {
      errors.push(`O tipo ${entry.id} precisa de termo.`)
    }
  }
  for (const member of catalog.itemTypeMembers ?? []) {
    if (!itemIds.has(member.itemId)) {
      errors.push(`Membro de tipo desconhecido: item ${member.itemId}.`)
    }
    if (!typeIds.has(member.typeId)) {
      errors.push(`Membro de tipo desconhecido: type ${member.typeId}.`)
    }
  }

  for (const recipe of catalog.recipes ?? []) {
    if (recipe.unlockTermId == null) continue
    const term = terms.get(recipe.unlockTermId)
    if (term?.kind !== 'unlock' || term.nameEn !== recipe.unlockText || recipe.unlockKind === 'mastery') {
      errors.push(`O desbloqueio de ${recipe.id} precisa de um termo unlock com o mesmo original e não vale para Domínio.`)
    }
  }

  const npcIds = new Set((catalog.npcs ?? []).map((npc) => npc.id))
  for (const entry of catalog.npcs ?? []) {
    if (!terms.has(entry.termId)) {
      errors.push(`O NPC ${entry.id} precisa de termo.`)
    }
  }
  const giftPairs = new Set()
  const giftGrades = ['love', 'like', 'neutral', 'dislike', 'hate']
  const legacy = expectedVersion === 'mvp-0.8.8' && version === expectedVersion
  if (catalog.giftPreferences !== undefined && !Array.isArray(catalog.giftPreferences)) {
    errors.push('A lista de presentes por par é inválida.')
  }
  for (const row of Array.isArray(catalog.giftPreferences) ? catalog.giftPreferences : []) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) {
      errors.push('Registro de presente por par inválido.')
      continue
    }
    if (!npcIds.has(row.npcId)) {
      errors.push(`Preferência de presente com NPC desconhecido: ${row.npcId}.`)
    }
    if (!itemIds.has(row.itemId)) {
      errors.push(`Preferência de presente com item fora do catálogo: ${row.itemId}.`)
    }
    if (!Object.hasOwn(row, 'grade')) {
      if (typeof row.reason !== 'string' || !row.reason.trim() || !hasOnlyKeys(row, ['npcId', 'itemId', 'reason'])) {
        errors.push(`Bloqueio de presente inválido: ${row.npcId}/${row.itemId}.`)
      }
    } else {
      if (!hasOnlyKeys(row, ['npcId', 'itemId', 'sourceId', 'kind', 'grade'])) {
        errors.push(`Chaves incompatíveis na preferência ${row.npcId}/${row.itemId}.`)
      }
      if (!giftGrades.includes(row.grade)) {
        errors.push(`Grau de presente inválido: ${row.npcId}/${row.itemId} = ${row.grade}.`)
      }
      if (!sources.has(row.sourceId)) {
        errors.push(`Preferência ${row.npcId}/${row.itemId} precisa de fonte.`)
      }
      if (!['own', 'general'].includes(row.kind) && !(legacy && !Object.hasOwn(row, 'kind'))) {
        errors.push(`Natureza de presente inválida: ${row.npcId}/${row.itemId}.`)
      }
    }
    const pair = `${row.npcId}:${row.itemId}`
    if (giftPairs.has(pair)) {
      errors.push(`Preferência duplicada para ${pair}.`)
    }
    giftPairs.add(pair)
  }

  if (catalog.giftUniversalPreferences !== undefined && !Array.isArray(catalog.giftUniversalPreferences)) {
    errors.push('A lista de presentes gerais é inválida.')
  }
  const generalPairs = new Set()
  for (const row of Array.isArray(catalog.giftUniversalPreferences) ? catalog.giftUniversalPreferences : []) {
    if (!row || !itemIds.has(row.itemId) || !giftGrades.includes(row.grade) || !sources.has(row.sourceId)) {
      errors.push(`Presente geral com item, grau ou fonte inválidos: ${row?.itemId}.`)
      continue
    }
    const includes = Object.hasOwn(row, 'npcIds')
    const excludes = Object.hasOwn(row, 'excludedNpcIds')
    const ids = includes ? row.npcIds : row.excludedNpcIds
    if (!hasOnlyKeys(row, ['itemId', 'grade', 'sourceId', 'npcIds', 'excludedNpcIds']) || (includes && excludes)
      || ((includes || excludes) && (!Array.isArray(ids) || !ids.length
        || new Set(ids).size !== ids.length || ids.some((id) => !npcIds.has(id))))) {
      errors.push(`Escopo de presente geral inválido: ${row.itemId}.`)
      continue
    }
    const excluded = new Set(row.excludedNpcIds)
    const scope = row.npcIds ?? [...npcIds].filter((id) => !excluded.has(id))
    if (!scope.length) errors.push(`Escopo de presente geral inválido: ${row.itemId}.`)
    for (const id of scope) {
      const pair = `${id}:${row.itemId}`
      if (generalPairs.has(pair)) errors.push(`Geral sobreposta para ${pair}.`)
      generalPairs.add(pair)
    }
  }

  return errors
}

export function catalogRootFromFile(catalogPath) {
  return dirname(catalogPath)
}
