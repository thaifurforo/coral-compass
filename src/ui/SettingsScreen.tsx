import { useState } from 'react'
import { setGiftScope } from '../runtime/gift-settings.ts'
import type { StartedApp } from '../runtime/start-app.ts'
import type { GiftScope } from '../types/player-state.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'
import { personalErrorText } from './error-text.ts'
import { useReportWriteError } from './personal-write.ts'

type SettingsScreenProps = {
  language: UiLanguage
  started: StartedApp
  giftScope: GiftScope
  onStartedChange: (started: StartedApp) => void
  onBack: () => void
}

export function SettingsScreen({
  language,
  started,
  giftScope,
  onStartedChange,
  onBack,
}: SettingsScreenProps) {
  const text = copy[language]
  const [validationError, setValidationError] = useState<{ message: string } | null>(null)
  const reportWriteError = useReportWriteError()

  function chooseScope(next: GiftScope) {
    if (next === giftScope) {
      return
    }
    const result = setGiftScope(next, { started })
    if (!result.ok) {
      setValidationError(reportWriteError(result.error))
      return
    }
    setValidationError(null)
    onStartedChange(result.started)
  }

  return (
    <section className="settings-screen">
      <button className="button" type="button" onClick={onBack}>
        {text.back}
      </button>
      <h1>{text.settingsTitle}</h1>
      <fieldset className="settings-fieldset">
        <legend className="settings-legend">{text.giftScopeLegend}</legend>
        <div className="settings-choice">
          <input
            id="gift-scope-wiki"
            type="radio"
            name="gift-scope"
            checked={giftScope === 'wiki'}
            onChange={() => chooseScope('wiki')}
          />
          <label htmlFor="gift-scope-wiki">{text.giftScopeWiki}</label>
        </div>
        <div className="settings-choice">
          <input
            id="gift-scope-save"
            type="radio"
            name="gift-scope"
            checked={giftScope === 'save-known'}
            onChange={() => chooseScope('save-known')}
          />
          <label htmlFor="gift-scope-save">{text.giftScopeSave}</label>
        </div>
      </fieldset>
      {validationError ? <p className="alert" role="alert">{personalErrorText(validationError, language)}</p> : null}
    </section>
  )
}
