import type { StartedApp } from '../runtime/start-app.ts'
import type { UiLanguage } from './date-summary.ts'
import { ItemSheetScreen } from './item-sheet.tsx'
import { RecipeSheetScreen } from './recipe-sheet.tsx'
import { copy } from './copy.ts'
import { sheetBackLabel, topSheet, type SheetStack } from './sheet-stack.ts'

type SheetStackViewProps = {
  stack: SheetStack
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
  rootLabel: string
  onOpenItem: (itemId: string, controlKey: string) => void
  onOpenRecipe: (recipeId: string, controlKey: string) => void
  onBack: () => void
  onToggleGroupRow: (row: number) => void
}

export function SheetStackView({
  stack,
  language,
  started,
  onStartedChange,
  rootLabel,
  onOpenItem,
  onOpenRecipe,
  onBack,
  onToggleGroupRow,
}: SheetStackViewProps) {
  const top = topSheet(stack)
  if (!top) {
    return null
  }

  const text = copy[language]
  const backLabel = sheetBackLabel(stack, {
    recipe: text.backToRecipe,
    item: text.backToItem,
    root: rootLabel,
  })
  const key = `${stack.length}-${top.kind}-${top.id}`

  if (top.kind === 'item') {
    return (
      <ItemSheetScreen
        key={key}
        itemId={top.id}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        onBack={onBack}
        onOpenRecipe={onOpenRecipe}
        backLabel={backLabel}
      />
    )
  }

  return (
    <RecipeSheetScreen
      key={key}
      recipeId={top.id}
      language={language}
      started={started}
      onStartedChange={onStartedChange}
      onBack={onBack}
      onOpenItem={onOpenItem}
      openRow={top.openRow}
      onToggleGroupRow={onToggleGroupRow}
      backLabel={backLabel}
    />
  )
}
