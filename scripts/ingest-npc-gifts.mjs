import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'
import { gzipSync } from 'node:zlib'
import { wikiTitleOverrideForItem } from './item-wiki-title-overrides.mjs'
import { t52ConfirmedGenerals, t52ConfirmedPairs, t52GiftSource } from './t52-gift-confirmations.mjs'
import { slug } from './wiki-item-type-utils.mjs'
import { confirmedGiftGroups } from './wiki-npc-gift-groups.mjs'
import {
  characterGiftRows, fandomGiftFacts, giftTitleKey, itemGiftFacts, resolveGiftPair, resolveNpcName,
  withoutWikiComments,
} from './wiki-npc-gift-utils.mjs'

const FANDOM_CAPTURE_DATE = '2026-12-28'
const itemAliases = {
  'bok coy': 'bok choy', 'brussels sprouts': 'brussel sprouts', 'lion fish': 'lionfish',
  'sauteed chards': 'sauteed chard', 'chocolate chip muffin': 'chocolate chip muffins',
  'moon cake': 'mooncake', 'fried tempe': 'fried tempeh', 'sunny side-up': 'sunny-side-up eggs',
  'sunny-side-up': 'sunny-side-up eggs', 'pineapple upside down-cake': 'pineapple upside-down cake',
  'float critter scent': 'floating critter scent', 'crawling critter trap': 'crawler trap',
  compass: 'ancient compass', turnips: 'turnip', soybeans: 'soybean', 'lily (flower)': 'lily',
  'green smoothies': 'green smoothie', pancake: 'pancakes', 'coffee beans': 'coffee bean',
  'monk fish (angler)': 'monkfish', // Lista Fish e o mesmo ícone 841 da tabela de Theo.
  'c.i. jo': 'ci jo', // Tipo Artifacts, lista Artifact e ícone CI JO.
}

const fandomAliases = {
  'banded woollybear': 'banded wollybear', // Insect: Banded Wollybear; Game.locres: mesmo inseto.
  'eight-armed sea star': 'eight-armed starfish', // Critter: Eight-Armed Starfish.
  'green lipped mussel': 'green lip mussel', // Forageable e grupo Mussel.
}

function append(map, key, value) {
  if (!map.has(key)) map.set(key, [])
  map.get(key).push(value)
}

const pairKey = (npcId, itemId) => `${npcId}:${itemId}`
const confirmedFact = (grade) => grade && { grade, source: t52GiftSource }
const unique = (values) => [...new Set(values)]
const sorted = (values) => [...values].sort()
const tally = (values) => {
  const counts = {}
  for (const value of values) counts[value] = (counts[value] ?? 0) + 1
  return counts
}

function catalogNames(catalog) {
  const terms = new Map(catalog.terms.map((term) => [term.id, term.nameEn]))
  const names = new Map()
  for (const item of catalog.items) append(names, giftTitleKey(terms.get(item.termId)), item.id)
  const npcNames = new Map(catalog.npcs.map(({ id, termId }) => [giftTitleKey(terms.get(termId)), id]))
  npcNames.set('nanda devi', 'queen-nanda-devi')
  return {
    itemFor(title) {
      const key = giftTitleKey(title)
      const ids = names.get(itemAliases[key] ?? key)
      return ids?.length === 1 ? ids[0] : null
    },
    npcFor: (name) => npcNames.get(giftTitleKey(resolveNpcName(name))),
  }
}

