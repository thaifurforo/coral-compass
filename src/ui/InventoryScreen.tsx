import { useLayoutEffect, useMemo, useState } from 'react'
import {
  getItemListControls,
  setItemListControls,
} from '../runtime/item-list-controls.ts'
import {
  listIngredientGroupFilterOptions,
  listItemTypeFilterOptions,
} from '../runtime/item-list-options.ts'
import {
  listInventory,
  listMachines,
  listMasteries,
  listUtensils,
  setMachineOwned,
  setMasteryLevel,
  setUtensilOwned,
} from '../runtime/inventory.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import type { ItemListControls } from '../types/catalog.ts'
import { copy } from './copy.ts'
import { ItemListControlsPanel } from './ItemListControlsPanel.tsx'
import { inventoryEmptyListMessage, listFiltersActive } from './item-list-ui.ts'
import type { UiLanguage } from './date-summary.ts'
import { personalErrorText } from './error-text.ts'
import { reportWriteError } from './personal-write.ts'
import { QuantityField } from './QuantityField.tsx'
import { sheetControlKey } from './sheet-stack.ts'
import { focusTitle, revealFocusTarget, screenTitle, useSheetStack } from './use-sheet-stack.ts'
import { SheetStackView } from './sheet-stack-view.tsx'

type InventoryScreenProps = {
  started: StartedApp
  language: UiLanguage
  onStartedChange: (started: StartedApp) => void
}

type RemovedRowFocus = {
  row: HTMLLIElement
  next: HTMLElement | null
  previous: HTMLElement | null
}

