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

export type CatalogDocument = {
  manifest: CatalogManifest
  sources: KnowledgeSource[]
  terms: GameTerm[]
  icons: GameIcon[]
}

export type CatalogLoadError = {
  message: string
  items: []
}

export type CatalogReader = {
  readCatalogText: () => Promise<string>
  iconFileExists: (assetPath: string) => Promise<boolean>
}
