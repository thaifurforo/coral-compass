import { useEffect, useState } from 'react'
import { rememberAppSession } from '../runtime/app-session.ts'
import { getCalendarForm, rememberCalendarSession } from '../runtime/calendar.ts'
import { publicAssetUrl } from '../runtime/public-assets.ts'
import {
  clearPlayerState,
  exportPlayerState,
  importPlayerState,
  isAppLanguage,
  setLanguage as persistLanguage,
  startApp,
  type PersonalExportFile,
  type PersonalStateError,
  type PlayerState,
  type StartAppResult,
  type StartedApp,
} from '../runtime/start-app.ts'
import { getGiftScope } from '../runtime/gift-settings.ts'
import { CalendarScreen } from './CalendarScreen.tsx'
import { copy } from './copy.ts'
import { dateSummaryText, type UiLanguage } from './date-summary.ts'
import { catalogErrorText, personalErrorText } from './error-text.ts'
import { GiftsScreen } from './GiftsScreen.tsx'
import { InventoryScreen } from './InventoryScreen.tsx'
import { PersistenceErrorContext } from './personal-write.ts'
import { RecipesScreen } from './RecipesScreen.tsx'
import { SearchScreen } from './search-screen.tsx'
import { SettingsScreen } from './SettingsScreen.tsx'
import { TAB_ORDER, tabLabel, type TabId } from './tabs.ts'
import { revealFocusTarget } from './use-sheet-stack.ts'