function rowControls(row: Element | null) {
  return Array.from(row?.querySelectorAll<HTMLElement>('button, input') ?? [])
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
  const [listControls, setListControlsState] = useState<ItemListControls>(() => getItemListControls())
  const sheets = useSheetStack()
  const typeOptions = useMemo(() => listItemTypeFilterOptions(language), [language])
  const groupOptions = useMemo(() => listIngredientGroupFilterOptions(language), [language])

  function updateListControls(partial: Partial<ItemListControls>) {
    setListControlsState(setItemListControls(partial))
  }

  const items = useMemo(
    () => listInventory(started, language, query, listControls),
    [started, language, query, listControls],
  )
  const utensils = useMemo(() => listUtensils(started, language), [started, language])
  const machines = useMemo(() => listMachines(started, language), [started, language])
  const masteries = useMemo(() => listMasteries(started, language), [started, language])
  const [masteryDrafts, setMasteryDrafts] = useState<Record<string, string>>({})
  const [masteryError, setMasteryError] = useState(false)
  const [validationError, setValidationError] = useState<{ message: string } | null>(null)
  const [removedRowFocus, setRemovedRowFocus] = useState<RemovedRowFocus | null>(null)

  useLayoutEffect(() => {
    if (!removedRowFocus || removedRowFocus.row.isConnected || document.activeElement !== document.body) {
      return
    }
    const target = [removedRowFocus.next, removedRowFocus.previous].find((control) => control?.isConnected)
    if (target) {
      revealFocusTarget(target)
      target.focus({ preventScroll: true })
    } else {
      const title = screenTitle()
      if (title) {
        revealFocusTarget(title)
        focusTitle(title)
      }
    }
  }, [removedRowFocus])

  function rememberRemovedRow(control: HTMLElement, nextFocus: EventTarget | null) {
    const row = control.closest('li')
    if (!row || (nextFocus && (!(nextFocus instanceof HTMLElement) || !row.contains(nextFocus)))) {
      return
    }

    const index = rowControls(row).indexOf(nextFocus instanceof HTMLElement ? nextFocus : control)
    setRemovedRowFocus({
      row,
      next: rowControls(row.nextElementSibling)[index] ?? null,
      previous: rowControls(row.previousElementSibling)[index] ?? null,
    })
  }

  const unconfirmedItems = language === 'pt-BR' && items.some((item) => !item.displayName.ptBrResolved)
  const unconfirmedUtensils =
    language === 'pt-BR' && utensils.some((utensil) => !utensil.displayName.ptBrResolved)
  const unconfirmedMachines =
    language === 'pt-BR' && machines.some((machine) => !machine.displayName.ptBrResolved)
  const unconfirmedMasteries =
    language === 'pt-BR' && masteries.some((mastery) => !mastery.displayName.ptBrResolved)

  function masteryDraftValue(masteryId: string, level: number | null): string {
    if (masteryDrafts[masteryId] !== undefined) {
      return masteryDrafts[masteryId]
    }
    return level === null ? '' : String(level)
  }

  function toggleUtensil(utensilId: string, owned: boolean) {
    const result = setUtensilOwned({ utensilId, owned: !owned }, { started })
    if (!result.ok) {
      setValidationError(reportWriteError(result.error, started, onStartedChange))
      return
    }
    setValidationError(null)
    onStartedChange(result.started)
  }

  function toggleMachine(machineId: string, owned: boolean) {
    const result = setMachineOwned({ machineId, owned: !owned }, { started })
    if (!result.ok) {
      setValidationError(reportWriteError(result.error, started, onStartedChange))
      return
    }
    setValidationError(null)
    onStartedChange(result.started)
  }

  function commitMastery(masteryId: string, level: number | null) {
    const raw = masteryDraftValue(masteryId, level)
    const result = setMasteryLevel(
      { masteryId, level: masteryLevelFromInput(raw) },
      { started },
    )

    if (!result.ok) {
      if (reportWriteError(result.error, started, onStartedChange)) {
        setMasteryError(true)
      }
      setValidationError(null)
      setMasteryDrafts((current) => ({
        ...current,
        [masteryId]: level === null ? '' : String(level),
      }))
      return
    }

    setMasteryError(false)
    setValidationError(null)
    setMasteryDrafts((current) => {
      const next = { ...current }
      delete next[masteryId]
      return next
    })
    onStartedChange(result.started)
  }

  if (sheets.top) {
    return (
      <SheetStackView
        stack={sheets.stack}
        language={language}
        started={started}
        onStartedChange={onStartedChange}
        rootLabel={text.backToInventory}
        onOpenItem={sheets.openItem}
        onOpenRecipe={sheets.openRecipe}
        onBack={sheets.back}
        onToggleGroupRow={sheets.toggleGroupRow}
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

      {validationError ? <p className="alert" role="alert">{personalErrorText(validationError, language)}</p> : null}
      {masteryError ? <p className="alert" role="alert">{text.invalidMasteryLevel}</p> : null}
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
      <ItemListControlsPanel
        language={language}
        idPrefix="inventory"
        controls={listControls}
        typeOptions={typeOptions}
        groupOptions={groupOptions}
        onControlsChange={updateListControls}
      />
      {items.length === 0 ? (
        <p className="body-text">
          {inventoryEmptyListMessage(
            listFiltersActive(listControls),
            query.trim().length > 0,
            text,
          )}
        </p>
      ) : null}

      <ul className="inventory-list">
        {items.map((item) => {
          const inputId = `quantity-${item.itemId}`
          const controlKey = sheetControlKey('inventory', item.itemId)
          return (
            <li key={item.itemId} className="inventory-row">
              <button
                className="inventory-open"
                type="button"
                data-sheet-control={controlKey}
                onClick={() => sheets.openItem(item.itemId, controlKey)}
              >
                <GameIcon
                  path={item.icon.status === 'informed' ? item.icon.path : null}
                  name={item.displayName.text}
                  altPrefix={text.gameIconAlt}
                  missingText={text.missingIcon}
                />
                <span>{item.displayName.text}</span>
              </button>
              <QuantityField
                itemId={item.itemId}
                name={item.displayName.text}
                quantity={item.quantity}
                language={language}
                started={started}
                onStartedChange={onStartedChange}
                inputId={inputId}
                onZero={rememberRemovedRow}
              />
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
