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
}

export type GameTerm = {
  id: string
  kind: string
  nameEn: string
  namePtBr?: string | null
  ptBrStatus: PtBrStatus | string
  sourceId: string
}

export type PtBrStatus = 'confirmed' | 'unconfirmed' | 'game-shows-english'

export type DisplayName = {
  text: string
  language: AppLanguage
  ptBrConfirmed: boolean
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
  sellable: boolean
  hasQuality: boolean
  museumDonatable: boolean
}

export type CatalogUtensil = {
  id: string
  termId: string
}

export type RecipeKind = 'cooking' | 'crafting'

export type CatalogRecipe = {
  id: string
  termId: string
  kind: RecipeKind | string
  utensilId: string | null
  outputItemId: string
  outputQuantity: number
}

export type CatalogRecipeIngredient = {
  recipeId: string
  position: number
  quantity: number
  itemId: string | null
  groupId: string | null
  alternativeKey: string | null
}

export type CatalogIngredientGroup = {
  id: string
  termId: string
}

export type CatalogIngredientGroupMember = {
  groupId: string
  itemId: string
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

export type CatalogDocument = {
  manifest: CatalogManifest
  sources: KnowledgeSource[]
  terms: GameTerm[]
  items: CatalogItem[]
  utensils: CatalogUtensil[]
  icons: GameIcon[]
  itemPrices: ItemPrice[]
  plantingFacts: PlantingFact[]
  recipes: CatalogRecipe[]
  recipeIngredients: CatalogRecipeIngredient[]
  ingredientGroups: CatalogIngredientGroup[]
  ingredientGroupMembers: CatalogIngredientGroupMember[]
}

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
  preference: ItemPreference | null
  museum: { donated: boolean } | null
}

export type ItemSearchStatus = 'idle' | 'no-result' | 'results'

export type ItemSearchResult = {
  status: ItemSearchStatus
  hits: ItemSearchHit[]
}

export type CatalogLoadError = {
  message: string
  items: []
}

export type CatalogReader = {
  readCatalogText: () => Promise<string>
  iconFileExists: (assetPath: string) => Promise<boolean>
}
