export type CatalogVersion = string

export type AppLanguage = 'pt-BR' | 'en'

export type CatalogManifest = {
  catalogVersion: CatalogVersion
  generatedAt: string
  notes?: string
}

export type KnowledgeSource = {
  id: string
  name: string
  kind: string
  url?: string
  capturedAt: string
  revision?: number
}

export type GameTerm = {
  id: string
  kind: string
  nameEn: string
  namePtBr?: string | null
  ptBrStatus: PtBrStatus | string
  ptBrSourceId?: string
  ptBrReference?: string
  sourceId: string
}

export type PtBrStatus =
  | 'confirmed'
  | 'unconfirmed'
  | 'game-shows-english'
  | 'editorial-approved'
  | 'preserved-name'

export type DisplayName = {
  text: string
  language: AppLanguage
  ptBrConfirmed: boolean
  ptBrResolved: boolean
}

export type GameIcon = {
  termId: string
  assetPath?: string
  iconStatus: 'informed' | 'missing'
  sourceId?: string
}

export type ResolvedGameIcon =
  | { status: 'informed'; path: string }
  | { status: 'missing' }

export type CatalogItem = {
  id: string
  termId: string
  sellable: boolean | null
  hasQuality: boolean
  museumDonatable: boolean
}

export type CatalogUtensil = {
  id: string
  termId: string
}

export type CatalogMachine = {
  id: string
  termId: string
}

export type CatalogMastery = {
  id: string
  termId: string
}

export type ItemPrice = {
  itemId: string
  quality: string
  amount: number | null
  amountStatus: string
  sourceId?: string
}

export type CropKind = 'land' | 'fruit-plant' | 'fruit-tree' | 'ocean'

export type PlantingFact = {
  itemId: string
  cropKind: CropKind | string
  growthDays: number | null
  growthDaysStatus: string
  regrows: boolean | null
  regrowIntervalDays: number | null
  seasons: string | null
  townRankRequired: string | null
  sourceId: string
}

export type RecipeKind = 'cooking' | 'crafting' | 'processing'

export type UnlockKind =
  | 'mastery'
  | 'initially'
  | 'lab'
  | 'oracle'
  | 'quest'
  | 'harvest'
  | 'mine'
  | 'ocean-farm'
  | 'other'

export type CatalogRecipe = {
  id: string
  termId: string
  kind: RecipeKind | string
  utensilId: string | null
  machineId?: string | null
  processingTime?: string | null
  processingTimeStatus?: string | null
  outputItemId: string
  outputQuantity: number
  outputGroupId?: string | null
  unlockKind?: UnlockKind | string | null
  unlockMasteryId?: string | null
  unlockLevel?: number | null
  unlockText?: string | null
  unlockTermId?: string
}

export type RecipeIngredient = {
  recipeId: string
  position: number
  quantity: number
  itemId: string | null
  groupId: string | null
  alternativeKey: string | null
}

export type IngredientGroup = { id: string } & (
  | { termId: string; giftOnly?: never }
  | { termId?: string; giftOnly: true }
)

export type IngredientGroupMember = {
  groupId: string
  itemId: string
}

export type ItemType = {
  id: string
  termId: string
}

export type ItemTypeMember = {
  itemId: string
  typeId: string
}

export type GiftPreferenceGrade = 'love' | 'like' | 'dislike' | 'hate'
export type CatalogGiftGrade = GiftPreferenceGrade | 'neutral'
export type GiftPreferenceKind = 'own' | 'general'

export const GIFT_PREFERENCE_GRADES: GiftPreferenceGrade[] = ['love', 'like', 'dislike', 'hate']

export type GiftStockAppearance = 'in-stock' | 'out-of-stock'

export type ItemGiftPreference = {
  npcId: string
  npcName: DisplayName
  grade: GiftPreferenceGrade
  gradeName: DisplayName
}

export type ItemGiftUniversal = {
  grade: GiftPreferenceGrade
  gradeName: DisplayName
  exceptionNames: string[]
  message: string
}

export type GiftSaveReadingNotice = {
  message: string
  language: AppLanguage
}

export type NpcGiftListItem = {
  itemId: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  quantity: number
  stockAppearance: GiftStockAppearance
}

export type NpcGiftGroup = {
  grade: GiftPreferenceGrade
  gradeName: DisplayName
  items: NpcGiftListItem[]
  universalItems: NpcGiftListItem[]
}

