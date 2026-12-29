import { dirname, join } from 'node:path'
import { defaultGiftPersonalFields } from './gift-consult.ts'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CatalogDocument } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { applyCalendar, catalogTownRanks, validateCalendarInput } from './calendar.ts'
import { loadCatalog } from './catalog-load.ts'

const here = dirname(fileURLToPath(import.meta.url))
const catalogRoot = join(here, '..', '..', 'catalog')

const catalog: CatalogDocument = {
  manifest: { catalogVersion: 'seed-0.1.1', generatedAt: '2026-12-26' },
  sources: [],
  terms: [
    {
      id: 'town-rank-f',
      kind: 'town-rank',
      nameEn: 'F',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-turnip',
    },
  ],
  icons: [],
  items: [],
  utensils: [],
  machines: [],
  masteries: [],
  itemPrices: [],
  recipes: [],
  recipeIngredients: [],
  ingredientGroups: [],
  ingredientGroupMembers: [],
  itemTypes: [],
  itemTypeMembers: [],
  artisanUses: [],
  templeOfferings: [],
  offeringRequirements: [],
  plantingFacts: [
    {
      itemId: 'turnip',
      cropKind: 'land',
      growthDays: 4,
      growthDaysStatus: 'informed',
      regrows: false,
      regrowIntervalDays: null,
      seasons: 'spring',
      townRankRequired: 'F',
      sourceId: 'wiki-turnip',
    },
  ],
}

const emptyState: PlayerState = {
  schemaVersion: 1,
  language: 'pt-BR',
  day: 20,
  season: 'spring',
  year: 1,
  townRank: 'F',
  greenhouseUnlocked: false,
  oceanFarmUnlocked: false,
  inventory: {},
  ownedUtensils: [],
  ownedMachines: [],
  masteryLevels: emptyMasteryLevels(),
  museumMarks: {},
  offeringMarks: {},
  preferences: {},
    ...defaultGiftPersonalFields(),
}

const validInput = {
  day: 20,
  season: 'spring',
  year: 1,
  townRank: 'F',
  greenhouseUnlocked: false,
  oceanFarmUnlocked: false,
}

test('dia 29 é recusado com a mensagem de 1 a 28', () => {
  const result = validateCalendarInput({ ...validInput, day: 29 }, catalog, 'pt-BR')

  expect(result.ok).toBe(false)
  if (result.ok) {
    return
  }
  expect(result.error.message).toBe('Dia precisa ser um inteiro de 1 a 28.')
})

test('dia inválido mantém o último calendário válido', () => {
  const result = applyCalendar(emptyState, { ...validInput, day: 29 }, catalog, 'pt-BR')

  expect(result.ok).toBe(false)
  expect(result.state.day).toBe(20)
  expect(result.state.season).toBe('spring')
})

test('dia 0, dia decimal e ano 0 também são recusados', () => {
  expect(validateCalendarInput({ ...validInput, day: 0 }, catalog, 'pt-BR').ok).toBe(false)
  expect(validateCalendarInput({ ...validInput, day: 1.5 }, catalog, 'pt-BR').ok).toBe(false)
  expect(validateCalendarInput({ ...validInput, year: 0 }, catalog, 'pt-BR').ok).toBe(false)
})

test('estação, rank e desbloqueios válidos são aceitos', () => {
  const result = validateCalendarInput(
    { ...validInput, season: 'Spring', greenhouseUnlocked: true, oceanFarmUnlocked: true },
    catalog,
    'pt-BR',
  )

  expect(result.ok).toBe(true)
  if (!result.ok) {
    return
  }
  expect(result.calendar.season).toBe('spring')
  expect(result.calendar.greenhouseUnlocked).toBe(true)
  expect(result.calendar.oceanFarmUnlocked).toBe(true)
})

test('o catálogo publicado oferece os níveis F a B da Classificação da Cidade', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(catalogRoot))

  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }

  expect(catalogTownRanks(loaded.catalog)).toEqual(['F', 'E', 'D', 'C', 'B'])
})

test('a mensagem de estação inválida usa os nomes do catálogo no idioma pedido', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(catalogRoot))
  if (!loaded.ok) {
    throw new Error('catálogo publicado não carregou')
  }
  const message = (language: 'pt-BR' | 'en') => {
    const result = validateCalendarInput({ ...validInput, season: 'monsoon' }, loaded.catalog, language)
    return result.ok ? null : result.error.message
  }

  expect(message('pt-BR')).toBe('Estação precisa ser Primavera, Verão, Outono ou Inverno.')
  expect(message('en')).toBe('Season must be Spring, Summer, Fall or Winter.')
})

test('a recusa de cada campo do calendário segue o idioma pedido', () => {
  const rejections = [
    [{ day: 29 }, 'Dia precisa ser um inteiro de 1 a 28.', 'Day must be an integer from 1 to 28.'],
    [{ year: 0 }, 'Ano precisa ser um inteiro maior ou igual a 1.', 'Year must be an integer greater than or equal to 1.'],
    [
      { townRank: 'Z' },
      'Selecione um nível válido da Classificação da Cidade para verificar quais sementes estão disponíveis.',
      'Town Rank must be a rank used by the source to unlock a seed.',
    ],
    [
      { oceanFarmUnlocked: null },
      'Fazenda subaquática precisa ser marcada como liberada ou não liberada.',
      'Ocean farm must be marked as unlocked or locked.',
    ],
  ] as const

  for (const [change, pt, en] of rejections) {
    for (const [language, message] of [['pt-BR', pt], ['en', en]] as const) {
      const result = validateCalendarInput({ ...validInput, ...change }, catalog, language)
      expect(result.ok ? null : result.error.message).toBe(message)
    }
  }
})

test('sem termo de estação no catálogo, a recusa usa o nome original nos dois idiomas', () => {
  const message = (language: 'pt-BR' | 'en') => {
    const result = validateCalendarInput({ ...validInput, season: '' }, catalog, language)
    return result.ok ? null : result.error.message
  }

  expect(message('pt-BR')).toBe('Estação precisa ser Spring, Summer, Fall ou Winter.')
  expect(message('en')).toBe('Season must be Spring, Summer, Fall or Winter.')
})
