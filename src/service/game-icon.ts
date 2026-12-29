import { CATALOG_PUBLIC_BASE } from '../config/app.ts'
import type { GameIcon, ResolvedGameIcon } from '../types/catalog.ts'

export function resolveGameIcon(termId: string, icons: GameIcon[]): ResolvedGameIcon {
  return displayGameIcon(icons.find((entry) => entry.termId === termId))
}

export function displayGameIcon(icon: GameIcon | undefined): ResolvedGameIcon {
  if (!icon || icon.iconStatus !== 'informed' || !icon.assetPath) {
    return { status: 'missing' }
  }

  return {
    status: 'informed',
    path: `${CATALOG_PUBLIC_BASE}/${icon.assetPath}`,
  }
}
