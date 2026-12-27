import { fold, normalizeTypeLabel, parseTypesFromHtml, parseTypesFromWikitext, usesInfoboxFood } from './wiki-item-type-utils.mjs'

const QUALITY_KEYS = [
  ['basic', 'sell'],
  ['bronze', 'bronze'],
  ['silver', 'silver'],
  ['gold', 'gold'],
  ['osmium', 'osmium'],
]

const HEALTH_KEYS = [
  ['basic', 'health'],
  ['bronze', 'health_bronze'],
  ['silver', 'health_silver'],
  ['gold', 'health_gold'],
  ['osmium', 'health_osmium'],
]

const ENERGY_KEYS = [
  ['basic', 'energy'],
  ['bronze', 'energy_bronze'],
  ['silver', 'energy_silver'],
  ['gold', 'energy_gold'],
  ['osmium', 'energy_osmium'],
]

export function wikiPlainText(value) {
  let text = String(value || '')
  text = text.replace(/<!--[\s\S]*?-->/g, ' ')
  text = text.replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)))
  text = text.replace(/&nbsp;/gi, ' ')
  text = text.replace(/&amp;/gi, '&')
  text = text.replace(/\[\[([^|\]]+)\|([^\]]+)\]\]/g, '$2')
  text = text.replace(/\[\[([^\]]+)\]\]/g, '$1')
  text = text.replace(/\{\{[^{}]*\}\}/g, ' ')
  text = text.replace(/'{2,}/g, '')
  text = text.replace(/<[^>]+>/g, ' ')
  return text.replace(/\s+/g, ' ').trim()
}

function findTemplate(wikitext, predicate) {
  const text = String(wikitext || '')
  let index = 0
  while (index < text.length) {
    const start = text.indexOf('{{', index)
    if (start < 0) {
      return null
    }
    let depth = 0
    let cursor = start
    while (cursor < text.length) {
      if (text.startsWith('{{', cursor)) {
        depth += 1
        cursor += 2
        continue
      }
      if (text.startsWith('}}', cursor)) {
        depth -= 1
        cursor += 2
        if (depth === 0) {
          const body = text.slice(start + 2, cursor - 2)
          const name = body.split('|')[0].trim()
          if (predicate(name)) {
            return { name, body, start, end: cursor }
          }
          break
        }
        continue
      }
      cursor += 1
    }
    index = start + 2
  }
  return null
}

export function parseTemplateParams(body) {
  const text = String(body || '')
  const firstPipe = text.indexOf('|')
  if (firstPipe < 0) {
    return {}
  }
  const params = {}
  let depth = 0
  let current = ''
  for (let index = firstPipe; index < text.length; index += 1) {
    const char = text[index]
    if (text.startsWith('{{', index) || text.startsWith('[[', index)) {
      depth += 1
    } else if ((text.startsWith('}}', index) || text.startsWith(']]', index)) && depth > 0) {
      depth -= 1
    }
    if (char === '|' && depth === 0) {
      assignParam(params, current)
      current = ''
      continue
    }
    current += char
  }
  assignParam(params, current)
  return params
}

function assignParam(params, chunk) {
  const text = String(chunk || '').replace(/^\|/, '')
  const split = text.indexOf('=')
  if (split < 0) {
    return
  }
  const key = text.slice(0, split).trim().toLocaleLowerCase('en')
  const value = text
    .slice(split + 1)
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .trim()
  if (key) {
    params[key] = value
  }
}

export function parseFirstInfobox(wikitext) {
  const template = findTemplate(wikitext, (name) => /^infobox\b/i.test(name))
  if (!template) {
    return { name: null, params: {} }
  }
  return { name: template.name, params: parseTemplateParams(template.body) }
}

export function wikiSection(wikitext, heading) {
  const text = String(wikitext || '')
  const pattern = new RegExp(`(?:^|\\n)==\\s*${heading}\\s*==\\s*\\n?([\\s\\S]*?)(?=\\n==[^=]|$)`, 'i')
  const match = text.match(pattern)
  return match ? match[1].trim() : ''
}

export function wikiSubsection(wikitext, heading) {
  const text = String(wikitext || '')
  const pattern = new RegExp(`(?:^|\\n)===\\s*${heading}\\s*===\\s*\\n?([\\s\\S]*?)(?=\\n===?[^=]|$)`, 'i')
  const match = text.match(pattern)
  return match ? match[1].trim() : ''
}

