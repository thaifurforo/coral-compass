import { existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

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

export function validateSeed(catalog, catalogRoot) {
  const errors = []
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
    if (!icon.sourceId || !sources.has(icon.sourceId)) {
      errors.push(`Ícone informado de ${icon.termId} precisa de fonte.`)
    }
    if (!icon.assetPath || !existsSync(join(catalogRoot, icon.assetPath))) {
      errors.push(`Ícone informado de ${icon.termId} precisa de arquivo local.`)
    }
  }

  for (const term of catalog.terms ?? []) {
    if (!term.sourceId || !sources.has(term.sourceId)) {
      errors.push(`O termo ${term.id} precisa de fonte.`)
    }
    if (term.ptBrStatus !== 'confirmed' && term.ptBrStatus !== 'game-shows-english') {
      continue
    }
    const source = sources.get(term.sourceId)
    if (!term.namePtBr || source?.kind !== 'game-text') {
      errors.push(`Nome pt-BR de ${term.id} precisa apontar para fonte do jogo.`)
    }
  }

  for (const trace of catalog.fieldTraces ?? []) {
    if (!trace.sourceId || !sources.has(trace.sourceId)) {
      errors.push(`O campo ${trace.entityId}.${trace.fieldName} precisa de fonte.`)
    }
  }

  const itemIds = new Set((catalog.items ?? []).map((item) => item.id))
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

  const npcIds = new Set((catalog.npcs ?? []).map((npc) => npc.id))
  for (const entry of catalog.npcs ?? []) {
    if (!terms.has(entry.termId)) {
      errors.push(`O NPC ${entry.id} precisa de termo.`)
    }
  }
  const giftPairs = new Set()
  for (const row of catalog.giftPreferences ?? []) {
    if (!npcIds.has(row.npcId)) {
      errors.push(`Preferência de presente com NPC desconhecido: ${row.npcId}.`)
    }
    if (!itemIds.has(row.itemId)) {
      errors.push(`Preferência de presente com item fora do catálogo: ${row.itemId}.`)
    }
    if (!['love', 'like', 'dislike', 'hate'].includes(row.grade)) {
      errors.push(`Grau de presente inválido: ${row.npcId}/${row.itemId} = ${row.grade}.`)
    }
    if (!row.sourceId || !sources.has(row.sourceId)) {
      errors.push(`Preferência ${row.npcId}/${row.itemId} precisa de fonte.`)
    }
    const pair = `${row.npcId}:${row.itemId}`
    if (giftPairs.has(pair)) {
      errors.push(`Preferência duplicada para ${pair}.`)
    }
    giftPairs.add(pair)
  }

  return errors
}

export function catalogRootFromFile(catalogPath) {
  return dirname(catalogPath)
}
