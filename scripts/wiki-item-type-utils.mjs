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
  return String(nameEn).trim().replace(/ /g, '_')
}

export function wikiTitleFromOfficialUrl(url) {
  if (!url || !url.includes('coralisland.wiki/wiki/')) {
    return null
  }
  const encoded = url.split('/wiki/')[1]?.split('#')[0]
  if (!encoded) {
    return null
  }
  try {
    return decodeURIComponent(encoded.replace(/\+/g, ' '))
  } catch {
    return encoded.replace(/_/g, ' ')
  }
}

export function normalizeTypeLabel(raw) {
  let value = String(raw || '').trim()
  if (!value) {
    return null
  }
  value = value.replace(/\[\[([^|\]]+)(?:\|[^\]]+)?\]\]/g, (_, target) => target.trim())
  value = value.replace(/<br\s*\/?>/gi, ' ')
  value = value.replace(/\{\{[^}]+\}\}/g, '').trim()
  if (!value) {
    return null
  }
  return value.replace(/\s+/g, ' ')
}

function collectTypes(values) {
  const types = []
  const seen = new Set()
  for (const value of values) {
    const label = normalizeTypeLabel(value)
    if (!label) {
      continue
    }
    const key = fold(label)
    if (seen.has(key)) {
      continue
    }
    seen.add(key)
    types.push(label)
  }
  return types
}

export function parseTypesFromWikitext(wikitext) {
  const text = String(wikitext || '')
  const matches = [...text.matchAll(/\|\s*type\s*=\s*([^\n|]+)/gi)]
  return collectTypes(matches.map((match) => match[1]))
}

export function parseTypesFromHtml(html) {
  const text = String(html || '')
  const matches = [
    ...text.matchAll(/data-source="type2?"[\s\S]*?<div class="pi-data-value[^"]*">([\s\S]*?)<\/div>/gi),
  ]
  return collectTypes(matches.map((match) => match[1].replace(/<[^>]+>/g, ' ')))
}

export function usesInfoboxFood(wikitext) {
  return /\{\{\s*Infobox food\b/i.test(String(wikitext || ''))
}

export function typeIdFromLabel(label) {
  return slug(label)
}