function splitPeople(value) {
  return String(value || '')
    .split(';')
    .map((entry) => wikiPlainText(entry))
    .filter(Boolean)
}

export function parseGifting(wikitext) {
  const template = findTemplate(wikitext, (name) => fold(name) === 'gifted item')
  const params = template ? parseTemplateParams(template.body) : {}
  const section = wikiSubsection(wikitext, 'Gifting') || wikiSection(wikitext, 'Gifting') || wikiSection(wikitext, 'Gifts')
  return {
    love: splitPeople(params.love),
    like: splitPeople(params.like),
    neutral: splitPeople(params.neutral),
    dislike: splitPeople(params.dislike),
    hate: splitPeople(params.hate),
    wikitext: section || (template ? template.body.trim() : ''),
  }
}

function parseNumberMap(params, pairs) {
  const values = {}
  for (const [quality, key] of pairs) {
    const raw = params[key]
    if (raw == null || raw === '') {
      continue
    }
    const numeric = String(raw).replace(/,/g, '').match(/-?\d+(?:\.\d+)?/)
    const amount = numeric ? Number(numeric[0]) : Number.NaN
    values[quality] = Number.isFinite(amount) ? amount : wikiPlainText(raw)
  }
  return values
}

export function parseRenderedInfobox(html) {
  const text = String(html || '')
  const rows = []
  const pattern =
    /<div class="pi-item pi-data[^"]*"(?:\s+data-source="([^"]*)")?[\s\S]*?<h3 class="pi-data-label[^"]*">([\s\S]*?)<\/h3>[\s\S]*?<div class="pi-data-value[^"]*">([\s\S]*?)<\/div>/gi
  for (const match of text.matchAll(pattern)) {
    rows.push({
      source: match[1] || null,
      label: wikiPlainText(match[2]),
      value: wikiPlainText(match[3]),
    })
  }
  return rows
}

function renderedValue(rows, labels) {
  const wanted = labels.map((label) => fold(label))
  return rows.find((row) => wanted.includes(fold(row.label.replace(/\u00ad/g, ''))))?.value ?? null
}

export function extractOfficialFicha({ wikitext = '', html = '' } = {}) {
  const infobox = parseFirstInfobox(wikitext)
  const renderedInfobox = parseRenderedInfobox(html)
  const renderedTypes = parseTypesFromHtml(html)
  const wikitextTypes = parseTypesFromWikitext(wikitext)
  const types =
    renderedTypes.length > 0
      ? renderedTypes
      : wikitextTypes.length > 0
        ? wikitextTypes
        : usesInfoboxFood(wikitext)
          ? ['Consumable']
          : []
  const howToObtainWiki = wikiSection(wikitext, 'How to obtain')
  const unlockRendered = renderedValue(renderedInfobox, ['Unlock requirements', 'Unlock require­ments'])
  return {
    types,
    infoboxName: infobox.name,
    infoboxParams: infobox.params,
    renderedInfobox,
    sellPrices: parseNumberMap(infobox.params, QUALITY_KEYS),
    restore: {
      health: parseNumberMap(infobox.params, HEALTH_KEYS),
      energy: parseNumberMap(infobox.params, ENERGY_KEYS),
      rendered: renderedValue(renderedInfobox, ['Restores']),
    },
    unlockRequirements: {
      townRank: infobox.params.rank ? wikiPlainText(infobox.params.rank) : null,
      mastery: infobox.params.mastery ? wikiPlainText(infobox.params.mastery) : null,
      rendered: unlockRendered,
    },
    growthTime: {
      raw: infobox.params.growth ? wikiPlainText(infobox.params.growth) : null,
      rendered: renderedValue(renderedInfobox, ['Growth time']),
    },
    season: {
      raw: infobox.params.season ? wikiPlainText(infobox.params.season) : null,
      rendered: renderedValue(renderedInfobox, ['Season']),
    },
    howToObtain: howToObtainWiki
      ? { wikitext: howToObtainWiki, text: wikiPlainText(howToObtainWiki) }
      : null,
    gifting: parseGifting(wikitext),
    description: infobox.params.description ? wikiPlainText(infobox.params.description) : null,
  }
}

export function fallbackTypesFromWikitext(wikitext) {
  const parsed = parseTypesFromWikitext(wikitext)
  if (parsed.length > 0) {
    return parsed
  }
  if (usesInfoboxFood(wikitext)) {
    return ['Consumable']
  }
  return []
}

export { normalizeTypeLabel }
