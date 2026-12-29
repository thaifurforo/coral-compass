import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { assert, expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import type { CalendarSeasonId } from '../types/calendar.ts'
import type { AppLanguage, CatalogDocument, PlantingFact } from '../types/catalog.ts'
import { emptyMasteryLevels, type PlayerState } from '../types/player-state.ts'
import { CALENDAR_SEASONS } from './calendar.ts'
import { loadCatalog } from './catalog-load.ts'
import { getItem } from './get-item.ts'
import { withDefaultGiftFields } from './gift-scope.ts'
import { listPlantings } from './plantings.ts'

const here = dirname(fileURLToPath(import.meta.url))
const catalogRoot = join(here, '..', '..', 'catalog')

const catalog: CatalogDocument = {
  manifest: { catalogVersion: 'seed-0.1.1', generatedAt: '2026-12-26' },
  sources: [],
  terms: [
    {
      id: 'turnip',
      kind: 'item',
      nameEn: 'Turnip',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'cauliflower',
      kind: 'item',
      nameEn: 'Cauliflower',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-cauliflower',
    },
    {
      id: 'season-spring',
      kind: 'season',
      nameEn: 'Spring',
      namePtBr: 'Primavera',
      ptBrStatus: 'confirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'season-summer',
      kind: 'season',
      nameEn: 'Summer',
      namePtBr: 'Verão',
      ptBrStatus: 'confirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'season-fall',
      kind: 'season',
      nameEn: 'Fall',
      namePtBr: 'Outono',
      ptBrStatus: 'confirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'season-winter',
      kind: 'season',
      nameEn: 'Winter',
      namePtBr: 'Inverno',
      ptBrStatus: 'confirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'town-rank-f',
      kind: 'town-rank',
      nameEn: 'F',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-turnip',
    },
    {
      id: 'quality-basic',
      kind: 'quality',
      nameEn: 'Basic',
      namePtBr: null,
      ptBrStatus: 'unconfirmed',
      sourceId: 'wiki-produce-quality',
    },
  ],
  icons: [
    { termId: 'turnip', assetPath: 'icons/turnip.png', iconStatus: 'informed', sourceId: 'wiki-turnip' },
    {
      termId: 'cauliflower',
      assetPath: 'icons/cauliflower.png',
      iconStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
  ],
  items: [
    { id: 'turnip', termId: 'turnip', sellable: true, hasQuality: true, museumDonatable: false },
    { id: 'cauliflower', termId: 'cauliflower', sellable: true, hasQuality: true, museumDonatable: false },
  ],
  utensils: [],
  machines: [],
  masteries: [],
  itemPrices: [
    { itemId: 'turnip', quality: 'basic', amount: 40, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    { itemId: 'turnip', quality: 'bronze', amount: 46, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    { itemId: 'turnip', quality: 'silver', amount: 52, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    { itemId: 'turnip', quality: 'gold', amount: 60, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    { itemId: 'turnip', quality: 'osmium', amount: 80, amountStatus: 'informed', sourceId: 'wiki-turnip' },
    {
      itemId: 'cauliflower',
      quality: 'basic',
      amount: 175,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
    {
      itemId: 'cauliflower',
      quality: 'bronze',
      amount: 201,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
    {
      itemId: 'cauliflower',
      quality: 'silver',
      amount: 228,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
    {
      itemId: 'cauliflower',
      quality: 'gold',
      amount: 263,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
    {
      itemId: 'cauliflower',
      quality: 'osmium',
      amount: 350,
      amountStatus: 'informed',
      sourceId: 'wiki-cauliflower',
    },
  ],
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
    {
      itemId: 'cauliflower',
      cropKind: 'land',
      growthDays: 10,
      growthDaysStatus: 'informed',
      regrows: false,
      regrowIntervalDays: null,
      seasons: 'spring',
      townRankRequired: 'F',
      sourceId: 'wiki-cauliflower',
    },
  ],
  recipes: [],
  recipeIngredients: [],
  ingredientGroups: [],
  ingredientGroupMembers: [],
  itemTypes: [],
  itemTypeMembers: [],
  artisanUses: [],
  templeOfferings: [],
  offeringRequirements: [],
}

function state(overrides: Partial<PlayerState> = {}): PlayerState {
  return withDefaultGiftFields({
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
    ...overrides,
  })
}

test('sem data válida, o calendário pede a data e não lista plantio', () => {
  const listed = listPlantings(catalog, state({ day: null, season: null, year: null, townRank: null }), 'pt-BR')

  expect(listed.needsDate).toBe(true)
  expect(listed.viable).toEqual([])
  expect(listed.unviable).toEqual([])
})

test('no dia 20, a cultura de 4 dias é viável e a de 10 dias é inviável', () => {
  const listed = listPlantings(catalog, state(), 'pt-BR')
  const turnip = listed.viable.find((row) => row.itemId === 'turnip')
  const cauliflower = listed.unviable.find((row) => row.itemId === 'cauliflower')

  expect(listed.needsDate).toBe(false)
  expect(turnip?.harvest).toEqual({ season: 'spring', day: 24, years: 0 })
  expect(turnip?.reason).toBe(
    'Plantio na Primavera, dia 20, com 4 dias: colhe na Primavera, dia 24.',
  )
  expect(cauliflower?.harvest).toEqual({ season: 'summer', day: 2, years: 0 })
  expect(cauliflower?.reason).toBe(
    'Plantio na Primavera, dia 20, com 10 dias: colhe no Verão, dia 2. A planta morre antes da colheita.',
  )
  expect(listed.viable.some((row) => row.itemId === 'cauliflower')).toBe(false)
})

test('a regra D+N marca viável só quando a colheita cabe até o dia 28', () => {
  const day24 = listPlantings(catalog, state({ day: 24 }), 'pt-BR')
  const day25 = listPlantings(catalog, state({ day: 25 }), 'pt-BR')

  expect(day24.viable.some((row) => row.itemId === 'turnip')).toBe(true)
  expect(day25.unviable.some((row) => row.itemId === 'turnip')).toBe(true)
})

test('a lista mostra fatos, ícone e preço, sem lucro', () => {
  const listed = listPlantings(catalog, state(), 'pt-BR')
  const turnip = listed.viable.find((row) => row.itemId === 'turnip')
  const serialized = JSON.stringify(listed)

  expect(turnip?.displayName.text).toBe('Turnip')
  expect(turnip?.icon).toEqual({ status: 'informed', path: '/catalog/icons/turnip.png' })
  expect(turnip?.growthDays).toBe(4)
  expect(turnip?.prices.find((price) => price.quality === 'basic')?.amount).toBe(40)
  expect(serialized.toLowerCase()).not.toContain('lucro')
  expect(serialized.toLowerCase()).not.toContain('profit')
  expect(serialized.toLowerCase()).not.toContain('ranking')
})

test.each([
  ['pt-BR', 'Semente ainda bloqueada pela Classificação da Cidade.'],
  ['en', 'Seed still locked by Town Rank.'],
] as const)('rank abaixo do exigido mantém só o destaque do bloqueio em %s', (language, warning) => {
  const lockedCatalog: CatalogDocument = {
    ...catalog,
    terms: [
      ...catalog.terms,
      {
        id: 'town-rank-c',
        kind: 'town-rank',
        nameEn: 'C',
        namePtBr: null,
        ptBrStatus: 'unconfirmed',
        sourceId: 'wiki-turnip',
      },
    ],
    plantingFacts: catalog.plantingFacts.map((fact) =>
      fact.itemId === 'cauliflower' ? { ...fact, townRankRequired: 'C' } : fact,
    ),
  }

  const listed = listPlantings(lockedCatalog, state({ townRank: 'F' }), language)
  const cauliflower = [...listed.viable, ...listed.unviable].find((row) => row.itemId === 'cauliflower')

  assert(cauliflower)
  expect(cauliflower.seedLocked).toBe(true)
  expect(cauliflower.seedLockedLabel).toBe(warning)
  expect(cauliflower.facts).not.toContain(warning)
})

test.each(['pt-BR', 'en'] as const)('as 89 culturas do Calendário têm os mesmos preços da ficha em %s', async (language) => {
  const loaded = await loadCatalog(createFileCatalogReader(catalogRoot))
  assert(loaded.ok)
  const publishedCatalog = loaded.catalog
  const listed = listPlantings(publishedCatalog, state({ oceanFarmUnlocked: true }), language)
  const rows = [...listed.viable, ...listed.unviable]

  expect(rows).toHaveLength(89)
  expect(rows.map((row) => row.itemId).sort())
    .toEqual(publishedCatalog.plantingFacts.map((fact) => fact.itemId).sort())
  for (const row of rows) {
    const sheet = getItem({ catalog: publishedCatalog, itemId: row.itemId, language })
    assert(sheet.ok)
    expect(row.prices, row.itemId).toEqual(
      sheet.item.prices.map(({ quality, amount, amountStatus }) => ({ quality, amount, amountStatus })),
    )
  }
})

test.each([
  ['pt-BR', 'Basic: não informado na fonte.'],
  ['en', 'Basic: not informed in the source.'],
] as const)('culturas sem preço básico mantêm as qualidades ausentes em %s', (language, missingBasic) => {
  const withoutBasic: CatalogDocument = {
    ...catalog,
    itemPrices: catalog.itemPrices.filter((price) => price.itemId !== 'turnip' || price.quality === 'silver'),
  }
  const listed = listPlantings(withoutBasic, state(), language)
  const turnip = listed.viable.find((row) => row.itemId === 'turnip')

  assert(turnip)
  expect(turnip.facts).toContain(missingBasic)
  expect(turnip.prices).toEqual([
    { quality: 'basic', amount: null, amountStatus: 'missing' },
    { quality: 'bronze', amount: null, amountStatus: 'missing' },
    { quality: 'silver', amount: 52, amountStatus: 'informed' },
    { quality: 'gold', amount: null, amountStatus: 'missing' },
    { quality: 'osmium', amount: null, amountStatus: 'missing' },
  ])
})

test.each([
  [null, 'missing'],
  [false, 'not-sellable'],
] as const)('o Calendário preserva a condição de venda %s da cultura', (sellable, amountStatus) => {
  const withoutPrice: CatalogDocument = {
    ...catalog,
    items: catalog.items.map((item) => item.id === 'turnip' ? { ...item, sellable } : item),
    itemPrices: catalog.itemPrices.filter((price) => price.itemId !== 'turnip'),
  }
  const listed = listPlantings(withoutPrice, state(), 'pt-BR')
  const turnip = listed.viable.find((row) => row.itemId === 'turnip')

  assert(turnip)
  expect(turnip.prices.map((price) => price.amountStatus)).toEqual(Array(5).fill(amountStatus))
})

function plantingFact(overrides: Partial<PlantingFact>): PlantingFact {
  return {
    itemId: 'fixture',
    cropKind: 'land',
    growthDays: 10,
    growthDaysStatus: 'informed',
    regrows: false,
    regrowIntervalDays: null,
    seasons: 'spring',
    townRankRequired: 'F',
    sourceId: 'wiki-turnip',
    ...overrides,
  }
}

function listFact(fact: PlantingFact, overrides: Partial<PlayerState> = {}, language: AppLanguage = 'pt-BR') {
  const listed = listPlantings({ ...catalog, plantingFacts: [fact] }, state(overrides), language)
  return { viable: listed.viable.length === 1, row: [...listed.viable, ...listed.unviable][0] }
}

test('o último dia viável colhe na mesma estação e um dia depois passa para a seguinte', () => {
  const fact = plantingFact({ itemId: 'quatro-dias', growthDays: 4 })
  const ultimo = listFact(fact, { day: 24 })
  const depois = listFact(fact, { day: 25 })

  expect(ultimo.viable).toBe(true)
  expect(ultimo.row?.harvest).toEqual({ season: 'spring', day: 28, years: 0 })
  expect(depois.viable).toBe(false)
  expect(depois.row?.harvest).toEqual({ season: 'summer', day: 1, years: 0 })
})

test('primavera dia 10 com 20 dias colhe no verão, dia 2, e a planta morre antes', () => {
  const listed = listFact(plantingFact({ itemId: 'vinte-dias', growthDays: 20 }), { day: 10 })

  expect(listed.viable).toBe(false)
  expect(listed.row?.harvest).toEqual({ season: 'summer', day: 2, years: 0 })
  expect(listed.row?.reason).toBe(
    'Plantio na Primavera, dia 10, com 20 dias: colhe no Verão, dia 2. A planta morre antes da colheita.',
  )
})

test('cultura de duas estações que cruza o ano colhe na primavera do ano seguinte', () => {
  const avocado = plantingFact({
    itemId: 'avocado',
    cropKind: 'fruit-plant',
    growthDays: 10,
    seasons: 'winter,spring',
  })
  const inverno = listFact(avocado, { season: 'winter', day: 20 })
  const primavera = listFact(avocado, { season: 'spring', day: 25 })

  expect(inverno.viable).toBe(true)
  expect(inverno.row?.harvest).toEqual({ season: 'spring', day: 2, years: 1 })
  expect(inverno.row?.reason).toContain('colhe na Primavera, dia 2, no ano seguinte.')
  expect(primavera.viable).toBe(false)
  expect(primavera.row?.harvest).toEqual({ season: 'summer', day: 7, years: 0 })
  expect(primavera.row?.reason).toContain('A planta morre antes da colheita.')
})

test('a janela começa no inverno, qualquer que seja a ordem da lista', () => {
  const snowdrop = (seasons: string) => plantingFact({ itemId: 'snowdrop', growthDays: 12, seasons })
  const ordem = listFact(snowdrop('winter,spring'), { season: 'winter', day: 20 })
  const invertida = listFact(snowdrop('spring,winter'), { season: 'winter', day: 20 })

  expect(invertida.viable).toBe(true)
  expect(invertida.row?.harvest).toEqual({ season: 'spring', day: 4, years: 1 })
  expect(invertida.row?.reason).toBe(ordem.row?.reason)
  expect(listFact(snowdrop('spring,winter'), { season: 'spring', day: 20 }).viable).toBe(false)
})

test('com a estufa liberada, a cultura de terra segue viável e só o texto do dia muda', () => {
  const cauliflower = listFact(plantingFact({ itemId: 'cauliflower', growthDays: 10 }), {
    day: 20,
    greenhouseUnlocked: true,
  })

  expect(cauliflower.viable).toBe(true)
  expect(cauliflower.row?.harvest).toEqual({ season: 'summer', day: 2, years: 0 })
  expect(cauliflower.row?.reason).toBe(
    'Com a estufa liberada, a cultura de terra não é tratada como morta na virada da estação. Plantio na Primavera, dia 20, com 10 dias: colhe no Verão, dia 2.',
  )
})

test('árvore sem dado de crescimento não usa 28 e não é viável', () => {
  const durian = listFact(
    plantingFact({ itemId: 'durian', cropKind: 'fruit-tree', growthDays: null, seasons: 'spring' }),
    { day: 10 },
  )

  expect(durian.viable).toBe(false)
  expect(durian.row?.harvest).toBeNull()
  expect(durian.row?.reason).toBe('Dias até a primeira colheita: não informado na fonte.')
})

test('árvore frutífera amadurece no próprio tempo de crescimento e não morre fora da estação', () => {
  const durian = listFact(
    plantingFact({ itemId: 'durian', cropKind: 'fruit-tree', growthDays: 28, seasons: 'spring' }),
    { day: 10 },
  )

  expect(durian.viable).toBe(true)
  expect(durian.row?.harvest).toEqual({ season: 'summer', day: 10, years: 0 })
  expect(durian.row?.reason).toBe(
    'Árvore frutífera leva 28 dias para amadurecer, não morre fora de estação e só frutifica na estação dela. Plantio na Primavera, dia 10, com 28 dias: amadurece no Verão, dia 10. Fora da estação dela, a árvore não frutifica.',
  )
})

test('árvore que amadurece na própria estação não recebe a frase de fora da estação', () => {
  const durian = listFact(
    plantingFact({ itemId: 'durian', cropKind: 'fruit-tree', growthDays: 28, seasons: 'spring' }),
    { season: 'winter', day: 10 },
  )

  expect(durian.row?.harvest).toEqual({ season: 'spring', day: 10, years: 1 })
  expect(durian.row?.reason).toBe(
    'Árvore frutífera leva 28 dias para amadurecer, não morre fora de estação e só frutifica na estação dela. Plantio no Inverno, dia 10, com 28 dias: amadurece na Primavera, dia 10, no ano seguinte.',
  )
})

test('em inglês, a árvore amadurece em Summer e a frase de fora da estação segue o dia de amadurecer', () => {
  const durian = listFact(
    plantingFact({ itemId: 'durian', cropKind: 'fruit-tree', growthDays: 28, seasons: 'spring' }),
    { day: 10 },
    'en',
  )

  expect(durian.row?.reason).toBe(
    'A fruit tree takes 28 days to mature, does not die off-season and only fruits in its season. Planting in Spring, day 10, with 28 days: matures in Summer, day 10. Outside its season, the tree does not fruit.',
  )
})

test('cada estação do catálogo aparece no motivo em pt-BR, com a preposição certa', () => {
  const estacoes = [
    { season: 'spring', nome: 'Primavera', preposicao: 'na' },
    { season: 'summer', nome: 'Verão', preposicao: 'no' },
    { season: 'fall', nome: 'Outono', preposicao: 'no' },
    { season: 'winter', nome: 'Inverno', preposicao: 'no' },
  ] as const

  estacoes.forEach(({ season, nome, preposicao }, index) => {
    const outra = estacoes[(index + 1) % estacoes.length].season
    const plantio = listFact(plantingFact({ itemId: `cultura-${season}`, growthDays: 4, seasons: season }), {
      season,
      day: 1,
    })
    const fora = listFact(plantingFact({ itemId: `fora-${season}`, growthDays: 4, seasons: season }), {
      season: outra,
      day: 1,
    })

    expect(plantio.row?.reason).toBe(
      `Plantio ${preposicao} ${nome}, dia 1, com 4 dias: colhe ${preposicao} ${nome}, dia 5.`,
    )
    expect(fora.row?.reason).toBe(`Esta cultura só cresce ${preposicao} ${nome}.`)
  })
})

test('duas estações erradas listam as estações do catálogo em ordem do ano', () => {
  const ptBr = listFact(plantingFact({ itemId: 'duas', seasons: 'winter,spring' }), { season: 'summer' })
  const en = listFact(plantingFact({ itemId: 'duas', seasons: 'winter,spring' }), { season: 'summer' }, 'en')

  expect(ptBr.row?.reason).toBe('Esta cultura só cresce na Primavera e no Inverno.')
  expect(en.row?.reason).toBe('This crop only grows in Spring and Winter.')
})

test('rebrota nula mostra não informado na fonte e nunca não rebrota', () => {
  const listed = listFact(plantingFact({ itemId: 'sem-dado', regrows: null }))

  expect(listed.row?.facts).toContain('Rebrota: não informado na fonte.')
  expect(listed.row?.facts).not.toContain('Não rebrota.')
})

test('em inglês o motivo usa os nomes do catálogo e o ano seguinte', () => {
  const cauliflower = listFact(plantingFact({ itemId: 'cauliflower', growthDays: 10 }), { day: 20 }, 'en')
  const avocado = listFact(
    plantingFact({ itemId: 'avocado', cropKind: 'fruit-plant', seasons: 'winter,spring' }),
    { season: 'winter', day: 20 },
    'en',
  )

  expect(cauliflower.row?.reason).toBe(
    'Planting in Spring, day 20, with 10 days: harvests in Summer, day 2. The plant dies before harvest.',
  )
  expect(avocado.row?.reason).toContain('harvests in Spring, day 2, in the following year.')
  expect(avocado.row?.reason).toContain('Two-season crop')
})

function antigaRegraViavel(fact: PlantingFact, season: CalendarSeasonId, day: number): boolean {
  if (fact.cropKind === 'fruit-tree') {
    return true
  }
  const seasons = (fact.seasons ?? '').split(',')
  if (!seasons.includes(season)) {
    return false
  }
  const ordered = CALENDAR_SEASONS.filter((entry) => seasons.includes(entry))
  if (ordered.length >= 2 && season !== ordered[ordered.length - 1]) {
    return true
  }
  return fact.growthDays != null && day + fact.growthDays <= 28
}

test('a regra nova muda o veredito de 84 das 8.288 combinações do catálogo publicado', async () => {
  const loaded = await loadCatalog(createFileCatalogReader(catalogRoot))
  expect(loaded.ok).toBe(true)
  if (!loaded.ok) {
    return
  }
  const culturas = loaded.catalog.plantingFacts.filter((fact) => fact.cropKind !== 'ocean')
  const mudancas: string[] = []
  let combinacoes = 0

  for (const season of CALENDAR_SEASONS) {
    for (let day = 1; day <= 28; day += 1) {
      const listed = listPlantings(loaded.catalog, state({ season, day }), 'pt-BR')
      const viaveis = new Set(listed.viable.map((row) => row.itemId))
      for (const fact of culturas) {
        combinacoes += 1
        if (viaveis.has(fact.itemId) !== antigaRegraViavel(fact, season, day)) {
          mudancas.push(fact.itemId)
        }
      }
    }
  }

  expect(combinacoes).toBe(8288)
  expect(mudancas).toHaveLength(84)
  expect([...new Set(mudancas)].sort()).toEqual(['avocado', 'lychee', 'snake-fruit', 'snowdrop'])
})

test('estufa fora da estação segue viável e mostra a data de colheita', () => {
  const cauliflower = listFact(plantingFact({ itemId: 'cauliflower', growthDays: 10 }), {
    season: 'winter',
    day: 3,
    greenhouseUnlocked: true,
  })

  expect(cauliflower.viable).toBe(true)
  expect(cauliflower.row?.harvest).toEqual({ season: 'winter', day: 13, years: 0 })
  expect(cauliflower.row?.reason).toContain('Plantio no Inverno, dia 3, com 10 dias: colhe no Inverno, dia 13.')
})

test('cultura oceânica some enquanto a fazenda subaquática estiver desligada', () => {
  const listed = listPlantings(
    { ...catalog, plantingFacts: [plantingFact({ itemId: 'alga', cropKind: 'ocean' })] },
    state({ season: 'winter', day: 3 }),
    'pt-BR',
  )

  expect(listed.viable).toEqual([])
  expect(listed.unviable).toEqual([])
})

test('cultura oceânica com a fazenda liberada é viável em qualquer estação, com a data', () => {
  const seasons: CalendarSeasonId[] = ['spring', 'summer', 'fall', 'winter']

  for (const season of seasons) {
    const alga = listFact(
      plantingFact({ itemId: 'alga', cropKind: 'ocean', growthDays: 10, seasons: 'spring' }),
      { season, day: 3, oceanFarmUnlocked: true },
    )

    expect(alga.viable).toBe(true)
    expect(alga.row?.harvest).toEqual({ season, day: 13, years: 0 })
  }
})

test('cultura oceânica mostra o motivo com a data de colheita, em pt-BR e en', () => {
  const alga = plantingFact({ itemId: 'alga', cropKind: 'ocean', growthDays: 10, seasons: 'spring' })

  expect(listFact(alga, { season: 'winter', day: 3, oceanFarmUnlocked: true }).row?.reason).toBe(
    'Cultura oceânica não depende da estação e só pode ser plantada na fazenda subaquática. Plantio no Inverno, dia 3, com 10 dias: colhe no Inverno, dia 13.',
  )
  expect(listFact(alga, { season: 'winter', day: 3, oceanFarmUnlocked: true }, 'en').row?.reason).toBe(
    'An ocean crop does not depend on the season and can only be planted on the ocean farm. Planting in Winter, day 3, with 10 days: harvests in Winter, day 13.',
  )
})

test('cultura oceânica sem dias de crescimento segue viável e avisa a falta', () => {
  const alga = listFact(plantingFact({ itemId: 'alga', cropKind: 'ocean', growthDays: null }), {
    oceanFarmUnlocked: true,
  })

  expect(alga.viable).toBe(true)
  expect(alga.row?.harvest).toBeNull()
  expect(alga.row?.reason).toBe(
    'Cultura oceânica não depende da estação e só pode ser plantada na fazenda subaquática. Dias até a primeira colheita: não informado na fonte.',
  )
})

test('duas estações: offset mais crescimento igual a 56 é viável e 57 não', () => {
  const fato = plantingFact({ itemId: 'duas-estacoes', growthDays: 8, seasons: 'winter,spring' })
  const no56 = listFact(fato, { season: 'spring', day: 20 })
  const no57 = listFact(fato, { season: 'spring', day: 21 })

  expect(no56.viable).toBe(true)
  expect(no56.row?.harvest).toEqual({ season: 'spring', day: 28, years: 0 })
  expect(no57.viable).toBe(false)
  expect(no57.row?.harvest).toEqual({ season: 'summer', day: 1, years: 0 })
  expect(no57.row?.reason).toContain('A planta morre antes da colheita.')
})

test('inverno dia 28 com 4 dias, em winter,spring, colhe na primavera do ano seguinte', () => {
  const listed = listFact(plantingFact({ itemId: 'cruza-ano', growthDays: 4, seasons: 'winter,spring' }), {
    season: 'winter',
    day: 28,
  })

  expect(listed.viable).toBe(true)
  expect(listed.row?.harvest).toEqual({ season: 'spring', day: 4, years: 1 })
  expect(listed.row?.reason).toContain('colhe na Primavera, dia 4, no ano seguinte.')
})

test('cultura fora da estação não tem dia de colheita, mas a árvore mantém o seu', () => {
  const cauliflower = listFact(plantingFact({ itemId: 'cauliflower', growthDays: 10 }), {
    season: 'winter',
    day: 3,
  })
  const durian = listFact(
    plantingFact({ itemId: 'durian', cropKind: 'fruit-tree', growthDays: 28, seasons: 'spring' }),
    { season: 'winter', day: 10 },
  )

  expect(cauliflower.viable).toBe(false)
  expect(cauliflower.row?.harvest).toBeNull()
  expect(cauliflower.row?.reason).toBe('Esta cultura só cresce na Primavera.')
  expect(durian.row?.harvest).toEqual({ season: 'spring', day: 10, years: 1 })
})

test('rebrota nula em inglês mostra not informed e nunca does not regrow', () => {
  const listed = listFact(plantingFact({ itemId: 'sem-dado', regrows: null }), {}, 'en')

  expect(listed.row?.facts).toContain('Regrowth: not informed in the source.')
  expect(listed.row?.facts).not.toContain('Does not regrow.')
})

test('um dia de crescimento e uma rebrota de um dia usam o singular', () => {
  const fato = plantingFact({ itemId: 'um-dia', growthDays: 1, regrows: true, regrowIntervalDays: 1 })
  const pt = listFact(fato, { day: 3 })
  const en = listFact(fato, { day: 3 }, 'en')

  expect(pt.row?.reason).toBe('Plantio na Primavera, dia 3, com 1 dia: colhe na Primavera, dia 4.')
  expect(pt.row?.facts).toContain('1 dia até a primeira colheita.')
  expect(pt.row?.facts).toContain('Rebrota a cada dia.')
  expect(en.row?.reason).toBe('Planting in Spring, day 3, with 1 day: harvests in Spring, day 4.')
  expect(en.row?.facts).toContain('1 day until first harvest.')
  expect(en.row?.facts).toContain('Regrows every day.')
})

