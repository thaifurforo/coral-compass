import { useState } from 'react'
import { setInventoryQuantity } from '../runtime/inventory.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { quantityFromInput } from './quantity.ts'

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

  function commit() {
    const result = setInventoryQuantity(
      { itemId, quantity: quantityFromInput(value) },
      { started },
    )

    if (!result.ok) {
      if ('code' in result.error) {
        setPersistError(result.error.message)
      } else {
        setQuantityError(text.invalidQuantity)
        setPersistError(null)
      }
      setDraft(String(quantity))
      return
    }

    setQuantityError(null)
    setPersistError(null)
    setDraft(null)
    onStartedChange(result.started)
  }

  return (
    <div className="field quantity-field">
      {persistError ? <p className="alert">{persistError}</p> : null}
      {quantityError ? <p className="alert">{quantityError}</p> : null}
      <label htmlFor={inputId}>{text.quantity}</label>
      <input
        id={inputId}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        aria-label={`${text.quantity} ${name}`}
        value={value}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.currentTarget.blur()
          }
        }}
      />
    </div>
  )
}
