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

export function parseTypesFromWikitext(wikitext) {
  const text = String(wikitext || '')
  const matches = [...text.matchAll(/\|type\s*=\s*([^\n|]+)/gi)]
  const types = []
  const seen = new Set()
  for (const match of matches) {
    const label = normalizeTypeLabel(match[1])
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

export function typeIdFromLabel(label) {
  return slug(label)
}