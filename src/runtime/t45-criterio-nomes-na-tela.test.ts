import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import type { AppLanguage, CatalogDocument, DisplayName } from '../types/catalog.ts'
import { clearAppSession } from './app-session.ts'
import { getItem } from './get-item.ts'
import { getNpcGifts, listGiftNpcs } from './get-npc-gifts.ts'
import { listItemTypeFilterOptions } from './item-list-options.ts'
import { displayNameWarningVisible } from './language.ts'
import { getRecipe, listRecipeReadiness, searchRecipes } from './recipes.ts'
import { searchItems } from './search-items.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

const REPLICATION_GROUPS = [
  ['any-gem', 'Any gem', 'Qualquer gema', 'amber'],
  ['any-bar', 'Any bar', 'Qualquer barra', 'bronze-bar'],
  ['any-kelp', 'Any kelp', 'Qualquer alga', 'bronze-kelp'],
  ['any-kelp-essence', 'Any kelp essence', 'Qualquer essência de alga', 'bronze-kelp-essence'],
] as const

let catalog: CatalogDocument

beforeEach(async () => {
  const started = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: createMemoryPersonalStorage(),
  })
  if (!started.ok) {
    throw new Error('startApp falhou no catálogo publicado')
  }
  catalog = started.catalog
})

afterEach(() => {
  clearAppSession()
})

function shown(name: DisplayName | undefined) {
  return name && { text: name.text, warning: displayNameWarningVisible(name) }
}

function itemName(itemId: string, language: AppLanguage) {
  const sheet = getItem({ itemId, language })
  return sheet.ok ? shown(sheet.item.displayName) : undefined
}

function recipeName(recipeId: string, language: AppLanguage) {
  const sheet = getRecipe({ recipeId, language })
  return sheet.ok ? shown(sheet.recipe.displayName) : undefined
}

function npcName(npcId: string, language: AppLanguage) {
  return shown(listGiftNpcs(language).find((npc) => npc.id === npcId)?.displayName)
}

test('T-45 feliz: item e receita que o jogo mostra em inglês aparecem na busca e na ficha sem aviso', () => {
  for (const [id, text] of [['burrito', 'Burrito'], ['serabi', 'Serabi'], ['es-cendol', 'Es cendol']] as const) {
    for (const language of ['pt-BR', 'en'] as const) {
      const expected = { text, warning: false }
      expect(shown(searchItems({ query: text, language }).hits.find((hit) => hit.id === id)?.displayName)).toEqual(expected)
      expect(itemName(id, language)).toEqual(expected)
      expect(recipeName(`recipe-${id}`, language)).toEqual(expected)
    }
  }
})

test('T-45 feliz: todo item e toda receita do catálogo abre em pt-BR sem aviso e em inglês com o original', () => {
  const nameEn = new Map(catalog.terms.map((term) => [term.id, term.nameEn]))
  const warnings: string[] = []
  const wrongEnglish: string[] = []
  const entries = [
    ...searchItems({ query: '', language: 'pt-BR' }).hits.map((hit) => ({ id: hit.id, pt: hit.displayName })),
    ...Object.values(listRecipeReadiness({ language: 'pt-BR' })).flat().map((entry) => ({ id: entry.id, pt: entry.displayName })),
  ]
  expect(entries).toHaveLength(catalog.items.length + catalog.recipes.length)
  for (const { id, pt } of entries) {
    if (displayNameWarningVisible(pt)) warnings.push(id)
  }
  for (const entry of Object.values(listRecipeReadiness({ language: 'en' })).flat()) {
    const termId = catalog.recipes.find((recipe) => recipe.id === entry.id)?.termId ?? ''
    if (entry.displayName.text !== nameEn.get(termId)) wrongEnglish.push(entry.id)
  }
  expect(warnings).toEqual([])
  expect(wrongEnglish).toEqual([])
})

test('T-45 feliz: todos os tipos do filtro aparecem em português, com o original em inglês', () => {
  const pt = listItemTypeFilterOptions('pt-BR')
  const en = new Map(listItemTypeFilterOptions('en').map((option) => [option.id, option.displayName.text]))
  expect(pt.length).toBeGreaterThan(0)
  expect(pt.filter((option) => displayNameWarningVisible(option.displayName))).toEqual([])
  expect(pt.find((option) => option.id === 'artisan-equipment')?.displayName.text).toBe('Equipamento artesanal')
  expect(en.get('artisan-equipment')).toBe('Artisan equipment')
})

