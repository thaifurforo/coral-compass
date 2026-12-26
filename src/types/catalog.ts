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
  ptBrStatus: string
  sourceId: string
}

export type GameIcon = {
  termId: string
  assetPath?: string
  iconStatus: 'informed' | 'missing'
  sourceId?: string
}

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
