import { CATALOG_PUBLIC_BASE } from '../config/app.ts'
import type { GameIcon, ResolvedGameIcon } from '../types/catalog.ts'

export function resolveGameIcon(termId: string, icons: GameIcon[]): ResolvedGameIcon {
  const icon = icons.find((entry) => entry.termId === termId)
  if (!icon || icon.iconStatus !== 'informed' || !icon.assetPath) {
    return { status: 'missing' }
  }

  return {
    status: 'informed',
    path: `${CATALOG_PUBLIC_BASE}/${icon.assetPath}`,
  }
}