function officialItems(pages, itemFor, npcFor, officialScope, officialSource, report) {
  const order = [...pages['Module:Gifted item'].wikitext.match(/local order\s*=\s*\{([^}]+)/)[1]
    .matchAll(/'(\w+)'/g)].map(([, grade]) => grade)
  const titles = new Map(Object.keys(pages).map((title) => [giftTitleKey(title), title]))
  const associations = new Map()
  for (const title of sorted(Object.keys(pages))) {
    const page = pages[title]
    if (page.ns !== 0 || title.startsWith('Fish Test/')) continue
    const text = withoutWikiComments(page.wikitext)
    if (/\{\{\s*Infobox character\b/i.test(text)) continue
    const itemId = itemFor(title)
    if (page.redirect) {
      const target = text.match(/#redirect\s*\[\[([^#|\]]+)\]\]/i)?.[1]
      const canonical = target && titles.get(giftTitleKey(target))
      if (itemId && canonical) append(associations, canonical, itemId)
      continue
    }
    const box = text.match(/\{\{\s*Infobox (?:item|crop|fish|scavenge|artisan product)\b([\s\S]*?)\}\}/i)
    const boxTitle = box?.[1].match(/^\|\s*title\s*=\s*([^|\n]+)/im)?.[1]
    const id = itemId ?? (boxTitle && itemFor(boxTitle))
    if (!id) continue
    const override = wikiTitleOverrideForItem(id)
    if (!override || giftTitleKey(override) === giftTitleKey(title)) append(associations, title, id)
  }

  const categories = new Map()
  const inputs = new Map()
  const facts = new Map()
  for (const [title, candidates] of associations) {
    const page = pages[title]
    const ids = unique(candidates)
    if (ids.length !== 1 || page.redirect) {
      report.itemIdentities.push({ title, ids })
      continue
    }
    const id = ids[0]
    const text = withoutWikiComments(page.wikitext)
    for (const rawCategory of page.categories) {
      const name = rawCategory.replace(/^Category:/, '')
      if (!categories.has(name)) categories.set(name, new Map())
      categories.get(name).set(id, title)
    }
    for (const [, recipe] of text.matchAll(/\{\{Recipe\b([\s\S]*?)\}\}/gi)) {
      const ingredients = recipe.match(/^\|\s*items\s*=\s*([^|\n]+)/im)?.[1]
      for (const name of ingredients?.split(';') ?? []) {
        if (name.trim()) append(inputs, id, name.split('*')[0].trim())
      }
    }
    if (!/\{\{\s*Gifted item\s*(?=\|)/i.test(text)) continue
    const source = officialSource(title)
    const parsed = itemGiftFacts(text, (name) => {
      const npc = npcFor(name)
      return officialScope.has(npc) ? npc : null
    }, source, order)
    if (facts.has(id)) throw new Error(`Mais de uma ficha oficial de presentes para ${id}.`)
    facts.set(id, parsed)
  }
  return { facts, categories, inputs, associations }
}

function fandomItems(snapshot, itemFor, npcFor, associations, report) {
  const facts = new Map()
  for (const title of sorted(Object.keys(snapshot))) {
    if (/^Fish Test\//i.test(title)) continue
    const suffix = title.match(/^(.+) \((flower|fish|item)\)$/i)
    const exactAssociation = [...(associations.get(title) ?? [])]
    const parsed = fandomGiftFacts(snapshot[title], npcFor, { wiki: 'fandom', page: title, capturedAt: FANDOM_CAPTURE_DATE })
    if (!parsed.general.length && !parsed.own.size) continue
    const itemId = itemFor(fandomAliases[giftTitleKey(title)] ?? title)
      ?? (suffix && exactAssociation.includes(itemFor(suffix[1])) ? itemFor(suffix[1]) : null)
    if (!itemId) {
      report.unlinkedFandomPages.push(title)
      continue
    }
    if (facts.has(itemId)) throw new Error(`Mais de uma ficha da Fandom de presentes para ${itemId}.`)
    facts.set(itemId, parsed)
  }
  return facts
}

function characterFacts({ pages, npcFor, itemFor, groupData, officialSource, report }) {
  const own = new Map()
  const groupFacts = new Map()
  const groupRows = []
  let rowCount = 0
  const pageNames = []
  for (const title of sorted(Object.keys(pages))) {
    if (pages[title].ns !== 0 || pages[title].redirect) continue
    const rows = characterGiftRows(pages[title].wikitext)
    if (!rows.length) continue
    pageNames.push(title)
    rowCount += rows.length
    const npcId = npcFor(title)
    if (!npcId || npcId === 'gort') {
      report.excludedCharacterPages[title] = rows.length
      continue
    }
    for (const row of rows) {
      const fact = { ...row, npcId, source: officialSource(title, true) }
      const label = giftTitleKey(row.label)
      const [base, exclusions = ''] = label.split(' (except ')
      if (label.startsWith('universal ') || label === 'decent gifts') {
        if (label.includes('except')) report.generalReferencesWithExclusions.push(fact)
        continue
      }
      const icons = [...row.cells[0].matchAll(/(?:\{\{\s*icon(?:new|nolink)?\s*\||\[\[File:)([^|}\]\n]+)/gi)]
        .map(([, icon]) => giftTitleKey(icon.trim().replace(/^\d+|\.[^.]+$/g, '')))
      let groupId = groupData.labels.get(base)
      if (base === 'minerals' && icons.includes('any ore')) groupId = 'any-ore'
      if (base === 'oil (made from coconut/canola)') groupId = 'coconut-or-canola-oil'
      if (base === 'a creamy spread.' && ['mayonnaise', 'duck mayonnaise', 'quail mayonnaise'].every((icon) => icons.includes(icon))) groupId = 'any-mayonnaise'

      if (groupId) {
        if (npcId === 'jack' && label === 'kimchi' && /black truffle oil/i.test(row.cells[2])) {
          const candidates = [...groupData.groups.get(groupId).members.keys(), itemFor('Black truffle oil')].filter(Boolean)
          report.ambiguousRows.push({ ...fact, candidates })
        } else {
          groupRows.push({ ...fact, groupId, exclusions: exclusions.replace(/\)$/, '') })
        }
        continue
      }
      const id = itemFor(label)
      if (!id) {
        report.unlinkedRows.push(fact)
        continue
      }
      const iconItems = unique(icons.map(itemFor).filter(Boolean))
      if ((label === 'beer' && icons.includes('aged beer')) || (iconItems.length && !iconItems.includes(id))) {
        const candidates = unique([id, ...iconItems])
        report.ambiguousRows.push({ ...fact, candidates, icons })
        continue
      }
      append(own, pairKey(npcId, id), fact)
    }
  }

  const exclusionAliases = { beets: 'beet', 'tea leafs': 'tea leaf', amaranths: 'amaranth' }
  for (const row of groupRows) {
    const members = row.groupId === 'coconut-or-canola-oil'
      ? new Set([itemFor('Canola oil'), itemFor('Coconut oil')].filter(Boolean))
      : groupData.groups.get(row.groupId)?.members ?? groupData.existing.get(row.groupId) ?? new Set()
    const excluded = new Set()
    if (row.exclusions === 'the ones eva likes') {
      for (const id of members.keys()) {
        if (own.get(pairKey(row.npcId, id))?.some((fact) => fact.grade === 'like')) excluded.add(id)
      }
    } else {
      for (const name of row.exclusions.split(/[,;&]|\band\b/).map((part) => part.trim()).filter(Boolean)) {
        const id = itemFor(exclusionAliases[name] ?? name)
        if (id) excluded.add(id)
        else report.unlinkedExclusions.push({ name, row })
      }
    }
    row.excludedItemIds = sorted(excluded)
    for (const id of members.keys()) {
      if (!excluded.has(id)) append(groupFacts, pairKey(row.npcId, id), row)
    }
  }
  return { own, groupFacts, groupRows, rowCount, pageNames }
}

export function ingestNpcGifts(catalog, snapshot, fandomSnapshot, baseline = catalog) {
  const { pages } = snapshot
  const { itemFor, npcFor } = catalogNames(catalog)
  const npcIds = sorted(catalog.npcs.map(({ id }) => id))
  const itemIds = sorted(catalog.items.map(({ id }) => id))
  if (unique(npcIds).length !== npcIds.length || unique(itemIds).length !== itemIds.length) {
    throw new Error('Item ou personagem duplicado na entrada da ingestão.')
  }
  const officialScope = new Set([...pages['Module:Gifted item/data'].wikitext.matchAll(/'([^']+)'/g)]
    .map(([, name]) => npcFor(name)).filter(Boolean))
  const officialSource = (title, character = false) => ({
    wiki: 'oficial', page: title, capturedAt: snapshot.capturedAt.slice(0, 10), revision: pages[title].revid, character,
  })
  const report = {
    excludedCharacterPages: {}, generalReferencesWithExclusions: [], unlinkedRows: [], unlinkedExclusions: [],
    ambiguousRows: [], conflictingPairs: [], generalDisagreements: [], itemIdentities: [], unlinkedFandomPages: [],
  }
  const official = officialItems(pages, itemFor, npcFor, officialScope, officialSource, report)
  const fandom = fandomItems(fandomSnapshot, itemFor, npcFor, official.associations, report)
  const originalGroups = catalog.ingredientGroups.filter((group) => !group.giftOnly)
  const originalGroupIds = new Set(originalGroups.map(({ id }) => id))
  const originalMembers = catalog.ingredientGroupMembers.filter(({ groupId }) => originalGroupIds.has(groupId))
  const groupData = confirmedGiftGroups({
    catalog: { ...catalog, ingredientGroupMembers: originalMembers },
    pages, categories: official.categories, inputs: official.inputs, itemFor,
  })
  const characters = characterFacts({ pages, npcFor, itemFor, groupData, officialSource, report })
  const runtimeSources = new Map(catalog.sources
    .filter(({ id }) => !/^gift-(?:oficial|fandom)-/.test(id) && id !== t52GiftSource.id)
    .map((source) => [source.id, source]))
  const sourceIdFor = (source) => {
    if (source === t52GiftSource) {
      runtimeSources.set(source.id, source)
      return source.id
    }
    const id = `gift-${source.wiki}-${source.character ? 'npc-' : ''}${slug(source.page)}`
    const host = source.wiki === 'oficial' ? 'coralisland.wiki' : 'coralisland.fandom.com'
    const url = `https://${host}/wiki/${encodeURIComponent(source.page.replaceAll(' ', '_'))}`
    const previous = runtimeSources.get(id)
    if (previous && previous.url !== url) throw new Error(`Colisão de fonte de presente: ${id}.`)
    runtimeSources.set(id, {
      id, name: source.page, kind: 'wiki', url, capturedAt: source.capturedAt,
      ...(source.revision == null ? {} : { revision: source.revision }),
    })
    return id
  }
  const giftPreferences = []
  const giftUniversalPreferences = []
  const pairs = []
  const itemSources = new Map()
  for (const itemId of itemIds) {
    const officialFacts = official.facts.get(itemId)
    const fandomFacts = fandom.get(itemId)
    const officialGeneral = officialFacts?.general
    const confirmedGeneral = confirmedFact(t52ConfirmedGenerals.get(itemId))
    const fandomGeneral = fandomFacts?.general ?? []
    if (officialGeneral && fandomGeneral.some(({ grade }) => grade !== officialGeneral.grade)) {
      report.generalDisagreements.push({ itemId, officialGeneral, fandomGeneral })
    }
    const scopes = new Map()
    for (const npcId of npcIds) {
      const key = pairKey(npcId, itemId)
      const inOfficialScope = npcId !== 'gort' && officialScope.has(npcId)
      const general = (inOfficialScope && (confirmedGeneral ?? officialGeneral))
        || (fandomGeneral.length === 1 ? fandomGeneral[0] : null)
      const resolved = resolveGiftPair({
        gort: npcId === 'gort', officialGeneral: inOfficialScope ? officialGeneral : null, fandomGeneral,
        confirmedOwn: confirmedFact(t52ConfirmedPairs.get(key)),
        confirmedGeneral: inOfficialScope ? confirmedGeneral : null,
        officialOwn: [...(officialFacts?.own.get(npcId) ?? []), ...(characters.own.get(key) ?? [])],
        officialGroups: characters.groupFacts.get(key),
        fandomOwn: fandomFacts?.own.get(npcId),
      })
      pairs.push({ npcId, itemId, ...resolved })
      if (resolved.reason) report.conflictingPairs.push({ npcId, itemId, ...resolved })
      const defaultSourceId = general ? sourceIdFor(general.source) : null
      if (general) append(scopes, `${general.grade}:${defaultSourceId}`, npcId)
      if (resolved.grade) {
        const sourceId = sourceIdFor(resolved.source)
        if (!itemSources.has(itemId) || resolved.source.wiki === 'oficial') itemSources.set(itemId, sourceId)
        if (resolved.kind !== 'general' || resolved.grade !== general?.grade || sourceId !== defaultSourceId) {
          giftPreferences.push({ npcId, itemId, grade: resolved.grade, kind: resolved.kind, sourceId })
        }
      } else if (resolved.reason) {
        giftPreferences.push({ npcId, itemId, reason: resolved.reason })
      }
    }
    for (const [key, scope] of scopes) {
      const [grade, sourceId] = key.split(':')
      const included = new Set(scope)
      const excluded = npcIds.filter((id) => !included.has(id))
      const selector = excluded.length === 0 ? {} : scope.length <= excluded.length ? { npcIds: scope } : { excludedNpcIds: excluded }
      giftUniversalPreferences.push({ itemId, grade, sourceId, ...selector })
    }
  }

  const byPair = new Map(pairs.map((row) => [pairKey(row.npcId, row.itemId), row]))
  const oldPairs = new Map(baseline.giftPreferences.map((row) => [pairKey(row.npcId, row.itemId), row]))
  const deltas = { mantidos: [], fonteOuNaturezaMudou: [], mudados: [], removidos: [], novos: [] }
  const isVisible = (row) => Boolean(row?.grade && row.grade !== 'neutral')
  if (!baseline.giftUniversalPreferences) {
    for (const [key, after] of byPair) {
      const before = oldPairs.get(key)
      if (!before && !isVisible(after)) continue
      const category = !before ? 'novos' : !isVisible(after) ? 'removidos' : before.grade !== after.grade ? 'mudados'
        : after.source.wiki !== 'oficial' || after.source.character || after.kind !== 'own' ? 'fonteOuNaturezaMudou' : 'mantidos'
      deltas[category].push({ before, after })
    }
  }
  const visible = pairs.filter(isVisible)
  const byNpc = new Map()
  for (const pair of pairs) append(byNpc, pair.npcId, pair)
  const byGrade = (rows) => tally(rows.map(({ grade }) => grade ?? 'sem informação'))
  const byStep = (rows) => Object.fromEntries(['a', 'jogo', 'b', 'c', 'd', 'e', 'f']
    .map((step) => [step, byGrade(rows.filter((row) => row.step === step))]))
  const officialGenerals = [...official.facts.values()].flatMap(({ general }) => general ? [general.grade] : [])
  const previousGiftItems = new Set(baseline.giftPreferences.map(({ itemId }) => itemId))
  const summary = {
    items: itemIds.length, npcs: npcIds.length, pairs: pairs.length,
    characterRows: characters.rowCount, characterPages: characters.pageNames.length,
    officialItemPages: official.facts.size, fandomItemPages: fandom.size,
    officialGenerals: tally(officialGenerals),
    officialVisibleGeneralsWithoutPreviousGift: baseline.giftUniversalPreferences ? null : [...official.facts]
      .filter(([id, { general }]) => isVisible(general) && !previousGiftItems.has(id)).length,
    grades: byGrade(pairs), steps: byStep(pairs), visible: visible.length, kinds: tally(visible.map(({ kind }) => kind)),
    groups: Object.fromEntries([...groupData.groups].map(([id, group]) => [id, group.members.size])),
    groupRows: characters.groupRows.length, generalRecords: giftUniversalPreferences.length, pairRecords: giftPreferences.length,
    deltas: Object.fromEntries(Object.entries(deltas).map(([key, rows]) => [key, rows.length])),
    conference: Object.fromEntries(Object.entries(report).filter(([, rows]) => Array.isArray(rows)).map(([key, rows]) => [key, rows.length])),
  }
  const existingSourceIds = new Set(catalog.sources.map(({ id }) => id))
  const output = {
    ...catalog,
    manifest: {
      ...catalog.manifest,
      generatedAt: snapshot.capturedAt.slice(0, 10),
    },
    giftPreferences,
    giftUniversalPreferences,
    ingredientGroups: [...originalGroups, ...[...groupData.groups.keys()].map((id) => ({ id, giftOnly: true }))],
    ingredientGroupMembers: [...originalMembers, ...[...groupData.groups].flatMap(([groupId, { members }]) =>
      sorted(members.keys()).map((itemId) => ({ groupId, itemId })))],
    sources: [
      ...catalog.sources.flatMap(({ id }) => runtimeSources.has(id) ? [runtimeSources.get(id)] : []),
      ...[...runtimeSources.values()].filter(({ id }) => !existingSourceIds.has(id)),
    ],
    fieldTraces: [
      ...catalog.fieldTraces.filter((trace) => trace.fieldName !== 'giftPreference'),
      ...[...itemSources].map(([entityId, sourceId]) => ({ entityKind: 'item', entityId, fieldName: 'giftPreference', sourceId })),
    ],
  }
  const compact = JSON.stringify(output)
  summary.bytes = { compact: Buffer.byteLength(compact), pretty: Buffer.byteLength(`${JSON.stringify(output, null, 2)}\n`), gzip: gzipSync(compact).length }
  return {
    output, summary, deltas, report, pairs,
    itemEvidence: {
      officialPages: official.associations,
      officialGiftItems: new Set(official.facts.keys()),
      fandomGiftItems: new Set(fandom.keys()),
    },
    byCharacter: Object.fromEntries([...byNpc].map(([id, rows]) => [id, {
      grades: byGrade(rows), steps: byStep(rows), visible: tally(rows.filter(isVisible).map(({ kind }) => kind)),
    }])),
    groups: {
      members: Object.fromEntries([...groupData.groups].map(([id, group]) => [id, { ...group, members: Object.fromEntries(group.members) }])),
      lines: characters.groupRows,
    },
  }
}

function run() {
  const root = join(dirname(fileURLToPath(import.meta.url)), '..')
  const { values } = parseArgs({ options: {
    capture: { type: 'string', default: join(root, '.ingest') },
    report: { type: 'string', default: join(root, '.ingest', 't52-report') },
    catalog: { type: 'string', default: join(root, 'catalog', 'catalog.json') },
    baseline: { type: 'string' },
  } })
  const read = (file) => JSON.parse(readFileSync(file, 'utf8').replace(/^\uFEFF/, ''))
  const write = (file, data) => writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`)
  const catalog = read(values.catalog)
  const baseline = values.baseline ? read(values.baseline) : catalog
  const result = ingestNpcGifts(catalog, read(join(values.capture, 'wiki-pages.json')),
    read(join(values.capture, 'fandom-gift-categories.json')), baseline)
  mkdirSync(values.report, { recursive: true })
  for (const [name, data] of Object.entries({
    resumo: result.summary, 'por-personagem': result.byCharacter, conferencia: result.report,
    'grupos-e-membros': result.groups, deltas: result.deltas, pares: result.pairs,
  })) write(join(values.report, `${name}.json`), data)
  write(values.catalog, result.output)
  console.log(JSON.stringify(result.summary, null, 2))
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) run()
