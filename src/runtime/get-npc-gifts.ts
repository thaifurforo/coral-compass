import { getNpcGifts as getNpcGiftsFromCatalog, listGiftNpcs as listGiftNpcsFromCatalog } from '../service/gift-consult.ts'
import type { AppLanguage, GetNpcGiftsResult, NpcListEntry } from '../types/catalog.ts'
import { currentAppSession } from './app-session.ts'

export type { GetNpcGiftsResult, NpcGiftsSheet, NpcListEntry } from '../types/catalog.ts'

export function getNpcGifts(input: { npcId: string; language?: AppLanguage }): GetNpcGiftsResult {
  const session = currentAppSession()
  if (!session) {
    return { ok: false, error: { message: 'O catálogo ainda não foi carregado.' } }
  }

  const language = input.language ?? session.language
  return getNpcGiftsFromCatalog({
    catalog: session.catalog,
    npcId: input.npcId,
    language,
    personalState: session.personalState,
  })
}

export function listGiftNpcs(language?: AppLanguage): NpcListEntry[] {
  const session = currentAppSession()
  if (!session) {
    return []
  }

  return listGiftNpcsFromCatalog(session.catalog, language ?? session.language)
}