import { useState } from 'react'
import { setInventoryQuantity } from '../runtime/inventory.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { quantityAfterStep, quantityFromDraft, quantityFromInput } from './quantity.ts'

type QuantityFieldProps = {
  itemId: string
  name: string
  quantity: number
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
  inputId: string
}

export function QuantityField({
  itemId,
  name,
  quantity,
  language,
  started,
  onStartedChange,
  inputId,
}: QuantityFieldProps) {
  const text = copy[language]
  const [draft, setDraft] = useState<string | null>(null)
  const [quantityError, setQuantityError] = useState<string | null>(null)
  const [persistError, setPersistError] = useState<string | null>(null)
  const value = draft ?? String(quantity)
  const displayedQuantity = quantityFromDraft(draft, quantity)

  function persist(nextQuantity: unknown) {
    const result = setInventoryQuantity({ itemId, quantity: nextQuantity }, { started })

    if (!result.ok) {
      if ('code' in result.error) {
        setPersistError(result.error.message)
      } else {
        setQuantityError(text.invalidQuantity)
        setPersistError(null)
      }
      setDraft(String(quantity))
      return false
    }

    setQuantityError(null)
    setPersistError(null)
    setDraft(null)
    onStartedChange(result.started)
    return true
  }

  function step(delta: -1 | 1) {
    const next = quantityAfterStep(displayedQuantity, delta)
    if (next === displayedQuantity && delta === -1) {
      return
    }
    persist(next)
  }

  return (
    <div className="field quantity-field">
      {persistError ? <p className="alert">{persistError}</p> : null}
      {quantityError ? <p className="alert">{quantityError}</p> : null}
      <label htmlFor={inputId}>{text.quantity}</label>
      <div className="quantity-controls">
        <button
          type="button"
          className="quantity-step"
          aria-label={text.decreaseQuantity}
          disabled={displayedQuantity <= 0}
          onClick={() => step(-1)}
        >
          −
        </button>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          aria-label={`${text.quantity} ${name}`}
          value={value}
          onChange={(event) => setDraft(event.target.value)}
          onBlur={() => persist(quantityFromInput(value))}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.currentTarget.blur()
            }
          }}
        />
        <button
          type="button"
          className="quantity-step"
          aria-label={text.increaseQuantity}
          onClick={() => step(1)}
        >
          +
        </button>
      </div>
    </div>
  )
}