import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { expect, test } from 'vitest'
import { createFileCatalogReader } from '../repository/catalog-file-reader.ts'
import { createMemoryPersonalStorage } from '../repository/memory-storage.ts'
import {
  listInventory,
  listMachines,
  listMasteries,
  listUtensils,
  setInventoryQuantity,
  setMachineOwned,
  setMasteryLevel,
  setUtensilOwned,
} from './inventory.ts'
import { startApp } from './start-app.ts'

const here = dirname(fileURLToPath(import.meta.url))
const seedRoot = join(here, '..', '..', 'catalog')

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

async function startSeed(storage = createMemoryPersonalStorage()) {
  const result = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(result.ok).toBe(true)
  return { result, storage }
}

test('inventário vazio não lista itens do catálogo e os utensílios continuam', async () => {
  const { result } = await startSeed()
  if (!result.ok) {
    return
  }

  const inventory = listInventory(result, 'pt-BR')
  expect(inventory).toEqual([])
  const utensils = listUtensils(result, 'pt-BR')
  expect(utensils.map((entry) => entry.utensilId)).toEqual(STARTING_UTENSILS)
  expect(utensils).toHaveLength(9)
  expect(utensils.every((entry) => entry.displayName.text.length > 0)).toBe(true)
  expect(utensils.every((entry) => entry.icon.status === 'informed')).toBe(true)

  const machines = listMachines(result, 'pt-BR')
  const masteries = listMasteries(result, 'pt-BR')
  expect(machines.map((entry) => entry.machineId)).toEqual(
    expect.arrayContaining(['furnace', 'mason-jar', 'dehydrator']),
  )
  expect(machines.find((entry) => entry.machineId === 'furnace')?.displayName.text).toBe('Fornalha')
  expect(machines.find((entry) => entry.machineId === 'dehydrator')?.displayName.text).toBe('Desidratador')
  expect(masteries.map((entry) => entry.masteryId)).toEqual([
    'farming',
    'ranching',
    'foraging',
    'mining',
    'diving',
    'catching',
    'fishing',
    'combat',
  ])
  expect(masteries.map((entry) => entry.displayName.text)).toEqual([
    'Agricultura',
    'Pecuária',
    'Coleta',
    'Mineração',
    'Mergulho',
    'Captura',
    'Pesca',
    'Combate',
  ])
  expect(masteries.every((entry) => entry.level === null)).toBe(true)
})

test('busca do inventário encontra Nabo em estoque e ignora utensílio', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const stocked = setInventoryQuantity(
    { itemId: 'turnip', quantity: 1 },
    { started: result, personalStorage: storage },
  )
  expect(stocked.ok).toBe(true)
  if (!stocked.ok) {
    return
  }

  const byPtBr = listInventory(stocked.started, 'pt-BR', 'nabo').map((entry) => entry.itemId)
  const byEnglish = listInventory(stocked.started, 'pt-BR', 'Turnip').map((entry) => entry.itemId)

  expect(byPtBr).toContain('turnip')
  expect(byEnglish).toContain('turnip')
  expect(byPtBr).not.toContain('shrimp')
  expect(listInventory(stocked.started, 'pt-BR', 'xyzzy-inventario')).toEqual([])
  expect(listUtensils(stocked.started, 'pt-BR')).toHaveLength(9)

  const turnip = listInventory(stocked.started, 'pt-BR', 'nabo').find((entry) => entry.itemId === 'turnip')
  expect(turnip?.displayName.text).toBe('Nabo')
  expect(turnip?.icon.status).toBe('informed')
})

test('grava quantidade e posse no estado pessoal', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const quantity = setInventoryQuantity({ itemId: 'turnip', quantity: 2 }, {
    started: result,
    personalStorage: storage,
  })
  expect(quantity.ok).toBe(true)
  if (!quantity.ok) {
    return
  }

  const owned = setUtensilOwned({ utensilId: 'pot', owned: true }, {
    started: quantity.started,
    personalStorage: storage,
  })
  expect(owned.ok).toBe(true)
  if (!owned.ok) {
    return
  }

  expect(listInventory(owned.started, 'pt-BR', 'turnip').find((entry) => entry.itemId === 'turnip')?.quantity).toBe(2)
  expect(listUtensils(owned.started, 'pt-BR').find((entry) => entry.utensilId === 'pot')?.owned).toBe(true)
})

