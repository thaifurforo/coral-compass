import { useState } from 'react'
import { listRecipeProducts, type RecipeProductEntry } from '../runtime/recipes.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import type { RecipeKind } from '../types/catalog.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { GameName } from './GameName.tsx'
import { sheetControlKey } from './sheet-stack.ts'
import { useSheetStack } from './use-sheet-stack.ts'
import { SheetStackView } from './sheet-stack-view.tsx'

type RecipesScreenProps = {
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
}

function RecipesChromeIcon() {
  return (
    <svg className="screen-icon" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 4h8v4H8zM7 8h10v12H7z" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function EmptyIllustration() {
  return (
    <div className="empty-illustration" aria-hidden="true">
      <svg viewBox="0 0 180 72" width="180" height="72">
        <circle cx="142" cy="18" r="8" fill="#fdf4e2" />
        <path d="M78 48 88 22l10 26z" fill="#3e7976" />
        <ellipse cx="70" cy="52" rx="16" ry="8" fill="#6be0da" />
        <ellipse cx="108" cy="54" rx="14" ry="7" fill="#fb6c78" />
      </svg>
    </div>
  )
}

function RecipeIcon({
  path,
  name,
  language,
  missingText,
}: {
  path: string | null
  name: string
  language: UiLanguage
  missingText: string
}) {
  if (!path) {
    return <p className="alert icon-missing">{missingText}</p>
  }
  return (
    <img
      className="game-icon"
      src={path}
      alt={`${language === 'en' ? 'Game icon:' : 'Ícone do jogo:'} ${name}`}
    />
  )
}

function missingLabel(entry: RecipeProductEntry, language: UiLanguage): string | null {
  if (entry.missing.length === 0) {
    return null
  }
  return `${copy[language].recipesMissing} ${entry.missing.map((item) => item.displayName.text).join(', ')}`
}

function RecipeRow({
  entry,
  language,
  showMissing,
  onOpen,
}: {
  entry: RecipeProductEntry
  language: UiLanguage
  showMissing: boolean
  onOpen: (recipeId: string, controlKey: string) => void
}) {
  const text = copy[language]
  const missing = showMissing ? missingLabel(entry, language) : null
  const controlKey = sheetControlKey('recipe', entry.key)

  return (
    <li>
      <button
        className="recipe-row"
        type="button"
        data-sheet-control={controlKey}
        onClick={() => onOpen(entry.id, controlKey)}
      >
        <RecipeIcon
          path={entry.icon.status === 'informed' ? entry.icon.path : null}
          name={entry.displayName.text}
          language={language}
          missingText={text.iconMissing}
        />
        <span className="recipe-row-body">
          <GameName name={entry.displayName} language={language} />
          {entry.icon.status === 'missing' ? <span className="alert">{text.iconMissing}</span> : null}
          {missing ? <span className="recipe-missing">{missing}</span> : null}
          {missing && language === 'pt-BR' && entry.missing.some((item) => !item.displayName.ptBrResolved) ? (
            <span className="alert">{text.ptBrUnconfirmed}</span>
          ) : null}
        </span>
      </button>
    </li>
  )
}

function RecipeBlock({
  title,
  tone,
  entries,
  language,
  emptyText,
  showMissing,
  onOpen,
}: {
  title: string
  tone: 'ready' | 'almost' | 'blocked'
  entries: RecipeProductEntry[]
  language: UiLanguage
  emptyText?: string
  showMissing: boolean
  onOpen: (recipeId: string, controlKey: string) => void
}) {
  return (
    <section className={`recipe-block recipe-block-${tone}`}>
      <h2>{title}</h2>
      {entries.length === 0 && emptyText ? <p className="body-text">{emptyText}</p> : null}
      {entries.length > 0 ? (
        <ul className="recipe-list">
          {entries.map((entry) => (
            <RecipeRow
              key={entry.key}
              entry={entry}
              language={language}
              showMissing={showMissing}
              onOpen={onOpen}
            />
          ))}
        </ul>
      ) : null}
    </section>
  )
}

type RecipeKindFilter = 'all' | RecipeKind

export function RecipesScreen({ language, started, onStartedChange }: RecipesScreenProps) {
  const text = copy[language]
  const [query, setQuery] = useState('')
  const [kindFilter, setKindFilter] = useState<RecipeKindFilter>('all')
  const sheets = useSheetStack()

  if (sheets.top) {
    return (
      <SheetStackView
        stack={sheets.stack}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        rootLabel={text.recipesBack}
        onOpenItem={sheets.openItem}
        onOpenRecipe={sheets.openRecipe}
        onBack={sheets.back}
        onToggleGroupRow={sheets.toggleGroupRow}
      />
    )
  }

  const kind = kindFilter === 'all' ? undefined : kindFilter
  const { ready, almost, blocked, searchStatus } = listRecipeProducts({ query, language, kind })
  const kindActive = kindFilter !== 'all'
  const hasResults = ready.length > 0 || almost.length > 0 || blocked.length > 0
  const noResult = searchStatus === 'no-result' || (kindActive && !hasResults)

  return (
    <section>
      <div className="screen-heading">
        <RecipesChromeIcon />
        <div>
          <h1>{text.recipesTitle}</h1>
          <p className="hint">{text.recipesHint}</p>
          <p className="support">{text.recipesIconHint}</p>
        </div>
      </div>
      <div className="field search-field">
        <label htmlFor="recipe-name">{text.recipeName}</label>
        <input
          id="recipe-name"
          type="text"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div className="field">
        <label htmlFor="recipe-type">{text.recipesTypeFilter}</label>
        <select
          id="recipe-type"
          value={kindFilter}
          aria-describedby="recipe-type-hint"
          onChange={(event) => setKindFilter(event.target.value as RecipeKindFilter)}
        >
          <option value="all">{text.recipesTypeAll}</option>
          <option value="cooking">{text.recipeCooking}</option>
          <option value="crafting">{text.recipeCrafting}</option>
          <option value="processing">{text.recipeProcessing}</option>
        </select>
        <p className="support" id="recipe-type-hint">{text.recipesTypeHint}</p>
      </div>
      {noResult ? (
        <div className="empty-state">
          <EmptyIllustration />
          <p className="body-text">
            {kindActive ? text.recipesTypeNoResult : text.recipesNoResult}
          </p>
        </div>
      ) : (
        <>
          <RecipeBlock
            title={text.recipesReady}
            tone="ready"
            entries={ready}
            language={language}
            emptyText={text.recipesNoneReady}
            showMissing={false}
            onOpen={sheets.openRecipe}
          />
          <RecipeBlock
            title={text.recipesAlmost}
            tone="almost"
            entries={almost}
            language={language}
            showMissing
            onOpen={sheets.openRecipe}
          />
          <RecipeBlock
            title={text.recipesBlocked}
            tone="blocked"
            entries={blocked}
            language={language}
            showMissing
            onOpen={sheets.openRecipe}
          />
        </>
      )}
    </section>
  )
}
