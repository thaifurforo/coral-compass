import type { AppLanguage, CatalogDocument, CatalogItem, DisplayName, ItemPriceRow, QualityId } from '../types/catalog.ts'
import { resolveDisplayName } from './display-name.ts'

const QUALITIES: QualityId[] = ['basic', 'bronze', 'silver', 'gold', 'osmium']

const QUALITY_HUNDREDTHS: Record<Exclude<QualityId, 'basic'>, number> = {
  bronze: 115,
  silver: 130,
  gold: 150,
  osmium: 200,
}

function calculatedFromBasic(basic: number, quality: Exclude<QualityId, 'basic'>): number {
  return Math.floor((basic * QUALITY_HUNDREDTHS[quality] + 50) / 100)
}

function qualityName(catalog: CatalogDocument, quality: QualityId, language: AppLanguage): DisplayName {
  const termId = `quality-${quality}`
  const term = catalog.terms.find((entry) => entry.id === termId)
  return term
    ? resolveDisplayName(term, language)
    : { text: termId, language, ptBrConfirmed: false, ptBrResolved: false }
}

export function informedAmount(catalog: CatalogDocument, itemId: string, quality: ItemPriceRow['quality']): number | null {
  const price = catalog.itemPrices.find((entry) => entry.itemId === itemId && entry.quality === quality)
  if (!price || price.amountStatus === 'missing' || price.amountStatus === 'not-sellable') {
    return null
  }
  return typeof price.amount === 'number' ? price.amount : null
}

export function resolveItemPrices({ catalog, item, language }: {
  catalog: CatalogDocument
  item: CatalogItem
  language: AppLanguage
}): ItemPriceRow[] {
  if (item.sellable === false) {
    if (!item.hasQuality) {
      return [{ quality: 'single', qualityName: null, amount: null, amountStatus: 'not-sellable' }]
    }
    return QUALITIES.map((quality) => ({
      quality,
      qualityName: qualityName(catalog, quality, language),
      amount: null,
      amountStatus: 'not-sellable',
    }))
  }

  if (!item.hasQuality) {
    const amount = informedAmount(catalog, item.id, 'single')
    return [{ quality: 'single', qualityName: null, amount, amountStatus: amount === null ? 'missing' : 'informed' }]
  }

  const basic = informedAmount(catalog, item.id, 'basic')
  return QUALITIES.map((quality) => {
    const name = qualityName(catalog, quality, language)
    const informed = quality === 'basic' ? basic : informedAmount(catalog, item.id, quality)
    if (informed !== null) {
      return { quality, qualityName: name, amount: informed, amountStatus: 'informed' }
    }
    if (quality !== 'basic' && basic !== null) {
      return { quality, qualityName: name, amount: calculatedFromBasic(basic, quality), amountStatus: 'calculated' }
    }
    return { quality, qualityName: name, amount: null, amountStatus: 'missing' }
  })
}