test('a busca do inventário encontra Kiln pelo nome Forno do jogo quando há estoque', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const stocked = setInventoryQuantity(
    { itemId: 'kiln', quantity: 1 },
    { started: result, personalStorage: storage },
  )
  expect(stocked.ok).toBe(true)
  if (!stocked.ok) {
    return
  }

  const listed = listInventory(stocked.started, 'pt-BR', 'Forno')
  expect(listed.map((entry) => entry.itemId)).toContain('kiln')
  expect(listed.find((entry) => entry.itemId === 'kiln')?.displayName.text.startsWith('Forno')).toBe(true)
})

test('grava máquina e Domínio e o estado continua depois de recarregar', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const owned = setMachineOwned({ machineId: 'furnace', owned: true }, {
    started: result,
    personalStorage: storage,
  })
  expect(owned.ok).toBe(true)
  if (!owned.ok) {
    return
  }

  const farming = setMasteryLevel({ masteryId: 'farming', level: 4 }, {
    started: owned.started,
    personalStorage: storage,
  })
  expect(farming.ok).toBe(true)
  if (!farming.ok) {
    return
  }

  expect(listMachines(farming.started, 'pt-BR').find((entry) => entry.machineId === 'furnace')?.owned).toBe(true)
  expect(listMasteries(farming.started, 'pt-BR').find((entry) => entry.masteryId === 'farming')?.level).toBe(4)

  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)
  if (!reloaded.ok) {
    return
  }

  expect(listMachines(reloaded, 'pt-BR').find((entry) => entry.machineId === 'furnace')?.owned).toBe(true)
  expect(listMasteries(reloaded, 'pt-BR').find((entry) => entry.masteryId === 'farming')?.level).toBe(4)
  expect(listMasteries(reloaded, 'pt-BR').find((entry) => entry.masteryId === 'mining')?.level).toBeNull()
})

test('nível de Domínio inválido é recusado e o último valor válido permanece', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const saved = setMasteryLevel({ masteryId: 'mining', level: 7 }, {
    started: result,
    personalStorage: storage,
  })
  expect(saved.ok).toBe(true)
  if (!saved.ok) {
    return
  }

  const rejected = setMasteryLevel({ masteryId: 'mining', level: 11 }, {
    started: saved.started,
    personalStorage: storage,
  })
  expect(rejected.ok).toBe(false)
  if (rejected.ok) {
    return
  }
  expect(rejected.error.message.length).toBeGreaterThan(0)
  expect(listMasteries(saved.started, 'pt-BR').find((entry) => entry.masteryId === 'mining')?.level).toBe(7)
})

test('quantidade inválida é recusada e o último valor válido permanece', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const saved = setInventoryQuantity({ itemId: 'shrimp', quantity: 5 }, {
    started: result,
    personalStorage: storage,
  })
  expect(saved.ok).toBe(true)
  if (!saved.ok) {
    return
  }

  const rejected = setInventoryQuantity({ itemId: 'shrimp', quantity: -3 }, {
    started: saved.started,
    personalStorage: storage,
  })
  expect(rejected.ok).toBe(false)
  if (rejected.ok) {
    return
  }
  expect(rejected.error.message.length).toBeGreaterThan(0)
  expect(listInventory(saved.started, 'pt-BR', 'shrimp').find((entry) => entry.itemId === 'shrimp')?.quantity).toBe(5)
})

test('quantidade 0 tira o item do estoque e o estado continua depois de recarregar', async () => {
  const { result, storage } = await startSeed()
  if (!result.ok) {
    return
  }

  const withStock = setInventoryQuantity({ itemId: 'turnip', quantity: 4 }, {
    started: result,
    personalStorage: storage,
  })
  expect(withStock.ok).toBe(true)
  if (!withStock.ok) {
    return
  }

  const owned = setUtensilOwned({ utensilId: 'oven', owned: true }, {
    started: withStock.started,
    personalStorage: storage,
  })
  expect(owned.ok).toBe(true)
  if (!owned.ok) {
    return
  }

  const cleared = setInventoryQuantity({ itemId: 'turnip', quantity: 0 }, {
    started: owned.started,
    personalStorage: storage,
  })
  expect(cleared.ok).toBe(true)
  if (!cleared.ok) {
    return
  }
  expect(cleared.started.personalState.inventory.turnip).toBeUndefined()
  expect(listInventory(cleared.started, 'pt-BR', 'turnip')).toEqual([])

  const reloaded = await startApp({
    catalogReader: createFileCatalogReader(seedRoot),
    personalStorage: storage,
  })
  expect(reloaded.ok).toBe(true)
  if (!reloaded.ok) {
    return
  }

  expect(reloaded.personalState.inventory.turnip).toBeUndefined()
  expect(listInventory(reloaded, 'pt-BR', 'turnip')).toEqual([])
  expect(listUtensils(reloaded, 'pt-BR').find((entry) => entry.utensilId === 'oven')?.owned).toBe(true)
})
