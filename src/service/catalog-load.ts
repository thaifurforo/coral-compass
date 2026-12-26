import { EXPECTED_CATALOG_VERSION } from '../config/app.ts'
import type {
  CatalogDocument,
  CatalogItem,
  CatalogLoadError,
  CatalogReader,
  CatalogUtensil,
  CropKind,
  GameIcon,
  ItemPrice,
  PlantingFact,
} from '../types/catalog.ts'

export type CatalogLoadResult =
  | { ok: true; catalog: CatalogDocument }
  | { ok: false; error: CatalogLoadError }

const failure = (message: string): CatalogLoadResult => ({
  ok: false,
  error: { message, items: [] },
})

const CROP_KINDS: CropKind[] = ['land', 'fruit-plant', 'fruit-tree', 'ocean']

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function asString(value: unknown): string | null {
  return typeof value === 'string' && value.trim() !== '' ? value : null
}

function asNullableNumber(value: unknown): number | null | undefined {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value === 'number' && Number.isFinite(value)) {
    return value
  }
  return undefined
}

function asNullableBoolean(value: unknown): boolean | null | undefined {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value === 'boolean') {
    return value
  }
  return undefined
}

function readIcons(value: unknown): GameIcon[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const icons: GameIcon[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const termId = asString(entry.termId)
    const iconStatus = entry.iconStatus
    if (!termId || (iconStatus !== 'informed' && iconStatus !== 'missing')) {
      return null
    }
    icons.push({
      termId,
      assetPath: typeof entry.assetPath === 'string' ? entry.assetPath : undefined,
      iconStatus,
      sourceId: typeof entry.sourceId === 'string' ? entry.sourceId : undefined,
    })
  }
  return icons
}

function readItems(value: unknown): CatalogItem[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const items: CatalogItem[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    if (
      !id ||
      !termId ||
      typeof entry.sellable !== 'boolean' ||
      typeof entry.hasQuality !== 'boolean' ||
      typeof entry.museumDonatable !== 'boolean'
    ) {
      return null
    }
    items.push({
      id,
      termId,
      sellable: entry.sellable,
      hasQuality: entry.hasQuality,
      museumDonatable: entry.museumDonatable,
    })
  }
  return items
}

function readUtensils(value: unknown): CatalogUtensil[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const utensils: CatalogUtensil[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    if (!id || !termId) {
      return null
    }
    utensils.push({ id, termId })
  }
  return utensils
}

function readItemPrices(value: unknown): ItemPrice[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const prices: ItemPrice[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const itemId = asString(entry.itemId)
    const quality = asString(entry.quality)
    const amountStatus = asString(entry.amountStatus)
    const amount = asNullableNumber(entry.amount)
    if (!itemId || !quality || !amountStatus || amount === undefined) {
      return null
    }
    prices.push({
      itemId,
      quality,
      amount,
      amountStatus,
      sourceId: typeof entry.sourceId === 'string' ? entry.sourceId : undefined,
    })
  }
  return prices
}

function readPlantingFacts(value: unknown): PlantingFact[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const facts: PlantingFact[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const itemId = asString(entry.itemId)
    const cropKind = asString(entry.cropKind)
    const growthDaysStatus = asString(entry.growthDaysStatus)
    const sourceId = asString(entry.sourceId)
    const growthDays = asNullableNumber(entry.growthDays)
    const regrows = asNullableBoolean(entry.regrows)
    const regrowIntervalDays = asNullableNumber(entry.regrowIntervalDays)
    if (
      !itemId ||
      !cropKind ||
      !CROP_KINDS.includes(cropKind as CropKind) ||
      !growthDaysStatus ||
      !sourceId ||
      growthDays === undefined ||
      regrows === undefined ||
      regrowIntervalDays === undefined
    ) {
      return null
    }
    facts.push({
      itemId,
      cropKind,
      growthDays,
      growthDaysStatus,
      regrows,
      regrowIntervalDays,
      seasons: typeof entry.seasons === 'string' ? entry.seasons : null,
      townRankRequired: typeof entry.townRankRequired === 'string' ? entry.townRankRequired : null,
      sourceId,
    })
  }
  return facts
}

export async function loadCatalog(reader: CatalogReader): Promise<CatalogLoadResult> {
  let raw: string
  try {
    raw = await reader.readCatalogText()
  } catch {
    return failure('Não foi possível carregar o catálogo. Os itens não foram inventados.')
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
  }

  if (!isRecord(parsed) || !isRecord(parsed.manifest)) {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
  }

  const catalogVersion = asString(parsed.manifest.catalogVersion)
  const generatedAt = asString(parsed.manifest.generatedAt)
  if (!catalogVersion || !generatedAt) {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
  }

  if (catalogVersion !== EXPECTED_CATALOG_VERSION) {
    return failure('A versão do catálogo não é a esperada. Os itens não foram inventados.')
  }

  if (!Array.isArray(parsed.sources) || !Array.isArray(parsed.terms)) {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
  }

  const icons = readIcons(parsed.icons)
  if (!icons) {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
  }

  const items = readItems(parsed.items)
  const utensils = readUtensils(parsed.utensils)
  const itemPrices = readItemPrices(parsed.itemPrices)
  const plantingFacts = readPlantingFacts(parsed.plantingFacts)
  if (!items || !utensils || !itemPrices || !plantingFacts) {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
  }

  for (const icon of icons) {
    if (icon.iconStatus !== 'informed') {
      continue
    }
    if (!icon.assetPath || !(await reader.iconFileExists(icon.assetPath))) {
      return failure('O catálogo está inválido porque falta um arquivo de ícone. Os itens não foram inventados.')
    }
  }

  return {
    ok: true,
    catalog: {
      manifest: {
        catalogVersion,
        generatedAt,
        notes: typeof parsed.manifest.notes === 'string' ? parsed.manifest.notes : undefined,
      },
      sources: parsed.sources as CatalogDocument['sources'],
      terms: parsed.terms as CatalogDocument['terms'],
      items,
      utensils,
      icons,
      itemPrices,
      plantingFacts,
    },
  }
}
