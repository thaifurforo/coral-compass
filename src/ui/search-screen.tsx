import { useMemo, useState } from 'react'
import {
  getItemListControls,
  setItemListControls,
} from '../runtime/item-list-controls.ts'
import {
  listIngredientGroupFilterOptions,
  listItemTypeFilterOptions,
} from '../runtime/item-list-options.ts'
import { searchItems, type ItemSearchHit } from '../runtime/search-items.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import type { ItemListControls } from '../types/catalog.ts'
import { copy } from './copy.ts'
import { ItemListControlsPanel } from './ItemListControlsPanel.tsx'
import type { UiLanguage } from './date-summary.ts'
import { listFiltersActive } from './item-list-ui.ts'
import { ItemSheetScreen } from './item-sheet.tsx'
import { QuantityField } from './QuantityField.tsx'
import { RecipeSheetScreen } from './recipe-sheet.tsx'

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

function SearchChromeIcon() {
  return (
    <svg className="screen-icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M16 16.5 20 20.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function preferenceLabel(
  preference: ItemSearchHit['preference'],
  language: UiLanguage,
): string | null {
  if (preference === 'sell') {
    return copy[language].preferenceSell
  }
  if (preference === 'keep') {
    return copy[language].preferenceKeep
  }
  return null
}

function SearchHitRow({
  hit,
  language,
  selected,
  onSelect,
  started,
  onStartedChange,
}: {
  hit: ItemSearchHit
  language: UiLanguage
  selected: boolean
  onSelect: (itemId: string) => void
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
}) {
  const text = copy[language]
  const preference = preferenceLabel(hit.preference, language)
  const inputId = `search-quantity-${hit.id}`

  return (
    <li className="search-hit-row">
      <button
        className="search-result"
        type="button"
        aria-pressed={selected}
        onClick={() => onSelect(hit.id)}
      >
        {hit.icon.status === 'informed' ? (
          <img
            className="game-icon"
            src={hit.icon.path}
            alt={`${language === 'en' ? 'Game icon:' : 'Ícone do jogo:'} ${hit.displayName.text}`}
          />
        ) : (
          <span className="game-icon game-icon-missing" aria-hidden="true" />
        )}
        <span className="search-result-body">
          <span className="search-result-name">{hit.displayName.text}</span>
          {hit.displayName.ptBrConfirmed || language === 'en' ? null : (
            <span className="alert">{text.ptBrUnconfirmed}</span>
          )}
          {hit.icon.status === 'missing' ? <span className="alert">{text.iconMissing}</span> : null}
          {preference ? <span className="search-result-meta">{preference}</span> : null}
          {hit.museum ? (
            <span className="search-result-meta">
              {hit.museum.donated ? text.museumDonated : text.museumPending}
            </span>
          ) : null}
        </span>
      </button>
      <QuantityField
        itemId={hit.id}
        name={hit.displayName.text}
        quantity={hit.quantity}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        inputId={inputId}
      />
    </li>
  )
}

export function SearchScreen({
  language,
  started,
  onStartedChange,
}: {
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
}) {
  const text = copy[language]
  const [query, setQuery] = useState('')
  const [listControls, setListControlsState] = useState<ItemListControls>(() => getItemListControls())
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null)
  const [recipeItemId, setRecipeItemId] = useState<string | null>(null)
  const typeOptions = useMemo(() => listItemTypeFilterOptions(language), [language])
  const groupOptions = useMemo(() => listIngredientGroupFilterOptions(language), [language])

  function updateListControls(partial: Partial<ItemListControls>) {
    setListControlsState(setItemListControls(partial))
  }

  const result = searchItems({ query, language, listControls })

  if (recipeItemId && openRecipeId) {
    return (
      <ItemSheetScreen
        itemId={recipeItemId}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        onBack={() => setRecipeItemId(null)}
        onOpenRecipe={setOpenRecipeId}
        backLabel={text.backToRecipe}
      />
    )
  }

  if (selectedItemId && openRecipeId) {
    return (
      <RecipeSheetScreen
        recipeId={openRecipeId}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        onBack={() => setOpenRecipeId(null)}
        onOpenItem={setRecipeItemId}
      />
    )
  }

  if (selectedItemId) {
    return (
      <ItemSheetScreen
        itemId={selectedItemId}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        onBack={() => {
          setSelectedItemId(null)
          setOpenRecipeId(null)
          setRecipeItemId(null)
        }}
        onOpenRecipe={setOpenRecipeId}
      />
    )
  }

  return (
    <section>
      <div className="screen-heading">
        <SearchChromeIcon />
        <div>
          <h1>{text.searchTitle}</h1>
          <p className="hint">{text.searchHint}</p>
          <p className="support">{text.iconHint}</p>
        </div>
      </div>
      <div className="field search-field">
        <label htmlFor="item-name">{text.itemName}</label>
        <input
          id="item-name"
          type="text"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <ItemListControlsPanel
        language={language}
        idPrefix="search"
        controls={listControls}
        typeOptions={typeOptions}
        groupOptions={groupOptions}
        onControlsChange={updateListControls}
      />
      {result.status === 'idle' ? (
        <p className="body-text">{text.catalogLoading}</p>
      ) : result.status === 'no-result' ? (
        <div className="empty-state">
          <EmptyIllustration />
          <p className="body-text">
            {query.trim() === '' && listFiltersActive(listControls)
              ? text.filterNoMatch
              : text.searchNoResult}
          </p>
        </div>
      ) : (
        <ul className="search-results">
          {result.hits.map((hit) => (
            <SearchHitRow
              key={hit.id}
              hit={hit}
              language={language}
              selected={false}
              onSelect={setSelectedItemId}
              started={started}
              onStartedChange={onStartedChange}
            />
          ))}
        </ul>
      )}
    </section>
  )
}
