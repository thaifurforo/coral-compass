import { useState } from 'react'
import {
  getRecipe,
  listRecipeReadiness,
  searchRecipes,
  type RecipeReadinessEntry,
  type RecipeSheet,
} from '../runtime/recipes.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { GameName } from './GameName.tsx'

type RecipesScreenProps = {
  language: UiLanguage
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

function missingLabel(entry: RecipeReadinessEntry, language: UiLanguage): string | null {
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
  entry: RecipeReadinessEntry
  language: UiLanguage
  showMissing: boolean
  onOpen: (recipeId: string) => void
}) {
  const text = copy[language]
  const missing = showMissing ? missingLabel(entry, language) : null

  return (
    <li>
      <button className="recipe-row" type="button" onClick={() => onOpen(entry.id)}>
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
  entries: RecipeReadinessEntry[]
  language: UiLanguage
  emptyText?: string
  showMissing: boolean
  onOpen: (recipeId: string) => void
}) {
  return (
    <section className={`recipe-block recipe-block-${tone}`}>
      <h2>{title}</h2>
      {entries.length === 0 && emptyText ? <p className="body-text">{emptyText}</p> : null}
      {entries.length > 0 ? (
        <ul className="recipe-list">
          {entries.map((entry) => (
            <RecipeRow
              key={entry.id}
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

function RecipeSheetView({
  sheet,
  language,
  onBack,
}: {
  sheet: RecipeSheet
  language: UiLanguage
  onBack: () => void
}) {
  const text = copy[language]
  const kindLabel =
    sheet.kind === 'crafting'
      ? text.recipeCrafting
      : sheet.kind === 'processing'
        ? text.recipeProcessing
        : text.recipeCooking

  return (
    <section>
      <div className="personal-actions">
        <button className="button" type="button" onClick={onBack}>
          {text.recipesBack}
        </button>
      </div>
      <div className="recipe-sheet-heading">
        <RecipeIcon
          path={sheet.icon.status === 'informed' ? sheet.icon.path : null}
          name={sheet.displayName.text}
          language={language}
          missingText={text.iconMissing}
        />
        <div>
          <h1>{sheet.displayName.text}</h1>
          {language === 'pt-BR' && !sheet.displayName.ptBrConfirmed ? (
            <p className="alert">{text.ptBrUnconfirmed}</p>
          ) : null}
          {sheet.icon.status === 'missing' ? <p className="alert">{text.iconMissing}</p> : null}
          <p className="support">
            {kindLabel} · {text.recipeYield} {sheet.outputQuantity}
          </p>
        </div>
      </div>
      <h2>{text.recipeIngredients}</h2>
      <ul className="recipe-ingredient-list">
        {sheet.ingredients.map((ingredient) => (
          <li key={`${ingredient.kind}-${ingredient.displayName.text}`} className="recipe-ingredient">
            <RecipeIcon
              path={ingredient.icon.status === 'informed' ? ingredient.icon.path : null}
              name={ingredient.displayName.text}
              language={language}
              missingText={text.iconMissing}
            />
            <span>
              <GameName name={ingredient.displayName} language={language} />
              {` · ${ingredient.quantity}`}
            </span>
          </li>
        ))}
      </ul>
      {sheet.utensil ? (
        <>
          <h2>{text.recipeUtensil}</h2>
          <div className="recipe-ingredient">
            <RecipeIcon
              path={sheet.utensil.icon.status === 'informed' ? sheet.utensil.icon.path : null}
              name={sheet.utensil.displayName.text}
              language={language}
              missingText={text.iconMissing}
            />
            <GameName name={sheet.utensil.displayName} language={language} />
          </div>
        </>
      ) : null}
      {sheet.machine ? (
        <>
          <h2>{text.recipeMachine}</h2>
          <div className="recipe-ingredient">
            <RecipeIcon
              path={sheet.machine.icon.status === 'informed' ? sheet.machine.icon.path : null}
              name={sheet.machine.displayName.text}
              language={language}
              missingText={text.iconMissing}
            />
            <GameName name={sheet.machine.displayName} language={language} />
          </div>
        </>
      ) : null}
      {sheet.kind === 'processing' ? (
        <>
          <h2>{text.recipeProcessingTime}</h2>
          <p className="body-text">
            {sheet.processingTimeStatus === 'informed' && sheet.processingTime
              ? sheet.processingTime
              : text.missingFact}
          </p>
        </>
      ) : null}
      {sheet.unlock ? (
        <>
          <h2>{text.recipeUnlock}</h2>
          <p className="body-text">
            <GameName name={sheet.unlock.displayName} language={language} />
          </p>
        </>
      ) : null}
      <p className="support">{text.recipeSheetIconHint}</p>
    </section>
  )
}

function filterEntries(
  entries: RecipeReadinessEntry[],
  allowedIds: Set<string> | null,
): RecipeReadinessEntry[] {
  if (!allowedIds) {
    return entries
  }
  return entries.filter((entry) => allowedIds.has(entry.id))
}

export function RecipesScreen({ language }: RecipesScreenProps) {
  const text = copy[language]
  const [query, setQuery] = useState('')
  const [selectedRecipeId, setSelectedRecipeId] = useState<string | null>(null)
  const search = searchRecipes({ query, language })
  const readiness = listRecipeReadiness({ language })
  const allowedIds = search.status === 'results' ? new Set(search.hits.map((hit) => hit.id)) : null
  const ready = filterEntries(readiness.ready, allowedIds)
  const almost = filterEntries(readiness.almost, allowedIds)
  const blocked = filterEntries(readiness.blocked, allowedIds)
  const selected =
    selectedRecipeId && search.status !== 'no-result'
      ? getRecipe({ recipeId: selectedRecipeId, language })
      : null

  if (selectedRecipeId && selected?.ok) {
    return (
      <RecipeSheetView
        sheet={selected.recipe}
        language={language}
        onBack={() => setSelectedRecipeId(null)}
      />
    )
  }

  if (selectedRecipeId && selected && !selected.ok) {
    return (
      <section>
        <div className="personal-actions">
          <button className="button" type="button" onClick={() => setSelectedRecipeId(null)}>
            {text.recipesBack}
          </button>
        </div>
        <p className="alert">{text.recipeNotFound}</p>
      </section>
    )
  }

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
          onChange={(event) => {
            const next = event.target.value
            setQuery(next)
            const result = searchRecipes({ query: next, language })
            if (result.status === 'no-result') {
              setSelectedRecipeId(null)
              return
            }
            if (
              selectedRecipeId &&
              result.status === 'results' &&
              !result.hits.some((hit) => hit.id === selectedRecipeId)
            ) {
              setSelectedRecipeId(null)
            }
          }}
        />
      </div>
      {search.status === 'no-result' ? (
        <div className="empty-state">
          <EmptyIllustration />
          <p className="body-text">{text.recipesNoResult}</p>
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
            onOpen={setSelectedRecipeId}
          />
          <RecipeBlock
            title={text.recipesAlmost}
            tone="almost"
            entries={almost}
            language={language}
            showMissing
            onOpen={setSelectedRecipeId}
          />
          <RecipeBlock
            title={text.recipesBlocked}
            tone="blocked"
            entries={blocked}
            language={language}
            showMissing
            onOpen={setSelectedRecipeId}
          />
        </>
      )}
    </section>
  )
}
