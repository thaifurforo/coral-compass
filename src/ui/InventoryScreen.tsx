import { useMemo, useState } from 'react'
import {
  listInventory,
  listMachines,
  listMasteries,
  listUtensils,
  setInventoryQuantity,
  setMachineOwned,
  setMasteryLevel,
  setUtensilOwned,
} from '../runtime/inventory.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { ItemSheetScreen } from './item-sheet.tsx'
import { RecipeSheetScreen } from './recipe-sheet.tsx'

type InventoryScreenProps = {
  started: StartedApp
  language: UiLanguage
  onStartedChange: (started: StartedApp) => void
}

function quantityFromInput(raw: string): unknown {
  const trimmed = raw.trim()
  if (/^(0|[1-9]\d*)$/.test(trimmed)) {
    return Number(trimmed)
  }
  return raw
}

function masteryLevelFromInput(raw: string): unknown {
  const trimmed = raw.trim()
  if (trimmed === '') {
    return null
  }
  if (/^(0|[1-9]\d*)$/.test(trimmed)) {
    return Number(trimmed)
  }
  return raw
}

function GameIcon({
  path,
  name,
  altPrefix,
  missingText,
}: {
  path: string | null
  name: string
  altPrefix: string
  missingText: string
}) {
  if (!path) {
    return <p className="alert icon-missing">{missingText}</p>
  }
  return <img className="game-icon" src={path} alt={`${altPrefix} ${name}`} />
}

