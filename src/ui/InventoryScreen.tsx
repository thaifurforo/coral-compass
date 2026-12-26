import { useMemo, useState } from 'react'
import {
  listInventory,
  listUtensils,
  setInventoryQuantity,
  setUtensilOwned,
} from '../runtime/inventory.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'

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
  const items = useMemo(() => listInventory(started, language), [started, language])
  const utensils = useMemo(() => listUtensils(started, language), [started, language])
  const [drafts, setDrafts] = useState<Record<string, string>>({})
  const [quantityError, setQuantityError] = useState<string | null>(null)
  const [persistError, setPersistError] = useState<string | null>(null)

  const unconfirmedItems = language === 'pt-BR' && items.some((item) => !item.displayName.ptBrConfirmed)
  const unconfirmedUtensils =
    language === 'pt-BR' && utensils.some((utensil) => !utensil.displayName.ptBrConfirmed)

  function draftValue(itemId: string, quantity: number): string {
    return drafts[itemId] ?? String(quantity)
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
      {unconfirmedItems ? <p className="alert">{text.unconfirmedPtBr}</p> : null}

      <ul className="inventory-list">
        {items.map((item) => {
          const inputId = `quantity-${item.itemId}`
          return (
            <li key={item.itemId} className="inventory-row">
              <div className="inventory-item">
                <GameIcon
                  path={item.icon.status === 'informed' ? item.icon.path : null}
                  name={item.displayName.text}
                  altPrefix={text.gameIconAlt}
                  missingText={text.missingIcon}
                />
                <span>{item.displayName.text}</span>
              </div>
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
    </section>
  )
}