test('T-45 feliz: receita da Slime of replication mostra o nome do grupo e é encontrada por ele', () => {
  for (const [groupId, english, portuguese] of REPLICATION_GROUPS) {
    const recipeId = `recipe-${groupId}-slime-of-replication`
    expect(recipeName(recipeId, 'pt-BR')).toEqual({ text: portuguese, warning: false })
    expect(recipeName(recipeId, 'en')).toEqual({ text: english, warning: false })
    for (const language of ['pt-BR', 'en'] as const) {
      const hit = searchRecipes({ query: portuguese.toUpperCase(), language }).hits.find((entry) => entry.id === recipeId)
      expect(hit?.displayName.text).toBe(language === 'en' ? english : portuguese)
    }
  }
})

test('T-45 falha: o nome de um item do grupo não traz nem nomeia a receita do grupo', () => {
  for (const [groupId, , portuguese, itemId] of REPLICATION_GROUPS) {
    const recipeId = `recipe-${groupId}-slime-of-replication`
    const memberName = itemName(itemId, 'pt-BR')?.text ?? ''
    expect(memberName).not.toBe('')
    expect(searchRecipes({ query: memberName, language: 'pt-BR' }).hits.map((hit) => hit.id)).not.toContain(recipeId)

    const sheet = getItem({ itemId, language: 'pt-BR' })
    const use = sheet.ok ? sheet.item.uses.find((entry) => entry.recipeId === recipeId) : undefined
    expect([use?.recipeName.text, use?.groupName?.text]).toEqual([portuguese, portuguese])
  }
})

test('T-45 feliz: graus de presente aparecem com o texto do jogo na aba e na ficha', () => {
  const grades = (language: AppLanguage) => {
    const result = getNpcGifts({ npcId: 'eva', language })
    return result.ok ? result.gifts.groups.map((group) => [group.grade, shown(group.gradeName)]) : []
  }
  expect(grades('pt-BR')).toEqual([
    ['love', { text: 'Adora', warning: false }],
    ['like', { text: 'Gosta', warning: false }],
    ['dislike', { text: 'Não gosta', warning: false }],
    ['hate', { text: 'Odeia', warning: false }],
  ])
  expect(grades('en').map(([, name]) => name)).toEqual(
    ['Love', 'Like', 'Dislike', 'Hate'].map((text) => ({ text, warning: false })),
  )

  const banana = getItem({ itemId: 'banana', language: 'pt-BR' })
  const ben = banana.ok ? banana.item.giftPreferences.find((row) => row.npcId === 'ben') : undefined
  expect([shown(ben?.npcName), shown(ben?.gradeName)]).toEqual([
    { text: 'Ben', warning: false },
    { text: 'Adora', warning: false },
  ])
})

test('T-45 limite: NPC com título usa o nome da tela, Lily não vira flor e só os dois apelidos pendentes avisam', () => {
  for (const [id, english, portuguese] of [
    ['chieftain', 'Chieftain', 'Chefe'],
    ['king-krakatoa', 'King Krakatoa', 'Rei Krakatoa'],
    ['princess-miranjani', 'Princess Miranjani', 'Princesa Miranjani'],
    ['queen-nanda-devi', 'Queen Nanda Devi', 'Rainha Nanda Devi'],
    ['lily-npc', 'Lily', 'Lily'],
  ]) {
    expect(npcName(id, 'pt-BR')).toEqual({ text: portuguese, warning: false })
    expect(npcName(id, 'en')).toEqual({ text: english, warning: false })
  }
  expect(itemName('lily', 'pt-BR')?.text).toBe('Lírio')

  const pending = listGiftNpcs('pt-BR').filter((npc) => displayNameWarningVisible(npc.displayName))
  expect(pending.map((npc) => [npc.id, npc.displayName.text])).toEqual([
    ['krakatoa', 'Krakatoa'],
    ['miranjani', 'Miranjani'],
  ])
  for (const [id, text] of [['krakatoa', 'Krakatoa'], ['miranjani', 'Miranjani']]) {
    const gifts = getNpcGifts({ npcId: id, language: 'pt-BR' })
    expect(gifts.ok && shown(gifts.gifts.npcName)).toEqual({ text, warning: true })
    expect(npcName(id, 'en')).toEqual({ text, warning: false })
  }
})
