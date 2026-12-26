import { useEffect, useState } from 'react'
import { publicAssetUrl } from '../runtime/public-assets.ts'
import {
  clearPlayerState,
  exportPlayerState,
  importPlayerState,
  startApp,
  type PersonalExportFile,
  type PlayerState,
  type StartAppResult,
} from '../runtime/start-app.ts'
import { copy } from './copy.ts'
import { dateSummaryText, type UiLanguage } from './date-summary.ts'
import { TAB_ORDER, tabLabel, type TabId } from './tabs.ts'

function TabIcon({ id }: { id: TabId }) {
  if (id === 'busca') {
    return (
      <svg className="tab-icon" viewBox="0 0 24 24" aria-hidden="true">
        <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
        <path d="M16 16.5 20 20.5" fill="none" stroke="currentColor" strokeWidth="2" />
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

function SearchChromeIcon() {
  return (
    <svg className="screen-icon" viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M16 16.5 20 20.5" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  )
}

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

function downloadPersonalFile(file: PersonalExportFile) {
  const blob = new Blob([file.contents], { type: file.mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = file.fileName
  anchor.click()
  URL.revokeObjectURL(url)
}

export function App() {
  const [started, setStarted] = useState<StartAppResult | null>(null)
  const [language, setLanguage] = useState<UiLanguage>('pt-BR')
  const [tab, setTab] = useState<TabId>('busca')
  const [personalOpen, setPersonalOpen] = useState(false)
  const [personalMessage, setPersonalMessage] = useState<string | null>(null)
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false)

  useEffect(() => {
    void startApp().then((result) => {
      setStarted(result)
      if (result.ok) {
        setLanguage(result.language)
      }
    })
  }, [])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  const text = copy[language]
  const personalState = started?.ok ? started.personalState : null
  const dateText = dateSummaryText(
    {
      day: personalState?.day ?? null,
      season: personalState?.season ?? null,
      year: personalState?.year ?? null,
    },
    language,
  )

  function applyPersonalState(next: PlayerState) {
    setStarted((current) => {
      if (!current?.ok) {
        return current
      }
      return {
        ...current,
        language: next.language,
        personalState: next,
        persistenceError: null,
      }
    })
    setLanguage(next.language)
  }

  function handleDownloadCopy() {
    const exported = exportPlayerState()
    if (!exported.ok) {
      setPersonalMessage(exported.error.message)
      return
    }
    downloadPersonalFile(exported.file)
    setPersonalMessage(null)
  }

  async function handleImportFile(file: File | undefined) {
    if (!file) {
      return
    }

    const contents = await file.text()
    const imported = importPlayerState(contents)
    if (!imported.ok) {
      setPersonalMessage(
        imported.error.code === 'invalid-file' ? text.invalidImport : imported.error.message,
      )
      return
    }

    applyPersonalState(imported.personalState)
    setPersonalMessage(null)
    setClearConfirmOpen(false)
  }

  function handleClearState() {
    const cleared = clearPlayerState()
    if (!cleared.ok) {
      setPersonalMessage(cleared.error.message)
      return
    }

    applyPersonalState(cleared.personalState)
    setPersonalMessage(null)
    setClearConfirmOpen(false)
  }

  return (
    <div className="app-shell">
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
                const next = event.target.value
                if (next === 'pt-BR' || next === 'en') {
                  setLanguage(next)
                }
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
              setPersonalOpen(true)
              setPersonalMessage(null)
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
          const active = !personalOpen && tab === item.id
          return (
            <button
              key={item.id}
              className="tab"
              type="button"
              aria-current={active ? 'page' : undefined}
              onClick={() => {
                setTab(item.id)
                setPersonalOpen(false)
              }}
            >
              <TabIcon id={item.id} />
              {tabLabel(item.id, language)}
            </button>
          )
        })}
      </nav>

      <main className="content">
        {started?.ok && started.persistenceError ? (
          <section className="status-state">
            <p className="alert">{started.persistenceError.message}</p>
          </section>
        ) : null}
        {!started ? (
          <section className="status-state">
            <p className="body-text">{text.catalogLoading}</p>
          </section>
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
                  setPersonalMessage(null)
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
            {personalMessage ? <p className="alert">{personalMessage}</p> : null}
          </section>
        ) : !started.ok ? (
          <section className="status-state">
            <p className="alert">{started.error.message}</p>
          </section>
        ) : tab === 'busca' ? (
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
              <input id="item-name" type="text" autoComplete="off" />
            </div>
            <div className="empty-state">
              <EmptyIllustration />
              <p className="body-text">{text.searchEmpty}</p>
            </div>
          </section>
        ) : tab === 'receitas' ? (
          <section className="placeholder-state">
            <h1>{text.recipesTitle}</h1>
            <p className="body-text">{text.recipesHint}</p>
          </section>
        ) : tab === 'inventario' ? (
          <section className="placeholder-state">
            <h1>{text.inventoryTitle}</h1>
            <p className="body-text">{text.inventoryHint}</p>
          </section>
        ) : (
          <section className="placeholder-state">
            <h1>{text.calendarTitle}</h1>
            <p className="body-text">{text.calendarHint}</p>
          </section>
        )}
      </main>
    </div>
  )
}