export function InventoryScreen({ started, language, onStartedChange }: InventoryScreenProps) {
  const text = copy[language]
  const [query, setQuery] = useState('')
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null)
  const [openRecipeId, setOpenRecipeId] = useState<string | null>(null)
  const [recipeItemId, setRecipeItemId] = useState<string | null>(null)
  const items = useMemo(() => listInventory(started, language, query), [started, language, query])
  const inventorySearchStatus = query.trim().length < 2 ? 'idle' : items.length === 0 ? 'no-result' : 'results'
  const utensils = useMemo(() => listUtensils(started, language), [started, language])
  const machines = useMemo(() => listMachines(started, language), [started, language])
  const masteries = useMemo(() => listMasteries(started, language), [started, language])
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [masteryDrafts, setMasteryDrafts] = useState<Record<string, string>>({})
  const [quantityError, setQuantityError] = useState<string | null>(null)
  const [masteryError, setMasteryError] = useState<string | null>(null)
  const [persistError, setPersistError] = useState<string | null>(null)

  const unconfirmedItems = language === 'pt-BR' && items.some((item) => !item.displayName.ptBrConfirmed)
  const unconfirmedUtensils =
    language === 'pt-BR' && utensils.some((utensil) => !utensil.displayName.ptBrConfirmed)
  const unconfirmedMachines =
    language === 'pt-BR' && machines.some((machine) => !machine.displayName.ptBrConfirmed)
  const unconfirmedMasteries =
    language === 'pt-BR' && masteries.some((mastery) => !mastery.displayName.ptBrConfirmed)

  function draftValue(itemId: string, quantity: number): string {
    return drafts[itemId] ?? String(quantity)
  }

  function masteryDraftValue(masteryId: string, level: number | null): string {
    if (masteryDrafts[masteryId] !== undefined) {
      return masteryDrafts[masteryId]
    }
    return level === null ? '' : String(level)
  }

  function commitQuantity(itemId: string, quantity: number) {
    const raw = draftValue(itemId, quantity)
    const result = setInventoryQuantity(
      { itemId, quantity: quantityFromInput(raw) },
      { started },
    )

    if (!result.ok) {
      if ('code' in result.error) {
        setPersistError(result.error.message)
      } else {
        setQuantityError(text.invalidQuantity)
        setPersistError(null)
      }
      setDrafts((current) => ({ ...current, [itemId]: String(quantity) }))
      return
    }

    setQuantityError(null)
    setPersistError(null)
    setDrafts((current) => {
      const next = { ...current }
      delete next[itemId]
      return next
    })
    onStartedChange(result.started)
  }

  function toggleUtensil(utensilId: string, owned: boolean) {
    const result = setUtensilOwned({ utensilId, owned: !owned }, { started })
    if (!result.ok) {
      setPersistError(result.error.message)
      return
    }
    setPersistError(null)
    onStartedChange(result.started)
  }

  function toggleMachine(machineId: string, owned: boolean) {
    const result = setMachineOwned({ machineId, owned: !owned }, { started })
    if (!result.ok) {
      setPersistError(result.error.message)
      return
    }
    setPersistError(null)
    onStartedChange(result.started)
  }

  function commitMastery(masteryId: string, level: number | null) {
    const raw = masteryDraftValue(masteryId, level)
    const result = setMasteryLevel(
      { masteryId, level: masteryLevelFromInput(raw) },
      { started },
    )

    if (!result.ok) {
      if ('code' in result.error) {
        setPersistError(result.error.message)
      } else {
        setMasteryError(text.invalidMasteryLevel)
        setPersistError(null)
      }
      setMasteryDrafts((current) => ({
        ...current,
        [masteryId]: level === null ? '' : String(level),
      }))
      return
    }

    setMasteryError(null)
    setPersistError(null)
    setMasteryDrafts((current) => {
      const next = { ...current }
      delete next[masteryId]
      return next
    })
    onStartedChange(result.started)
  }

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
        backLabel={text.backToInventory}
      />
    )
  }

  return (
    <section>
      <div className="screen-heading">
        <svg className="screen-icon" viewBox="0 0 24 24" aria-hidden="true">
          <path d="M5 8h14l-1 12H6L5 8z" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="2" />
        </svg>
        <div>
          <h1>{text.inventoryTitle}</h1>
          <p className="hint">{text.inventoryHint}</p>
          <p className="support">{text.inventoryIconHint}</p>
        </div>
      </div>

      {persistError ? <p className="alert">{persistError}</p> : null}
      {quantityError ? <p className="alert">{quantityError}</p> : null}
      {masteryError ? <p className="alert">{masteryError}</p> : null}
      {unconfirmedItems ? <p className="alert">{text.unconfirmedPtBr}</p> : null}

      <div className="field search-field">
        <label htmlFor="inventory-item-name">{text.inventorySearch}</label>
        <input
          id="inventory-item-name"
          type="text"
          autoComplete="off"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>

      {inventorySearchStatus === 'idle' ? <p className="body-text">{text.inventorySearchEmpty}</p> : null}
      {inventorySearchStatus === 'no-result' ? <p className="body-text">{text.inventorySearchNoResult}</p> : null}

      <ul className="inventory-list">
        {items.map((item) => {
          const inputId = `quantity-${item.itemId}`
          return (
            <li key={item.itemId} className="inventory-row">
              <button
                className="inventory-open"
                type="button"
                onClick={() => setSelectedItemId(item.itemId)}
              >
                <GameIcon
                  path={item.icon.status === 'informed' ? item.icon.path : null}
                  name={item.displayName.text}
                  altPrefix={text.gameIconAlt}
                  missingText={text.missingIcon}
                />
                <span>{item.displayName.text}</span>
              </button>
              <div className="field quantity-field">
                <label htmlFor={inputId}>{text.quantity}</label>
                <input
                  id={inputId}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label={`${text.quantity} ${item.displayName.text}`}
                  value={draftValue(item.itemId, item.quantity)}
                  onChange={(event) => {
                    const value = event.target.value
                    setDrafts((current) => ({ ...current, [item.itemId]: value }))
                  }}
                  onBlur={() => commitQuantity(item.itemId, item.quantity)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.currentTarget.blur()
                    }
                  }}
                />
              </div>
            </li>
          )
        })}
      </ul>

      <h2>{text.utensilsTitle}</h2>
      <div className="utensil-list">
        {utensils.map((utensil) => (
          <button
            key={utensil.utensilId}
            className="utensil-button"
            type="button"
            aria-pressed={utensil.owned}
            aria-label={`${utensil.displayName.text}, ${utensil.owned ? text.ownedUtensil : text.missingUtensil}`}
            onClick={() => toggleUtensil(utensil.utensilId, utensil.owned)}
          >
            <GameIcon
              path={utensil.icon.status === 'informed' ? utensil.icon.path : null}
              name={utensil.displayName.text}
              altPrefix={text.gameIconAlt}
              missingText={text.missingIcon}
            />
            {utensil.displayName.text}
          </button>
        ))}
      </div>
      {unconfirmedUtensils ? <p className="alert">{text.unconfirmedUtensils}</p> : null}

      <h2>{text.machinesTitle}</h2>
      <div className="utensil-list">
        {machines.map((machine) => (
          <button
            key={machine.machineId}
            className="utensil-button"
            type="button"
            aria-pressed={machine.owned}
            aria-label={`${machine.displayName.text}, ${machine.owned ? text.ownedMachine : text.missingMachine}`}
            onClick={() => toggleMachine(machine.machineId, machine.owned)}
          >
            <GameIcon
              path={machine.icon.status === 'informed' ? machine.icon.path : null}
              name={machine.displayName.text}
              altPrefix={text.gameIconAlt}
              missingText={text.missingIcon}
            />
            {machine.displayName.text}
          </button>
        ))}
      </div>
      {unconfirmedMachines ? <p className="alert">{text.unconfirmedMachines}</p> : null}

      <h2>{text.masteriesTitle}</h2>
      <ul className="inventory-list">
        {masteries.map((mastery) => {
          const inputId = `mastery-${mastery.masteryId}`
          return (
            <li key={mastery.masteryId} className="inventory-row">
              <div className="inventory-item">
                <span>{mastery.displayName.text}</span>
              </div>
              <div className="field quantity-field">
                <label htmlFor={inputId}>{text.masteryLevel}</label>
                <input
                  id={inputId}
                  type="text"
                  inputMode="numeric"
                  autoComplete="off"
                  aria-label={`${text.masteryLevel} ${mastery.displayName.text}`}
                  value={masteryDraftValue(mastery.masteryId, mastery.level)}
                  onChange={(event) => {
                    const value = event.target.value
                    setMasteryDrafts((current) => ({ ...current, [mastery.masteryId]: value }))
                  }}
                  onBlur={() => commitMastery(mastery.masteryId, mastery.level)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter') {
                      event.currentTarget.blur()
                    }
                  }}
                />
              </div>
            </li>
          )
        })}
      </ul>
      {unconfirmedMasteries ? <p className="alert">{text.unconfirmedMasteries}</p> : null}
    </section>
  )
}
