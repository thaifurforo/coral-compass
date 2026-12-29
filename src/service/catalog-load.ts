import { EXPECTED_CATALOG_VERSION } from '../config/app.ts'
import type {
  ArtisanUse,
  CatalogGiftGrade,
  CatalogDocument,
  CatalogItem,
  CatalogLoadError,
  CatalogLoadErrorCode,
  CatalogMachine,
  CatalogMastery,
  CatalogNpc,
  CatalogReader,
  CatalogRecipe,
  CatalogUtensil,
  CropKind,
  GameIcon,
  GiftPreference,
  GiftUniversalPreference,
  IngredientGroup,
  IngredientGroupMember,
  ItemType,
  ItemTypeMember,
  ItemPrice,
  WikiFieldDivergence,
  OfferingRequirement,
  PlantingFact,
  RecipeIngredient,
  RecipeKind,
  TempleOffering,
  UnlockKind,
} from '../types/catalog.ts'

export type CatalogLoadResult =
  | { ok: true; catalog: CatalogDocument }
  | { ok: false; error: CatalogLoadError }

const failure = (message: string, code: CatalogLoadErrorCode = 'invalid'): CatalogLoadResult => ({
  ok: false,
  error: { code, message, items: [] },
})

const CROP_KINDS: CropKind[] = ['land', 'fruit-plant', 'fruit-tree', 'ocean']
const RECIPE_KINDS: RecipeKind[] = ['cooking', 'crafting', 'processing']
const GIFT_GRADES = new Set<unknown>(['love', 'like', 'neutral', 'dislike', 'hate'])
const UNLOCK_KINDS: UnlockKind[] = [
  'mastery',
  'initially',
  'lab',
  'oracle',
  'quest',
  'harvest',
  'mine',
  'ocean-farm',
  'other',
]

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

function asNullableString(value: unknown): string | null | undefined {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value === 'string' && value.trim() !== '') {
    return value
  }
  return undefined
}

