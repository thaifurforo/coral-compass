export function fold(value) {
  return String(value).trim().replace(/['’]/g, "'").toLocaleLowerCase('en')
}

export function slug(name) {
  return String(name)
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export function wikiTitleFromName(nameEn) {
  return String(nameEn).normalize('NFC').replaceAll('_', ' ').trim().replace(/ +/g, '_')
}

export function wikiTitleFromOfficialUrl(url) {
  if (typeof url !== 'string') return null
  try {
    const { hostname, protocol, pathname } = new URL(url)
    if (hostname !== 'coralisland.wiki' || !['https:', 'http:'].includes(protocol) || !pathname.startsWith('/wiki/')) {
      return null
    }
    return wikiTitleFromName(decodeURIComponent(pathname.slice('/wiki/'.length))) || null
  } catch {
    return null
  }
}

export function wikiTitleCandidates(nameEn, titleFromUrl) {
  const candidates = []
  const push = (value) => {
    const trimmed = String(value || '').trim()
    if (!trimmed) {
      return
    }
    const key = fold(trimmed.replace(/_/g, ' '))
    if (!candidates.some((entry) => fold(entry.replace(/_/g, ' ')) === key)) {
      candidates.push(trimmed)
    }
  }

  push(titleFromUrl)
  push(wikiTitleFromName(nameEn))
  const parts = String(nameEn || '')
    .trim()
    .split(/\s+/)
  if (parts.length > 1) {
    push(parts.map((part, index) => (index === 0 ? part : part.toLowerCase())).join('_'))
    push(parts.map((part, index) => (index === 0 ? part : part.toLowerCase())).join(' '))
  }

  return candidates
}

const TYPE_LABEL_CANONICAL = new Map(
  [
    'Vegetable',
    'Fruit',
    'Resource',
    'Consumable',
    'Fish',
    'Ranch',
    'Grain',
    'Artisan product',
    'Artisan equipment',
    'Scavengeable',
    'Fertilizer',
    'Equipment',
    'Machine',
    'Misc',
    'Crafting material',
    'Monster drop',
    'Seed',
  ].map((label) => [fold(label), label]),
)

export function normalizeTypeLabel(raw) {
  let value = String(raw || '').trim()
  if (!value) {
    return null
  }
  value = value.replace(/\[\[([^|\]]+)(?:\|[^\]]+)?\]\]/g, (_, target) => target.trim())
  value = value.replace(/<br\s*\/?>/gi, ' ')
  value = value.replace(/\{\{[^}]+\}\}/g, '').trim()
  value = value.replace(/&nbsp;/gi, ' ')
  if (!value) {
    return null
  }
  value = value.replace(/\s+/g, ' ')
  return TYPE_LABEL_CANONICAL.get(fold(value)) ?? value
}

function pushType(types, seen, label) {
  const normalized = normalizeTypeLabel(label)
  if (!normalized) {
    return
  }
  const key = fold(normalized)
  if (seen.has(key)) {
    return
  }
  seen.add(key)
  types.push(normalized)
}

export function parseTypesFromWikitext(wikitext) {
  const text = String(wikitext || '')
  const matches = [...text.matchAll(/\|type\s*=\s*([^\n|]+)/gi)]
  const types = []
  const seen = new Set()
  for (const match of matches) {
    pushType(types, seen, match[1])
  }
  return types
}

function stripHtmlText(fragment) {
  return String(fragment || '')
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/<style[\s\S]*?<\/style>/gi, '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseTypesFromOfficialHtml(html) {
  const text = String(html || '')
  const types = []
  const seen = new Set()

  for (const match of text.matchAll(/data-source="type"[\s\S]*?pi-data-value[^>]*>([\s\S]*?)<\/div>/gi)) {
    pushType(types, seen, stripHtmlText(match[1]))
  }

  for (const match of text.matchAll(/<th[^>]*>\s*Type\s*<\/th>\s*<td[^>]*>([\s\S]*?)<\/td>/gi)) {
    pushType(types, seen, stripHtmlText(match[1]))
  }

  if (types.length === 0) {
    return parseTypesFromWikitext(text)
  }

  return types
}

export function typesMatch(left, right) {
  const a = left.map((value) => fold(value)).sort().join('|')
  const b = right.map((value) => fold(value)).sort().join('|')
  return a === b
}

export function typeIdFromLabel(label) {
  return slug(label)
}

/** Alias usado pelo scrape de ficha completa (`wiki-item-ficha-utils`). */
export function parseTypesFromHtml(html) {
  return parseTypesFromOfficialHtml(html)
}

export function usesInfoboxFood(wikitext) {
  return /\{\{\s*Infobox food\b/i.test(String(wikitext || ''))
}

export function resolveTypeTermId(label, termsById) {
  const base = typeIdFromLabel(label)
  const existing = termsById.get(base)
  if (!existing || existing.kind === 'item-type') {
    return base
  }
  const prefixed = `type-${base}`
  if (!termsById.has(prefixed)) {
    return prefixed
  }
  const prefixedTerm = termsById.get(prefixed)
  if (prefixedTerm?.kind === 'item-type') {
    return prefixed
  }
  let suffix = 2
  while (termsById.has(`${prefixed}-${suffix}`)) {
    suffix += 1
  }
  return `${prefixed}-${suffix}`
}