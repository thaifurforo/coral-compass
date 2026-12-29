import { useState } from 'react'
import { getCalendarForm, listPlantings, setCalendar } from '../runtime/calendar.ts'
import type { CalendarFormView, PlantingRow } from '../types/calendar.ts'
import { copy } from './copy.ts'
import type { UiLanguage } from './date-summary.ts'

type CalendarScreenProps = {
  language: UiLanguage
  onCalendarSaved: (state: {
    day: number | null
    season: string | null
    year: number | null
    townRank: string | null
    greenhouseUnlocked: boolean
    oceanFarmUnlocked: boolean
  }) => void
}

function PlantingIcon({ row, altPrefix, missingLabel }: { row: PlantingRow; altPrefix: string; missingLabel: string }) {
  if (row.icon.status === 'informed') {
    return <img className="game-icon" src={row.icon.path} alt={`${altPrefix} ${row.displayName.text}`} />
  }
  return <p className="alert">{missingLabel}</p>
}

function PlantingCard({ row, altPrefix, missingLabel, unconfirmedLabel }: { row: PlantingRow; altPrefix: string; missingLabel: string; unconfirmedLabel: string }) {
  return (
    <article className="planting-row">
      <PlantingIcon row={row} altPrefix={altPrefix} missingLabel={missingLabel} />
      <div>
        <h3>{row.displayName.text}</h3>
        {!row.displayName.ptBrResolved && row.displayName.language === 'pt-BR' ? (
          <p className="alert">{unconfirmedLabel}</p>
        ) : null}
        {row.seedLockedLabel ? <p className="alert">{row.seedLockedLabel}</p> : null}
        <ul className="planting-facts">
          {row.facts.map((fact) => (
            <li key={fact}>{fact}</li>
          ))}
        </ul>
        <p className="body-text">{row.reason}</p>
      </div>
    </article>
  )
}