function asPositiveInteger(value: unknown): number | null {
  return typeof value === 'number' && Number.isInteger(value) && value > 0 ? value : null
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
      (typeof entry.sellable !== 'boolean' && entry.sellable !== null) ||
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

function readMachines(value: unknown): CatalogMachine[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const machines: CatalogMachine[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    if (!id || !termId) {
      return null
    }
    machines.push({ id, termId })
  }
  return machines
}

function readMasteries(value: unknown): CatalogMastery[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const masteries: CatalogMastery[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    if (!id || !termId) {
      return null
    }
    masteries.push({ id, termId })
  }
  return masteries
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

function readRecipes(value: unknown): CatalogRecipe[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const recipes: CatalogRecipe[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    const kind = asString(entry.kind)
    const outputItemId = asString(entry.outputItemId)
    const outputQuantity = asPositiveInteger(entry.outputQuantity)
    const utensilId = asNullableString(entry.utensilId)
    const machineId = asNullableString(entry.machineId)
    const processingTime = asNullableString(entry.processingTime)
    const processingTimeStatus = asNullableString(entry.processingTimeStatus)
    const outputGroupId = asNullableString(entry.outputGroupId)
    const unlockKind = asNullableString(entry.unlockKind)
    const unlockMasteryId = asNullableString(entry.unlockMasteryId)
    const unlockLevel = asNullableNumber(entry.unlockLevel)
    const unlockText = asNullableString(entry.unlockText)
    const unlockTermId = asNullableString(entry.unlockTermId)
    if (
      !id ||
      !termId ||
      !kind ||
      !RECIPE_KINDS.includes(kind as RecipeKind) ||
      !outputItemId ||
      !outputQuantity ||
      utensilId === undefined ||
      unlockTermId === undefined
    ) {
      return null
    }
    if (kind === 'cooking' && !utensilId) {
      return null
    }
    if (kind === 'crafting' && utensilId) {
      return null
    }
    if (kind === 'processing' && (!machineId || utensilId)) {
      return null
    }
    if (kind === 'crafting') {
      if (!unlockKind || !UNLOCK_KINDS.includes(unlockKind as UnlockKind)) {
        return null
      }
      if (unlockKind === 'mastery' && (!unlockMasteryId || unlockLevel === null || unlockLevel === undefined)) {
        return null
      }
    }
    recipes.push({
      id,
      termId,
      kind,
      utensilId,
      machineId: machineId ?? null,
      processingTime: processingTime ?? null,
      processingTimeStatus: processingTimeStatus ?? (processingTime ? 'informed' : 'missing'),
      outputItemId,
      outputQuantity,
      outputGroupId: outputGroupId ?? null,
      unlockKind: unlockKind ?? null,
      unlockMasteryId: unlockMasteryId ?? null,
      unlockLevel: unlockLevel ?? null,
      unlockText: unlockText ?? null,
      ...(unlockTermId ? { unlockTermId } : {}),
    })
  }
  return recipes
}

function readRecipeIngredients(value: unknown): RecipeIngredient[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const ingredients: RecipeIngredient[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const recipeId = asString(entry.recipeId)
    const position = asPositiveInteger(entry.position)
    const quantity = asPositiveInteger(entry.quantity)
    const itemId = asNullableString(entry.itemId)
    const groupId = asNullableString(entry.groupId)
    const alternativeKey = asNullableString(entry.alternativeKey)
    if (
      !recipeId ||
      !position ||
      !quantity ||
      itemId === undefined ||
      groupId === undefined ||
      alternativeKey === undefined
    ) {
      return null
    }
    if ((itemId && groupId) || (!itemId && !groupId)) {
      return null
    }
    ingredients.push({
      recipeId,
      position,
      quantity,
      itemId,
      groupId,
      alternativeKey,
    })
  }
  return ingredients
}

function readIngredientGroups(value: unknown): IngredientGroup[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const groups: IngredientGroup[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    if (!id || (entry.termId !== undefined && !termId)) {
      return null
    }
    if (entry.giftOnly === true) {
      groups.push({ id, giftOnly: true, ...(termId ? { termId } : {}) })
    } else if (entry.giftOnly === undefined && termId) {
      groups.push({ id, termId })
    } else {
      return null
    }
  }
  return groups
}

function readItemTypes(value: unknown): ItemType[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const itemTypes: ItemType[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    if (!id || !termId) {
      return null
    }
    itemTypes.push({ id, termId })
  }
  return itemTypes
}

function readItemTypeMembers(value: unknown): ItemTypeMember[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const members: ItemTypeMember[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const itemId = asString(entry.itemId)
    const typeId = asString(entry.typeId)
    if (!itemId || !typeId) {
      return null
    }
    members.push({ itemId, typeId })
  }
  return members
}

function readNpcs(value: unknown): CatalogNpc[] | null {
  if (value === undefined) {
    return []
  }
  if (!Array.isArray(value)) {
    return null
  }

  const npcs: CatalogNpc[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    if (!id || !termId) {
      return null
    }
    npcs.push({ id, termId })
  }
  return npcs
}

function hasOnlyKeys(entry: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(entry).every((key) => keys.includes(key))
}

function readGiftPreferences(value: unknown, legacy: boolean): GiftPreference[] | null {
  if (value === undefined) {
    return []
  }
  if (!Array.isArray(value)) {
    return null
  }

  const preferences: GiftPreference[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const npcId = asString(entry.npcId)
    const itemId = asString(entry.itemId)
    const grade = entry.grade
    const sourceId = asString(entry.sourceId)
    const kind = entry.kind === 'own' || entry.kind === 'general' ? entry.kind : undefined
    if (!npcId || !itemId) {
      return null
    }
    if (!Object.hasOwn(entry, 'grade')) {
      const reason = asString(entry.reason)
      if (!reason || !hasOnlyKeys(entry, ['npcId', 'itemId', 'reason'])) return null
      preferences.push({ npcId, itemId, grade: null, reason })
    } else {
      if (!sourceId || !GIFT_GRADES.has(grade) || !hasOnlyKeys(entry, ['npcId', 'itemId', 'sourceId', 'kind', 'grade'])
        || (!kind && !(legacy && !Object.hasOwn(entry, 'kind')))) return null
      preferences.push({ npcId, itemId, grade: grade as CatalogGiftGrade, sourceId, ...(kind ? { kind } : {}) })
    }
  }
  return preferences
}

function isNpcIdList(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every((id) => asString(id) !== null)
    && new Set(value).size === value.length
}

function readGiftUniversalPreferences(value: unknown): GiftUniversalPreference[] | null {
  if (value === undefined) return []
  if (!Array.isArray(value)) return null
  const preferences: GiftUniversalPreference[] = []
  for (const entry of value) {
    if (!isRecord(entry) || !hasOnlyKeys(entry, ['itemId', 'grade', 'sourceId', 'npcIds', 'excludedNpcIds'])) return null
    const itemId = asString(entry.itemId)
    const sourceId = asString(entry.sourceId)
    if (!itemId || !sourceId || !GIFT_GRADES.has(entry.grade)) return null
    const common = { itemId, sourceId, grade: entry.grade as CatalogGiftGrade }
    if (Object.hasOwn(entry, 'npcIds')) {
      if (Object.hasOwn(entry, 'excludedNpcIds') || !isNpcIdList(entry.npcIds)) return null
      preferences.push({ ...common, npcIds: entry.npcIds })
    } else if (Object.hasOwn(entry, 'excludedNpcIds')) {
      if (!isNpcIdList(entry.excludedNpcIds)) return null
      preferences.push({ ...common, excludedNpcIds: entry.excludedNpcIds })
    } else {
      preferences.push(common)
    }
  }
  return preferences
}

function readIngredientGroupMembers(value: unknown): IngredientGroupMember[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const members: IngredientGroupMember[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const groupId = asString(entry.groupId)
    const itemId = asString(entry.itemId)
    if (!groupId || !itemId) {
      return null
    }
    members.push({ groupId, itemId })
  }
  return members
}

function readArtisanUses(value: unknown): ArtisanUse[] | null {
  if (value === undefined) {
    return []
  }
  if (!Array.isArray(value)) {
    return null
  }

  const uses: ArtisanUse[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const itemId = asString(entry.itemId)
    const machineTermId = asString(entry.machineTermId)
    const productItemId = asString(entry.productItemId)
    const sourceId = asString(entry.sourceId)
    if (!itemId || !machineTermId || !productItemId || !sourceId) {
      return null
    }
    uses.push({ itemId, machineTermId, productItemId, sourceId })
  }
  return uses
}

function readTempleOfferings(value: unknown): TempleOffering[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const offerings: TempleOffering[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const id = asString(entry.id)
    const termId = asString(entry.termId)
    const altarTermId = asString(entry.altarTermId)
    if (!id || !termId || !altarTermId) {
      return null
    }
    offerings.push({ id, termId, altarTermId })
  }
  return offerings
}

function readOfferingRequirements(value: unknown): OfferingRequirement[] | null {
  if (!Array.isArray(value)) {
    return null
  }

  const requirements: OfferingRequirement[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const offeringId = asString(entry.offeringId)
    const itemId = asString(entry.itemId)
    const quantity = asPositiveInteger(entry.quantity)
    const requiredQuality = asNullableString(entry.requiredQuality)
    if (!offeringId || !itemId || !quantity || requiredQuality === undefined) {
      return null
    }
    requirements.push({ offeringId, itemId, quantity, requiredQuality })
  }
  return requirements
}

function readWikiDivergences(
  value: unknown,
  itemIds: Set<string>,
  sourceIds: Set<string>,
): WikiFieldDivergence[] | null | undefined {
  if (value === undefined || value === null) {
    return undefined
  }
  if (!Array.isArray(value)) {
    return null
  }

  const divergences: WikiFieldDivergence[] = []
  for (const entry of value) {
    if (!isRecord(entry)) {
      return null
    }
    const itemId = asString(entry.itemId)
    const fieldName = asString(entry.fieldName)
    const preferredSourceId = asString(entry.preferredSourceId)
    const conferenceSourceId = asString(entry.conferenceSourceId)
    if (
      !itemId ||
      fieldName !== 'itemType' ||
      !preferredSourceId ||
      !conferenceSourceId ||
      !itemIds.has(itemId) ||
      !sourceIds.has(preferredSourceId) ||
      !sourceIds.has(conferenceSourceId)
    ) {
      return null
    }
    if (!Array.isArray(entry.preferredValues) || entry.preferredValues.some((value) => typeof value !== 'string')) {
      return null
    }
    if (!Array.isArray(entry.conferenceValues) || entry.conferenceValues.some((value) => typeof value !== 'string')) {
      return null
    }
    if (entry.preferredValues.length === 0) {
      return null
    }
    const officialSnapshot =
      entry.officialSnapshot === undefined || entry.officialSnapshot === null
        ? null
        : asString(entry.officialSnapshot)

    divergences.push({
      itemId,
      fieldName,
      preferredValues: entry.preferredValues as string[],
      conferenceValues: entry.conferenceValues as string[],
      preferredSourceId,
      conferenceSourceId,
      officialSnapshot: officialSnapshot ?? undefined,
    })
  }
  return divergences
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

export async function loadCatalog(reader: CatalogReader, expectedVersion = EXPECTED_CATALOG_VERSION): Promise<CatalogLoadResult> {
  let raw: string
  try {
    raw = await reader.readCatalogText()
  } catch {
    return failure('Não foi possível carregar o catálogo. Os itens não foram inventados.', 'unreadable')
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

  if (catalogVersion !== expectedVersion) {
    return failure('A versão do catálogo não é a esperada. Os itens não foram inventados.', 'version-mismatch')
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
  const machines = readMachines(parsed.machines)
  const masteries = readMasteries(parsed.masteries)
  const itemPrices = readItemPrices(parsed.itemPrices)
  const plantingFacts = readPlantingFacts(parsed.plantingFacts)
  const recipes = readRecipes(parsed.recipes)
  const recipeIngredients = readRecipeIngredients(parsed.recipeIngredients)
  const ingredientGroups = readIngredientGroups(parsed.ingredientGroups)
  const ingredientGroupMembers = readIngredientGroupMembers(parsed.ingredientGroupMembers)
  const itemTypes = readItemTypes(parsed.itemTypes)
  const itemTypeMembers = readItemTypeMembers(parsed.itemTypeMembers)
  const npcs = readNpcs(parsed.npcs)
  const giftPreferences = readGiftPreferences(parsed.giftPreferences, expectedVersion === 'mvp-0.8.8')
  const giftUniversalPreferences = readGiftUniversalPreferences(parsed.giftUniversalPreferences)
  const artisanUses = readArtisanUses(parsed.artisanUses)
  const templeOfferings = readTempleOfferings(parsed.templeOfferings)
  const offeringRequirements = readOfferingRequirements(parsed.offeringRequirements)
  if (
    !items ||
    !utensils ||
    !machines ||
    !masteries ||
    !itemPrices ||
    !plantingFacts ||
    !recipes ||
    !recipeIngredients ||
    !ingredientGroups ||
    !ingredientGroupMembers ||
    !itemTypes ||
    !itemTypeMembers ||
    !npcs ||
    !giftPreferences ||
    !giftUniversalPreferences ||
    !artisanUses ||
    !templeOfferings ||
    !offeringRequirements
  ) {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
  }

  for (const icon of icons) {
    if (icon.iconStatus !== 'informed') {
      continue
    }
    if (!icon.assetPath) {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
  }

  const terms = parsed.terms as CatalogDocument['terms']
  const termsById = new Map(terms.map((term) => [term.id, term]))
  const itemIds = new Set(items.map((item) => item.id))
  const typeIds = new Set(itemTypes.map((type) => type.id))
  const npcIds = new Set(npcs.map((npc) => npc.id))
  const sourceIds = new Set((parsed.sources as Array<{ id: string }>).map((source) => source.id))
  const groupIds = new Set(ingredientGroups.map(({ id }) => id))
  const groupMembers = new Set<string>()
  for (const { groupId, itemId } of ingredientGroupMembers) {
    const key = `${groupId}:${itemId}`
    if (groupMembers.has(key) || !groupIds.has(groupId) || !itemIds.has(itemId)) {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
    groupMembers.add(key)
  }
  const wikiDivergences = readWikiDivergences(parsed.wikiDivergences, itemIds, sourceIds)
  if (wikiDivergences === null) {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
  }

  for (const itemType of itemTypes) {
    const term = termsById.get(itemType.termId)
    if (!term || term.kind !== 'item-type') {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
  }

  for (const member of itemTypeMembers) {
    if (!itemIds.has(member.itemId) || !typeIds.has(member.typeId)) {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
  }

  for (const recipe of recipes) {
    if (recipe.unlockTermId && termsById.get(recipe.unlockTermId)?.kind !== 'unlock') {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
  }

  for (const npc of npcs) {
    const term = termsById.get(npc.termId)
    if (!term || term.kind !== 'npc') {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
  }

  const giftPairs = new Set<string>()
  for (const preference of giftPreferences) {
    if (!npcIds.has(preference.npcId) || !itemIds.has(preference.itemId)
      || (preference.grade !== null && !sourceIds.has(preference.sourceId))) {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
    const pairKey = `${preference.npcId}:${preference.itemId}`
    if (giftPairs.has(pairKey)) {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
    giftPairs.add(pairKey)
  }

  const generalPairs = new Set<string>()
  for (const general of giftUniversalPreferences) {
    const excluded = new Set(general.excludedNpcIds)
    const scope = general.npcIds ?? [...npcIds].filter((id) => !excluded.has(id))
    if (!itemIds.has(general.itemId) || !sourceIds.has(general.sourceId) || !scope.length
      || [...scope, ...excluded].some((id) => !npcIds.has(id))) {
      return failure('O catálogo está inválido. Os itens não foram inventados.')
    }
    for (const npcId of scope) {
      const key = `${npcId}:${general.itemId}`
      if (generalPairs.has(key)) return failure('O catálogo está inválido. Os itens não foram inventados.')
      generalPairs.add(key)
    }
  }
  const giftOnlyIds = new Set(ingredientGroups.filter((group) => group.giftOnly).map(({ id }) => id))
  if (recipeIngredients.some(({ groupId }) => groupId !== null && giftOnlyIds.has(groupId))
    || recipes.some(({ outputItemId }) => giftOnlyIds.has(outputItemId))) {
    return failure('O catálogo está inválido. Os itens não foram inventados.')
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
      terms,
      wikiDivergences,
      items,
      utensils,
      machines,
      masteries,
      icons,
      itemPrices,
      plantingFacts,
      recipes,
      recipeIngredients,
      ingredientGroups,
      ingredientGroupMembers,
      itemTypes,
      itemTypeMembers,
      npcs,
      giftPreferences,
      giftUniversalPreferences,
      artisanUses,
      templeOfferings,
      offeringRequirements,
    },
  }
}