export type NpcListEntry = {
  id: string
  displayName: DisplayName
}

export type CatalogNpc = {
  id: string
  termId: string
}

export type GiftPreference = {
  npcId: string
  itemId: string
} & (
  | { grade: CatalogGiftGrade; sourceId: string; kind?: GiftPreferenceKind }
  | { grade: null; reason: string; sourceId?: never; kind?: never }
)

export type GiftUniversalPreference = {
  itemId: string
  grade: CatalogGiftGrade
  sourceId: string
} & (
  | { npcIds: string[]; excludedNpcIds?: never }
  | { npcIds?: never; excludedNpcIds?: string[] }
)

export type CatalogItemType = ItemType
export type CatalogItemTypeMember = ItemTypeMember

export type CatalogRecipeIngredient = RecipeIngredient
export type CatalogIngredientGroup = IngredientGroup
export type CatalogIngredientGroupMember = IngredientGroupMember

export type ArtisanUse = {
  itemId: string
  machineTermId: string
  productItemId: string
  sourceId: string
}

export type TempleOffering = {
  id: string
  termId: string
  altarTermId: string
}

export type OfferingRequirement = {
  offeringId: string
  itemId: string
  quantity: number
  requiredQuality: string | null
}

export type WikiFieldDivergence = {
  itemId: string
  fieldName: string
  preferredValues: string[]
  conferenceValues: string[]
  preferredSourceId: string
  conferenceSourceId: string
  officialSnapshot?: string | null
}

export type CatalogDocument = {
  manifest: CatalogManifest
  sources: KnowledgeSource[]
  terms: GameTerm[]
  wikiDivergences?: WikiFieldDivergence[]
  items: CatalogItem[]
  utensils: CatalogUtensil[]
  machines: CatalogMachine[]
  masteries: CatalogMastery[]
  icons: GameIcon[]
  itemPrices: ItemPrice[]
  plantingFacts: PlantingFact[]
  recipes: CatalogRecipe[]
  recipeIngredients: RecipeIngredient[]
  ingredientGroups: IngredientGroup[]
  ingredientGroupMembers: IngredientGroupMember[]
  itemTypes: ItemType[]
  itemTypeMembers: ItemTypeMember[]
  npcs?: CatalogNpc[]
  giftPreferences?: GiftPreference[]
  giftUniversalPreferences?: GiftUniversalPreference[]
  artisanUses: ArtisanUse[]
  templeOfferings: TempleOffering[]
  offeringRequirements: OfferingRequirement[]
}

export type QualityId = 'basic' | 'bronze' | 'silver' | 'gold' | 'osmium'

export type PriceAmountStatus = 'informed' | 'calculated' | 'missing' | 'not-sellable'

export type ItemPriceRow = {
  quality: QualityId | 'single'
  qualityName: DisplayName | null
  amount: number | null
  amountStatus: PriceAmountStatus
}

export type ItemUseVia = 'name' | 'group'

export type ItemUseRelation = {
  via: ItemUseVia
  groupId: string | null
  groupName: DisplayName | null
  groupIcon: ResolvedGameIcon | null
}

export type ItemEquipment = {
  kind: 'utensil' | 'machine'
  id: string
  displayName: DisplayName
  icon: ResolvedGameIcon
}

export type ItemProductionEquipment = Omit<ItemEquipment, 'id'>

export type ItemRecipeUse = {
  recipeId: string
  recipeIds: string[]
  recipeName: DisplayName
  productName: DisplayName | null
  recipeIcon: ResolvedGameIcon
  kind: RecipeKind | string
  via: ItemUseVia
  relations: ItemUseRelation[]
  groupName: DisplayName | null
  groupIcon: ResolvedGameIcon | null
  equipment: ItemEquipment[]
  utensilName: DisplayName | null
  utensilIcon: ResolvedGameIcon | null
  machineName: DisplayName | null
  machineIcon: ResolvedGameIcon | null
}

export type ItemProductionIngredient = {
  kind: 'item' | 'group' | 'alternative'
  quantity: number
  displayName: DisplayName
  icon: ResolvedGameIcon
  alternatives?: {
    id: string
    displayName: DisplayName
    icon: ResolvedGameIcon
  }[]
}

export type ItemProductionMethod = {
  recipeId: string
  ingredients: ItemProductionIngredient[]
  equipment: ItemProductionEquipment[]
}