export function CalendarScreen({ language, onCalendarSaved }: CalendarScreenProps) {
  const text = copy[language]
  const [form, setForm] = useState<CalendarFormView | null>(() => getCalendarForm(language))
  const [dayInput, setDayInput] = useState(form?.day != null ? String(form.day) : '')
  const [yearInput, setYearInput] = useState(form?.year != null ? String(form.year) : '')
  const [season, setSeason] = useState(form?.season ?? form?.seasons[0]?.id ?? 'spring')
  const [townRank, setTownRank] = useState(form?.townRank ?? form?.townRanks[0]?.id ?? '')
  const [greenhouseUnlocked, setGreenhouseUnlocked] = useState(form?.greenhouseUnlocked ?? false)
  const [oceanFarmUnlocked, setOceanFarmUnlocked] = useState(form?.oceanFarmUnlocked ?? false)
  const [error, setError] = useState<string | null>(null)
  const listed = listPlantings(language)

  function apply(next?: Partial<{ greenhouseUnlocked: boolean; oceanFarmUnlocked: boolean }>) {
    const result = setCalendar(
      {
        day: dayInput,
        season,
        year: yearInput,
        townRank,
        greenhouseUnlocked: next?.greenhouseUnlocked ?? greenhouseUnlocked,
        oceanFarmUnlocked: next?.oceanFarmUnlocked ?? oceanFarmUnlocked,
      },
      language,
    )

    if (!result.ok) {
      setError(result.error.message)
      setDayInput(result.personalState.day != null ? String(result.personalState.day) : '')
      setYearInput(result.personalState.year != null ? String(result.personalState.year) : '')
      setSeason(result.personalState.season ?? season)
      setTownRank(result.personalState.townRank ?? townRank)
      setGreenhouseUnlocked(result.personalState.greenhouseUnlocked)
      setOceanFarmUnlocked(result.personalState.oceanFarmUnlocked)
      return
    }

    setError(null)
    const nextForm = getCalendarForm(language)
    setForm(nextForm)
    onCalendarSaved({
      day: result.personalState.day,
      season: result.personalState.season,
      year: result.personalState.year,
      townRank: result.personalState.townRank,
      greenhouseUnlocked: result.personalState.greenhouseUnlocked,
      oceanFarmUnlocked: result.personalState.oceanFarmUnlocked,
    })
  }

  return (
    <section>
      <h1>{text.calendarTitle}</h1>
      <p className="hint">{text.calendarHint}</p>
      <form
        className="calendar-form"
        onSubmit={(event) => {
          event.preventDefault()
          apply()
        }}
      >
        <div className="field">
          <label htmlFor="calendar-day">{text.calendarDay}</label>
          <input
            id="calendar-day"
            type="text"
            inputMode="numeric"
            value={dayInput}
            onChange={(event) => setDayInput(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="calendar-season">{text.calendarSeason}</label>
          <select id="calendar-season" value={season} onChange={(event) => setSeason(event.target.value)}>
            {(form?.seasons ?? []).map((option) => (
              <option key={option.id} value={option.id}>
                {option.displayName.text}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label htmlFor="calendar-year">{text.calendarYear}</label>
          <input
            id="calendar-year"
            type="text"
            inputMode="numeric"
            value={yearInput}
            onChange={(event) => setYearInput(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="calendar-rank">{text.calendarRank}</label>
          <select id="calendar-rank" value={townRank} onChange={(event) => setTownRank(event.target.value)}>
            {(form?.townRanks ?? []).map((option) => (
              <option key={option.id} value={option.id}>
                {option.displayName.text}
              </option>
            ))}
          </select>
        </div>
        <label className="check-field">
          <input
            type="checkbox"
            checked={greenhouseUnlocked}
            onChange={(event) => {
              setGreenhouseUnlocked(event.target.checked)
              if (form?.dateReady) {
                apply({ greenhouseUnlocked: event.target.checked })
              }
            }}
          />
          {text.calendarGreenhouse}
        </label>
        <label className="check-field">
          <input
            type="checkbox"
            checked={oceanFarmUnlocked}
            onChange={(event) => {
              setOceanFarmUnlocked(event.target.checked)
              if (form?.dateReady) {
                apply({ oceanFarmUnlocked: event.target.checked })
              }
            }}
          />
          {text.calendarOcean}
        </label>
        <button className="button button-primary" type="submit">
          {text.calendarApply}
        </button>
      </form>
      {error ? <p className="alert" role="alert">{error}</p> : null}
      {language === 'pt-BR' && form &&
      [...form.seasons, ...form.townRanks].some((option) => !option.displayName.ptBrResolved) ? (
        <p className="alert">{text.calendarUnconfirmed}</p>
      ) : null}
      {!listed.needsDate ? null : <p className="body-text">{text.calendarNeedDate}</p>}
      {listed.needsDate ? null : (
        <>
          <section className="planting-block planting-viable">
            <h2>{text.calendarViable}</h2>
            {listed.viable.length === 0 ? <p className="body-text">{text.calendarEmptyViable}</p> : null}
            {listed.viable.map((row) => (
              <PlantingCard
                key={row.itemId}
                row={row}
                altPrefix={text.gameIconAlt}
                missingLabel={text.calendarIconMissing}
                unconfirmedLabel={text.calendarUnconfirmed}
              />
            ))}
          </section>
          <section className="planting-block planting-unviable">
            <h2>{text.calendarUnviable}</h2>
            {listed.unviable.length === 0 ? <p className="body-text">{text.calendarEmptyUnviable}</p> : null}
            {listed.unviable.map((row) => (
              <PlantingCard
                key={row.itemId}
                row={row}
                altPrefix={text.gameIconAlt}
                missingLabel={text.calendarIconMissing}
                unconfirmedLabel={text.calendarUnconfirmed}
              />
            ))}
          </section>
        </>
      )}
    </section>
  )
}
