import { useRef, useState } from 'react'
import { setInventoryQuantity } from '../runtime/inventory.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { personalErrorText, type WriteError } from './error-text.ts'
import { quantityAfterStep, quantityFromDraft, quantityFromInput } from './quantity.ts'

type QuantityFieldProps = {
  itemId: string
  name: string
  quantity: number
  language: UiLanguage
  started: StartedApp
  onStartedChange: (started: StartedApp) => void
  inputId: string
  onZero?: (control: HTMLElement, nextFocus: EventTarget | null) => void
}

export function QuantityField({
  itemId,
  name,
  quantity,
  language,
  started,
  onStartedChange,
  inputId,
  onZero,
}: QuantityFieldProps) {
  const text = copy[language]
  const [draft, setDraft] = useState<string | null>(null)
  const [quantityError, setQuantityError] = useState(false)
  const [persistError, setPersistError] = useState<WriteError | null>(null)
  const increaseButton = useRef<HTMLButtonElement>(null)
  const value = draft ?? String(quantity)
  const displayedQuantity = quantityFromDraft(draft, quantity)

  function persist(nextQuantity: unknown, control: HTMLElement, nextFocus: EventTarget | null) {
    const result = setInventoryQuantity({ itemId, quantity: nextQuantity }, { started })

    if (!result.ok) {
      if ('code' in result.error) {
        setPersistError(result.error)
      } else {
        setQuantityError(true)
        setPersistError(null)
      }
      setDraft(null)
      return false
    }

    setQuantityError(false)
    setPersistError(null)
    setDraft(null)
    if (nextQuantity === 0) {
      onZero?.(control, nextFocus)
    }
    onStartedChange(result.started)
    return true
  }

  function step(delta: -1 | 1, control: HTMLButtonElement) {
    const next = quantityAfterStep(displayedQuantity, delta)
    if (next === displayedQuantity && delta === -1) {
      return
    }
    const active = document.activeElement
    if (persist(next, control, active) && next === 0 && !onZero && active === control) {
      increaseButton.current?.focus({ preventScroll: true })
    }
  }

  function commitDraft(control: HTMLInputElement, nextFocus: EventTarget | null) {
    if (draft !== null) {
      persist(quantityFromInput(draft), control, nextFocus)
    }
  }

  return (
    <div className="field quantity-field">
      {persistError ? <p className="alert" role="alert">{personalErrorText(persistError, language)}</p> : null}
      {quantityError ? <p className="alert" role="alert">{text.invalidQuantity}</p> : null}
      <label htmlFor={inputId}>{text.quantity}</label>
      <div className="quantity-controls">
        <button
          type="button"
          className="quantity-step"
          aria-label={text.decreaseQuantity}
          disabled={displayedQuantity <= 0}
          onClick={(event) => step(-1, event.currentTarget)}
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
          onBlur={(event) => commitDraft(event.currentTarget, event.relatedTarget)}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault()
              commitDraft(event.currentTarget, event.currentTarget)
            }
          }}
        />
        <button
          ref={increaseButton}
          type="button"
          className="quantity-step"
          aria-label={text.increaseQuantity}
          onClick={(event) => step(1, event.currentTarget)}
        >
          +
        </button>
      </div>
    </div>
  )
}