function TabIcon({ id }: { id: TabId }) {
  if (id === 'busca') {
    return (
      <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M16 16.5 20 20.5" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    )
  }
  if (id === 'presentes') {
    return (
      <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M4 8h16v12H4V8zm2-4h12v3H6V4z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
        <path d="M12 8v12" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    )
  }
  if (id === 'receitas') {
    return (
      <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path
          d="M8 4h8v4H8zM7 8h10v12H7z"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        />
      </svg>
    )
  }
  if (id === 'inventario') {
    return (
      <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M5 8h14l-1 12H6L5 8z" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M9 8V6a3 3 0 0 1 6 0v2" fill="none" stroke="currentColor" strokeWidth="2" />
      </svg>
    )
  }
  return (
    <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="4" y="6" width="16" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M8 4v4M16 4v4M4 10h16" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

function downloadPersonalFile(file: PersonalExportFile) {
  const blob = new Blob([file.contents], { type: file.mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file.fileName
  anchor.click()
  URL.revokeObjectURL(url)
}

function observePersistenceAlert(alert: HTMLDivElement | null) {
  if (!alert) return

  const { style } = document.documentElement
  const updateHeight = () => style.setProperty('--persistence-alert-height', `${Math.ceil(alert.getBoundingClientRect().height)}px`)
  updateHeight()
  const observer = new ResizeObserver(updateHeight)
  observer.observe(alert)
  return () => {
    observer.disconnect()
    style.removeProperty('--persistence-alert-height')
  }
}

export function App() {
  const [started, setStarted] = useState<StartAppResult | null>(null)
  const [language, setLanguage] = useState<UiLanguage>('pt-BR')
  const [tab, setTab] = useState<TabId>('busca')
  const [personalOpen, setPersonalOpen] = useState(false)
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [personalError, setPersonalError] = useState<PersonalStateError | null>(null)
  const [persistenceAttempt, setPersistenceAttempt] = useState(0)
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)

  useEffect(() => {
    void startApp().then((result) => {
      setStarted(result)
      setLanguage(result.language)
    })
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const text = copy[language]
  const personalState = started?.ok ? started.personalState : null
  const persistenceError = started?.ok ? started.persistenceError
    : personalOpen && (personalError?.code === 'quota-exceeded' || personalError?.code === 'unavailable')
      ? personalError
      : null
  const calendarForm = started?.ok ? getCalendarForm(language) : null
  const dateText = dateSummaryText(
    {
      day: personalState?.day ?? null,
      season: calendarForm?.seasonSummary ?? personalState?.season ?? null,
      year: personalState?.year ?? null,
    },
    language,
  )

  function chooseLanguage(next: string) {
    if (!isAppLanguage(next)) {
      return
    }
    setLanguage(next)
    if (!started?.ok) {
      return
    }
    const switched = persistLanguage(started.personalState, { language: next })
    if (switched.persistenceError) setPersistenceAttempt((attempt) => attempt + 1)
    rememberCalendarSession(started.catalog, switched.personalState)
    rememberAppSession({
      catalog: started.catalog,
      language: switched.language,
      personalState: switched.personalState,
    })
    setStarted({
      ...started,
      language: switched.language,
      personalState: switched.personalState,
      persistenceError: switched.persistenceError,
    })
  }

  function applyPersonalState(next: PlayerState) {
    setStarted((current) => {
      if (!current?.ok) {
        return current
      }
      rememberCalendarSession(current.catalog, next)
      rememberAppSession({
        catalog: current.catalog,
        language: next.language,
        personalState: next,
      })
      return {
        ...current,
        language: next.language,
        personalState: next,
        persistenceError: null,
      }
    })
    setLanguage(next.language)
  }

  function handleStartedChange(next: StartedApp) {
    rememberCalendarSession(next.catalog, next.personalState)
    rememberAppSession({
      catalog: next.catalog,
      language: next.language,
      personalState: next.personalState,
    })
    setStarted(next)
  }

  function handlePersistenceError(error: PersonalStateError) {
    setStarted((current) => current?.ok ? { ...current, persistenceError: error } : current)
    setPersistenceAttempt((attempt) => attempt + 1)
  }

  function handlePersonalWriteError(error: PersonalStateError) {
    if (error.code === 'invalid-file') {
      setPersonalError(error)
      return
    }
    setPersonalError(started?.ok ? null : error)
    handlePersistenceError(error)
  }

  function handleDownloadCopy() {
    const exported = exportPlayerState()
    if (!exported.ok) {
      setPersonalError(exported.error)
      return
    }
    downloadPersonalFile(exported.file)
    setPersonalError(null)
  }

  async function handleImportFile(file: File | undefined) {
    if (!file) {
      return
    }

    const contents = await file.text()
    const imported = importPlayerState(contents)
    if (!imported.ok) {
      handlePersonalWriteError(imported.error)
      return
    }

    applyPersonalState(imported.personalState)
    setPersonalError(null)
    setClearConfirmOpen(false)
  }

  function handleClearState() {
    const cleared = clearPlayerState()
    if (!cleared.ok) {
      handlePersonalWriteError(cleared.error)
      return
    }

    applyPersonalState(cleared.personalState)
    setPersonalError(null)
    setClearConfirmOpen(false)
  }

  const app = (
    <div className="app-shell" onKeyUp={(event) => {
      const { key, target } = event
      if (persistenceError && (key === 'Tab' || key === 'Enter') &&
        target instanceof HTMLElement && target.matches(':focus-visible') && !target.closest('.persistence-alert')) {
        revealFocusTarget(target)
      }
    }}>
      {persistenceError ? (
        <div className="status-state persistence-alert" ref={observePersistenceAlert} tabIndex={0}>
          <p key={persistenceAttempt} className="alert" role="alert">
            {personalErrorText(persistenceError, language)}
          </p>
        </div>
      ) : null}
      <header className="site-header">
        <div className="brand">
          <img className="brand-mark" src={publicAssetUrl('logo-mark.png')} alt="" />
          <div>
            <p className="brand-name">Coral Compass</p>
            <p className="brand-subtitle">{text.subtitle}</p>
          </div>
        </div>
        <div className="header-tools">
          <div className="field">
            <label htmlFor="language-select">{text.language}</label>
            <select
              id="language-select"
              value={language}
              onChange={(event) => {
                chooseLanguage(event.target.value)
              }}
            >
              <option value="pt-BR">{text.portuguese}</option>
              <option value="en">{text.english}</option>
            </select>
          </div>
          <p className="date-summary">{dateText}</p>
          <button
            className="button"
            type="button"
            onClick={() => {
              setSettingsOpen(true)
              setPersonalOpen(false)
            }}
          >
            {text.settingsTitle}
          </button>
          <button
            className="button"
            type="button"
            onClick={() => {
              setPersonalOpen(true)
              setSettingsOpen(false)
              setPersonalError(null)
              setClearConfirmOpen(false)
            }}
          >
            {text.export}
          </button>
        </div>
      </header>

      <img className="scene" src={publicAssetUrl('concept-cena.png')} alt="" />

      <nav className="tabs" aria-label={text.tabsNav}>
        {TAB_ORDER.map((item) => {
          const active = !personalOpen && !settingsOpen && tab === item.id
          return (
            <button
              key={item.id}
              className="tab"
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setTab(item.id)
                setPersonalOpen(false)
                setSettingsOpen(false)
              }}
            >
              <TabIcon id={item.id} />
              {tabLabel(item.id, language)}
            </button>
          )
        })}
      </nav>

      <main className="content">
        {!started ? (
          <section className="status-state">
            <p className="body-text">{text.catalogLoading}</p>
          </section>
        ) : settingsOpen && started?.ok ? (
          <SettingsScreen
            language={language}
            started={started}
            giftScope={getGiftScope(started)}
            onStartedChange={handleStartedChange}
            onBack={() => setSettingsOpen(false)}
          />
        ) : personalOpen ? (
          <section>
            <div className="personal-actions">
              <button className="button" type="button" onClick={() => setPersonalOpen(false)}>
                {text.back}
              </button>
            </div>
            <h1>{text.personalTitle}</h1>
            <p className="body-text">{text.personalNote}</p>
            <div className="personal-actions">
              <button className="button button-primary" type="button" onClick={handleDownloadCopy}>
                {text.downloadCopy}
              </button>
              <div className="field personal-file">
                <label htmlFor="personal-import">{text.chooseFile}</label>
                <input
                  id="personal-import"
                  type="file"
                  accept="application/json,.json"
                  onChange={(event) => {
                    const file = event.target.files?.[0]
                    event.target.value = ''
                    void handleImportFile(file)
                  }}
                />
              </div>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setClearConfirmOpen(true)
                  setPersonalError(null)
                }}
              >
                {text.clearState}
              </button>
            </div>
            {clearConfirmOpen ? (
              <div className="personal-confirm">
                <p className="body-text">{text.clearConfirmText}</p>
                <div className="personal-actions">
                  <button className="button button-primary" type="button" onClick={handleClearState}>
                    {text.confirmClear}
                  </button>
                  <button
                    className="button"
                    type="button"
                    onClick={() => setClearConfirmOpen(false)}
                  >
                    {text.cancelClear}
                  </button>
                </div>
              </div>
            ) : null}
            {personalError && personalError.code !== persistenceError?.code ? (
              <p className="alert" role="alert">
                {personalErrorText(personalError, language)}
              </p>
            ) : null}
          </section>
        ) : !started.ok ? (
          <section className="status-state">
            <p className="alert" role="alert">
              {catalogErrorText(started.error, language)}
            </p>
          </section>
        ) : tab === 'busca' ? (
          <SearchScreen
            language={language}
            started={started}
            onStartedChange={handleStartedChange}
          />
        ) : tab === 'presentes' ? (
          <GiftsScreen
            language={language}
            started={started}
            onStartedChange={handleStartedChange}
          />
        ) : tab === 'receitas' ? (
          <RecipesScreen
            language={language}
            started={started}
            onStartedChange={handleStartedChange}
          />
        ) : tab === 'inventario' ? (
          <InventoryScreen
            started={started}
            language={language}
            onStartedChange={handleStartedChange}
          />
        ) : (
          <CalendarScreen
            language={language}
            onCalendarApplied={({ personalState, persistenceError }) => {
              if (persistenceError) setPersistenceAttempt((attempt) => attempt + 1)
              setStarted((current) => {
                if (!current?.ok) {
                  return current
                }
                return {
                  ...current,
                  personalState,
                  persistenceError,
                }
              })
            }}
          />
        )}
      </main>
    </div>
  )

  return <PersistenceErrorContext value={handlePersistenceError}>{app}</PersistenceErrorContext>
}