export type ItemProducingRecipe = {
  recipeId: string
  recipeIds: string[]
  recipeName: DisplayName
  recipeIcon: ResolvedGameIcon
  kind: RecipeKind
  opensRecipe: boolean
  methods: ItemProductionMethod[]
}

export type ItemArtisanUse = {
  productItemId: string
  machineTermId: string
  productName: DisplayName
  productIcon: ResolvedGameIcon
  machineName: DisplayName
  machineIcon: ResolvedGameIcon
  recipeLinked: boolean
}

export type ItemMuseum = {
  donatable: boolean
  donated: boolean
}

export type ItemOffering = {
  offeringId: string
  offeringName: DisplayName
  altarName: DisplayName
  quantity: number
  requiredQualityName: DisplayName | null
  completed: boolean
}

export type ItemSheet = {
  id: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  sellable: boolean | null
  hasQuality: boolean
  prices: ItemPriceRow[]
  producingRecipes: ItemProducingRecipe[]
  uses: ItemRecipeUse[]
  artisanUses: ItemArtisanUse[]
  artisanInformed: boolean
  museum: ItemMuseum
  offerings: ItemOffering[]
  preference: ItemPreference | null
  quantity: number
  giftPreferences: ItemGiftPreference[]
  giftUniversal: ItemGiftUniversal | null
  giftSaveReadingNotice: GiftSaveReadingNotice | null
}

export type NpcGiftsSheet = {
  npcId: string
  npcName: DisplayName
  groups: NpcGiftGroup[]
  giftSaveReadingNotice: GiftSaveReadingNotice | null
}

export type GetNpcGiftsResult =
  | { ok: true; gifts: NpcGiftsSheet }
  | { ok: false; error: ItemLookupError }

export type RecipeIngredientView = {
  position: number
  quantity: number
  displayName: DisplayName
  icon: ResolvedGameIcon
  kind: 'item' | 'group' | 'alternative'
  itemId: string | null
  ownedQuantity: number
}

export type RecipeSheet = {
  id: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  kind: RecipeKind | string
  outputQuantity: number
  outputItemId: string
  ownedQuantity: number
  ingredients: RecipeIngredientView[]
  utensilName: DisplayName | null
  utensilIcon: ResolvedGameIcon | null
  machineName: DisplayName | null
  machineIcon: ResolvedGameIcon | null
  processingTime: string | null
  processingTimeStatus: string | null
  unlockName: DisplayName | null
}

export type ItemLookupError = {
  message: string
}

export type GetItemResult =
  | { ok: true; item: ItemSheet }
  | { ok: false; error: ItemLookupError }

export type GetRecipeResult =
  | { ok: true; recipe: RecipeSheet }
  | { ok: false; error: ItemLookupError }

export type RecipeReadiness = 'ready' | 'almost' | 'blocked'

export type RecipeSearchHit = {
  id: string
  displayName: DisplayName
  icon: ResolvedGameIcon
}

export type RecipeSearchStatus = 'idle' | 'no-result' | 'results'

export type RecipeSearchResult = {
  status: RecipeSearchStatus
  hits: RecipeSearchHit[]
}

export type ItemPreference = 'sell' | 'keep'

export type ItemSearchHit = {
  id: string
  displayName: DisplayName
  icon: ResolvedGameIcon
  quantity: number
  preference: ItemPreference | null
  museum: { donated: boolean } | null
}

export type ItemSearchStatus = 'idle' | 'no-result' | 'results'

export type ItemSearchResult = {
  status: ItemSearchStatus
  hits: ItemSearchHit[]
}

export type ItemListSort =
  | 'name-asc'
  | 'name-desc'
  | 'quantity-asc'
  | 'quantity-desc'
  | 'sell-value-asc'
  | 'sell-value-desc'

/** `all` e `no-type` são sentinela do filtro; demais valores são id de tipo publicado. */
export type ItemTypeFilterId = 'all' | 'no-type' | string

/** `all` e `no-group` são sentinela do filtro; demais valores são id de grupo publicado. */
export type IngredientGroupFilterId = 'all' | 'no-group' | string

export type ItemListControls = {
  typeFilter: ItemTypeFilterId
  groupFilter: IngredientGroupFilterId
  sort: ItemListSort
}

export type CatalogLoadErrorCode = 'unreadable' | 'invalid' | 'version-mismatch'

export type CatalogLoadError = {
  code: CatalogLoadErrorCode
  message: string
  items: []
}

export type CatalogReader = {
  readCatalogText: () => Promise<string>
}
